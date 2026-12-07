import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Village recruitment with real input: the recruit entries in the site
 * modal are real <button>s now (focusable, keyboard-activatable), and
 * recruiting via keyboard spends influence and adds the unit.
 */
test.describe('Village recruit (real UI)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('recruit a unit via focused shop button + Enter', async ({ page }) => {
        const gf = new GameFlow(page);

        // Setup: two movement cards in hand, enough influence to recruit.
        await page.evaluate(() => {
            const g = window.game;
            const pool = [...(g.hero.deck || []), ...g.hero.hand];
            const isMove = (c) => {
                const e = (() => { try { return c.getEffect ? c.getEffect(false) : c.basicEffect; } catch { return c.basicEffect; } })() || {};
                return e.movement > 0 || e.move > 0 || e.type === 'move' || e.type === 'movement';
            };
            const moves = pool.filter(isMove).slice(0, 2);
            const rest = pool.filter((c) => !moves.includes(c)).slice(0, 3);
            const removed = new Set([...moves, ...rest]);
            g.hero.hand = [...moves, ...rest];
            g.hero.deck = (g.hero.deck || []).filter((c) => !removed.has(c));
            g.hero.position = { q: 0, r: 0 };
            g.hero.movementPoints = 0;
            g.hero.influencePoints = 6;
            g.renderHand();
            g.updateStats();
        });

        const clickMoveCard = async () => {
            const idx = await page.evaluate(() =>
                window.game.hero.hand.findIndex((c) => {
                    const e = (() => { try { return c.getEffect ? c.getEffect(false) : c.basicEffect; } catch { return c.basicEffect; } })() || {};
                    return e.movement > 0 || e.move > 0 || e.type === 'move' || e.type === 'movement';
                })
            );
            expect(idx).toBeGreaterThanOrEqual(0);
            await page.locator('#hand-cards .card, #hand-cards .mk-card').nth(idx).click();
            await page.waitForTimeout(700);
            const basicBtn = page.locator('#play-basic-btn');
            if (await basicBtn.isVisible({ timeout: 800 }).catch(() => false)) {
                await basicBtn.click().catch(() => {});
                await page.waitForTimeout(500);
            }
        };
        await clickMoveCard();
        await clickMoveCard();

        // Move onto the village hex (1,0) - site modal opens on arrival.
        const pos = await gf.getHexScreenPos(1, 0);
        await page.mouse.click(pos.x, pos.y);
        await page.waitForTimeout(2000);
        const heroPos = await page.evaluate(() => window.game.hero.position);
        expect({ q: heroPos.q + 0, r: heroPos.r + 0 }).toEqual({ q: 1, r: 0 });

        const recruitBtn = page.locator('button.shop-item', { hasText: 'Bauern' }).first();
        await expect(recruitBtn).toBeVisible({ timeout: 8000 });
        await recruitBtn.focus();
        expect(await page.evaluate(() => document.activeElement?.className || '')).toContain('shop-item');

        await page.keyboard.press('Enter');
        await page.waitForTimeout(1500);

        const state = await page.evaluate(() => ({
            units: (window.game.hero.units || []).length,
            influence: window.game.hero.influencePoints,
            modalOpen: document.querySelector('#site-modal')?.classList.contains('show') ?? false,
        }));
        expect(state.units).toBe(1);
        expect(state.influence).toBe(3); // 6 - 3 Bauern cost
        expect(state.modalOpen).toBe(false);
    });
});
