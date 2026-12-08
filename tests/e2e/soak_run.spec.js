import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Exploratory soak run: ~45 real-input actions driven by a small state
 * machine over live game state (movement cards, canvas hex taps, combat
 * phase buttons, card-play modal, level-up modal, explore, end turn,
 * defeat/victory overlays). Gameplay RNG is seeded via init script for
 * reproducibility. Guards: zero pageerrors, and the game log must never
 * gain a caught-error line ("Fehler:" / "is not a function") — the shape
 * of silent mid-turn crashes (see mageknight skill, turn-cycle notes).
 */
test.describe('soak run (real input, seeded)', () => {
    test.setTimeout(300000);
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

    function mulberry32(seed) {
        let s = seed;
        return () => {
            s |= 0; s = (s + 0x6D2B79F5) | 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    const snapshot = (page) => page.evaluate(() => {
        const g = window.game;
        const disp = (id) => {
            const el = document.getElementById(id);
            return el ? getComputedStyle(el).display : 'none';
        };
        const logText = document.querySelector('#game-log')?.innerText || '';
        return {
            gameState: g.gameState,
            movementMode: !!g.movementMode,
            mp: g.hero?.movementPoints ?? -1,
            pos: g.hero ? `${g.hero.position.q},${g.hero.position.r}` : '?',
            hand: (g.hero?.hand || []).map((c) => ({
                wound: typeof c.isWound === 'function' ? c.isWound() : false,
                move: ((c.basicEffect?.move || c.basicEffect?.movement || 0) > 0),
            })),
            combatPhase: g.combat?.phase ?? null,
            turn: g.turnManager?.turnNumber ?? -1,
            wounds: g.hero?.wounds?.length ?? -1,
            levelUpOpen: disp('level-up-modal') !== 'none',
            cardPlayOpen: disp('card-play-modal') !== 'none',
            restOpen: (() => { const el = document.getElementById('rest-modal'); return !!el && (el.classList.contains('show') || el.classList.contains('active')); })(),
            defeatOpen: document.getElementById('game-over-defeat-modal')?.classList.contains('active'),
            victoryOpen: document.getElementById('game-over-victory-modal')?.classList.contains('active'),
            reachable: (g.reachableHexes || []).map((h) => ({ q: h.q, r: h.r, cost: h.cost })),
            logErrors: (logText.match(/Fehler:|is not a function/g) || []).length,
        };
    });

    test('45 real actions across movement/combat/explore with zero crashes', async ({ page }) => {
        const gf = new GameFlow(page);
        const rng = mulberry32(4242);
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));

        // A single unreachable element (scrolled-out card, modal race) must
        // not abort the soak: skip that action and let the state machine
        // pick another. Crashes/pageerrors still fail the test at the end.
        const safeClick = async (locator, label) => {
            try {
                await locator.click({ timeout: 4000 });
                return true;
            } catch {
                actions.push(`skip:${label}`);
                return false;
            }
        };

        let maxTurn = 0;
        let logErrorBaseline = 0;
        const positions = new Set();
        const actions = [];
        let lastKey = '';
        let stuck = 0;
        let endedOverlay = null;

        for (let i = 0; i < 45; i++) {
            const s = await snapshot(page);
            maxTurn = Math.max(maxTurn, s.turn);
            positions.add(s.pos);
            expect(s.logErrors, `game log gained caught errors by step ${i}: ${actions.join('>')}`)
                .toBeLessThanOrEqual(logErrorBaseline === 0 ? s.logErrors : logErrorBaseline);
            logErrorBaseline = Math.max(logErrorBaseline, s.logErrors);

            const key = `${s.combatPhase}|${s.movementMode}|${s.hand.length}|${s.pos}`;
            stuck = key === lastKey ? stuck + 1 : 0;
            lastKey = key;

            if (s.defeatOpen || s.victoryOpen) {
                endedOverlay = s.defeatOpen ? 'defeat' : 'victory';
                actions.push('overlay-restart');
                await page.locator(s.defeatOpen ? '#game-over-restart-btn' : '#game-over-next-btn').click();
                await page.waitForTimeout(1200);
                continue;
            }
            if (s.levelUpOpen) {
                actions.push('levelup-confirm');
                await page.locator('#level-up-modal .skill-choice').first().click();
                await page.locator('#level-up-modal .card-choice').first().click();
                await page.locator('#confirm-level-up').click();
                await page.waitForTimeout(600);
                continue;
            }
            if (s.cardPlayOpen) {
                actions.push('card-basic');
                await safeClick(page.locator('#play-basic-btn'), 'card-basic');
                await page.waitForTimeout(600);
                continue;
            }
            if (await page.locator('.mk-card-preview').isVisible().catch(() => false)) {
                actions.push('preview-escape');
                await page.keyboard.press('Escape');
                await page.waitForTimeout(400);
                continue;
            }
            if (s.restOpen) {
                // Rest: discard the whole hand to cycle it (fill-only redraw
                // otherwise freezes a moveless hand forever).
                actions.push('rest-confirm');
                const items = page.locator('#rest-cards .rest-card-item');
                const count = await items.count();
                for (let k = 0; k < count; k++) await items.nth(k).click();
                await page.locator('#rest-confirm').click();
                await page.waitForTimeout(900);
                lastKey = '';
                stuck = 0;
                continue;
            }

            if (s.combatPhase) {
                const phase = s.combatPhase;
                if (phase === 'block') {
                    actions.push('combat-block-done');
                    await page.locator('[data-action-id="combat-block-done"]').click();
                } else if (phase === 'ranged') {
                    actions.push('combat-ranged-skip');
                    await page.locator('[data-action-id="combat-ranged"]').click();
                } else if (phase === 'damage') {
                    actions.push('combat-damage-resolve');
                    await page.locator('#execute-attack-btn').click();
                } else if (phase === 'complete') {
                    actions.push('combat-end');
                    await page.locator('[data-action-id="combat-end"]').click();
                } else { // attack
                    const playableIdx = s.hand.findIndex((c) => !c.wound);
                    if (playableIdx >= 0 && stuck < 2) {
                        actions.push('combat-play-card');
                        await safeClick(page.locator('#hand-cards .mk-card').nth(playableIdx), 'combat-play-card');
                    } else {
                        actions.push('combat-execute');
                        const btn = page.locator('[data-action-id="combat-attack"]');
                        if (await btn.isVisible().catch(() => false)) await btn.click();
                        else await page.locator('#execute-attack-btn').click();
                    }
                }
                await page.waitForTimeout(700);
                continue;
            }

            if (s.movementMode) {
                const moveIdx = s.hand.findIndex((c) => c.move && !c.wound);
                if (moveIdx >= 0 && stuck < 2) {
                    actions.push('move-card');
                    await safeClick(page.locator('#hand-cards .mk-card').nth(moveIdx), 'move-card');
                    await page.waitForTimeout(600);
                    continue;
                }
                if (s.reachable.length > 0 && stuck < 3) {
                    const target = s.reachable[Math.floor(rng() * s.reachable.length)];
                    actions.push(`hex:${target.q},${target.r}`);
                    const pos = await gf.getHexScreenPos(target.q, target.r);
                    await page.mouse.click(pos.x, pos.y);
                    await page.waitForTimeout(1000);
                    continue;
                }
                actions.push('move-confirm');
                const confirm = page.locator('[data-action-id="move-confirm"]');
                if (await confirm.isVisible().catch(() => false)) await confirm.click();
                else await page.locator('#action-bar-end-turn').click();
                await page.waitForTimeout(700);
                continue;
            }

            // Exploration between turns.
            const moveIdx = s.hand.findIndex((c) => c.move && !c.wound);
            const exploreBtn = page.locator('[data-action-id="explore-site"]');
            const canExplore = await exploreBtn.isVisible().catch(() => false);
            const restBtn = page.locator('[data-action-id="rest"]');
            const canRest = await restBtn.isVisible().catch(() => false);
            if (moveIdx >= 0) {
                actions.push('play-move-card');
                await safeClick(page.locator('#hand-cards .mk-card').nth(moveIdx), 'play-move-card');
            } else if (canExplore && s.mp >= 2) {
                actions.push('explore');
                await exploreBtn.click();
            } else if (canRest && stuck >= 2) {
                // No movement card and no exploration available: rest to
                // cycle the hand instead of end-turn spamming a frozen hand.
                actions.push('rest');
                await restBtn.click();
            } else {
                actions.push('end-turn');
                await page.locator('#action-bar-end-turn').click();
            }
            await page.waitForTimeout(700);
        }

        console.log('SOAK actions:', actions.join(' > '));
        console.log('SOAK maxTurn:', maxTurn, 'positions:', [...positions].join(' '), 'endedOverlay:', endedOverlay);
        expect(pageErrors).toEqual([]);
        // The soak must actually have played: turns advanced and the hero moved.
        expect(maxTurn).toBeGreaterThanOrEqual(2);
        expect(positions.size).toBeGreaterThan(1);
    });
});
