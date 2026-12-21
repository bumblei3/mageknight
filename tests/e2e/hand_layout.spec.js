import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Hand-layout regression (desktop 1280x720): playing cards must never push
 * the remaining hand out of the viewport. The played-cards pile in the
 * bottom dock accumulated across turns (hidePlayArea was only called on
 * new-game reset), so after a few turns the hand cards were clipped
 * outside the right edge and unreachable by mouse — the seeded soak run
 * timed out clicking a card that was "outside of the viewport".
 *
 * Real input only: card clicks, movement confirm, end-turn clicks.
 * Layout is measured with getBoundingClientRect + elementFromPoint,
 * not screenshots.
 */
test.describe('hand layout stays reachable after playing cards', () => {
    test.setTimeout(180000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        await page.addInitScript(() => {
            let s = 1337;
            Math.random = () => {
                s |= 0; s = (s + 0x6D2B79F5) | 0;
                let t = Math.imul(s ^ (s >>> 15), 1 | s);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        });
        await new GameFlow(page).ensureGameStarted();
    });

    const measure = (page) => page.evaluate(() => {
        const dock = document.querySelector('.bottom-dock');
        const playArea = document.getElementById('play-area');
        const played = document.getElementById('played-cards');
        const r4 = (r) => ({ left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) });
        const cards = [...document.querySelectorAll('#hand-cards .mk-card')].map((el, i) => {
            const rect = el.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const hit = document.elementFromPoint(cx, cy);
            return {
                i,
                ...r4(rect),
                insideViewport: rect.left >= 0 && rect.right <= window.innerWidth && rect.top >= 0 && rect.bottom <= window.innerHeight,
                hitTestable: !!hit && (hit === el || el.contains(hit) || hit.closest?.('.mk-card') === el),
            };
        });
        return {
            cards,
            playedCount: played ? played.children.length : -1,
            playedOpacities: played ? [...played.children].map((el) => getComputedStyle(el).opacity) : [],
            playAreaDisplay: playArea ? getComputedStyle(playArea).display : 'missing',
            playArea: playArea ? r4(playArea.getBoundingClientRect()) : null,
            actionBar: r4(document.getElementById('action-bar').getBoundingClientRect()),
            hand: r4(document.getElementById('hand-cards').getBoundingClientRect()),
            dockScrollWidth: dock ? dock.scrollWidth : -1,
            dockClientWidth: dock ? dock.clientWidth : -1,
        };
    });

    const violationsOf = (label, m) => {
        const out = [];
        for (const c of m.cards) {
            if (!c.insideViewport) out.push(`${label}: card ${c.i} outside viewport ${JSON.stringify(c)}`);
            if (!c.hitTestable) out.push(`${label}: card ${c.i} not hit-testable at its center ${JSON.stringify(c)}`);
        }
        if (m.dockScrollWidth > m.dockClientWidth + 1) {
            out.push(`${label}: dock content clipped (scrollWidth ${m.dockScrollWidth} > clientWidth ${m.dockClientWidth})`);
        }
        // The pile is informational: its cards must actually be visible
        // (animateCardPlay hides the original for the clone flight and
        // must restore it — measured '0' on every played card before).
        // The tutorial hides the strip (css/tutorial.css): nothing to see then.
        if (m.playAreaDisplay !== 'none' && m.playedOpacities.includes('0')) {
            out.push(`${label}: played card(s) invisible (opacity 0): ${m.playedOpacities.join(',')}`);
        }
        return out;
    };

    test('played pile resets per turn and hand stays in viewport across 3 turns', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        const violations = [];

        const firstPlayableIndex = () => page.evaluate(() => {
            const hand = window.game.hero?.hand || [];
            const isMove = (c) => ((c.basicEffect?.move || c.basicEffect?.movement || 0) > 0);
            const isWound = (c) => (typeof c.isWound === 'function' ? c.isWound() : !!c.isWound);
            const moveIdx = hand.findIndex((c) => isMove(c) && !isWound(c));
            return moveIdx >= 0 ? moveIdx : hand.findIndex((c) => !isWound(c));
        });

        const confirmMovementIfPresent = async () => {
            const confirm = page.locator('[data-action-id="move-confirm"]');
            if (await confirm.isVisible().catch(() => false)) {
                await confirm.click();
                await page.waitForTimeout(500);
            }
        };

        for (let turn = 0; turn < 3; turn++) {
            for (let play = 0; play < 3; play++) {
                const idx = await firstPlayableIndex();
                if (idx < 0) break;
                await page.locator('#hand-cards .mk-card').nth(idx).click({ timeout: 8000 });
                await page.waitForTimeout(600);
                // Card-play modal (mana available) -> choose basic.
                const basicBtn = page.locator('#play-basic-btn');
                if (await basicBtn.isVisible().catch(() => false)) {
                    await basicBtn.click();
                    await page.waitForTimeout(600);
                }
                // Hover preview can cover the hand; Esc dismisses it.
                if (await page.locator('.mk-card-preview').isVisible().catch(() => false)) {
                    await page.keyboard.press('Escape');
                    await page.waitForTimeout(400);
                }
            }

            // Let the play-flight animation (500ms) finish so visibility
            // is measured in the resting state, not mid-flight.
            await expect.poll(async () => (await measure(page)).playedOpacities, { timeout: 5000 })
                .not.toContain('0')
                .catch(() => { /* measured below as a violation with context */ });

            const midTurn = await measure(page);
            console.log(`HANDLAYOUT after plays turn=${turn}`, JSON.stringify(midTurn));
            violations.push(...violationsOf(`turn ${turn} after plays`, midTurn));

            await confirmMovementIfPresent();
            await page.locator('#action-bar-end-turn').click({ timeout: 8000 });
            await page.waitForTimeout(900);

            const afterEnd = await measure(page);
            console.log(`HANDLAYOUT after end-turn turn=${turn}`, JSON.stringify(afterEnd));
            violations.push(...violationsOf(`turn ${turn} after end-turn`, afterEnd));
            // The pile shows cards played *this* turn; a new turn starts clean.
            expect(afterEnd.playedCount, `played pile must reset when the turn ends (turn ${turn})`).toBe(0);
            expect(afterEnd.playAreaDisplay).toBe('none');
        }

        const final = await measure(page);
        console.log('HANDLAYOUT final', JSON.stringify(final));
        expect(pageErrors).toEqual([]);
        expect(violations).toEqual([]);
    });
});

/**
 * Between 1100px (desktop layout) and ~1240px the hand's max-width
 * (100vw - 600px) was narrower than five 112px cards: the fifth card was cut
 * off and lay under "Zug beenden". The cards now shrink in that range.
 */
test.describe('five hand cards fit at narrow desktop widths', () => {
    for (const width of [1100, 1150, 1200, 1240, 1366]) {
        test(`${width}px: no scrolling, no card under the end-turn block`, async ({ page }) => {
            await page.setViewportSize({ width, height: 720 });
            await new GameFlow(page).ensureGameStarted();
            // Sampled while the hand is dealt too: the draw animation must
            // never push a card past the hand (a scrollbar flashed).
            const maxOverhang = await page.evaluate(() => new Promise((resolve) => {
                const hand = document.getElementById('hand-cards');
                let max = 0;
                const t0 = performance.now();
                const tick = () => {
                    max = Math.max(max, hand.scrollWidth - hand.clientWidth);
                    if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else resolve(max);
                };
                // Deal the hand again: forget which cards were animated.
                window.game.ui.handRenderer.animatedCards = new WeakMap();
                window.game.renderHand();
                tick();
            }));
            expect(maxOverhang, 'hand overflowed while the cards were dealt').toBeLessThanOrEqual(0);
            const r = await page.evaluate(() => {
                const hand = document.getElementById('hand-cards');
                const cards = [...hand.querySelectorAll('.mk-card')].map((c) => c.getBoundingClientRect());
                const bar = document.getElementById('action-bar').getBoundingClientRect();
                return {
                    count: cards.length,
                    overhang: hand.scrollWidth - hand.clientWidth,
                    underBar: cards.filter((c) => c.right > bar.left && c.bottom > bar.top).length,
                };
            });
            expect(r.count).toBe(5);
            expect(r.overhang).toBeLessThanOrEqual(0);
            expect(r.underBar).toBe(0);
        });
    }
});
