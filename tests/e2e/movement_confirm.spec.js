import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: the action-bar "Bewegung bestätigen" / "Abbrechen" buttons
 * called game.confirmMovement / game.cancelMovement, which did not exist -
 * clicking them (or pressing Enter) was a silent no-op and movement mode
 * stayed active forever. Confirm now finalizes the sequence; Cancel
 * restores the position/MP from when movement mode was entered.
 */
test.describe('Movement confirm/cancel (real UI)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('confirm keeps the step, cancel restores the start', async ({ page }) => {
        const gf = new GameFlow(page);

        // Setup: deterministic hand with two movement cards.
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

        // Play two movement cards (MP >= 4), step to (0,-1), then Confirm.
        await clickMoveCard();
        await clickMoveCard();
        expect(await page.evaluate(() => window.game.hero.movementPoints)).toBeGreaterThanOrEqual(4);
        await expect(page.locator('[data-action-id="move-confirm"]')).toBeVisible();

        let pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.hero.position), { timeout: 8000 })
            .toEqual({ q: 0, r: -1 });

        await page.locator('[data-action-id="move-confirm"]').click();
        await page.waitForTimeout(800);
        expect(await page.evaluate(() => window.game.movementMode)).toBe(false);
        expect(await page.locator('[data-action-id="move-confirm"]').count()).toBe(0);
        expect(await page.evaluate(() => window.game.hero.position)).toEqual({ q: 0, r: -1 });

        // Re-enter movement (setup MP + mode), step back, then Cancel via button.
        await page.evaluate(() => {
            const g = window.game;
            g.hero.movementPoints = 4;
            g.enterMovementMode();
            g.actionBarManager?.render();
        });
        pos = await gf.getHexScreenPos(0, 0);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.hero.position), { timeout: 8000 })
            .toEqual({ q: 0, r: 0 });

        await page.locator('[data-action-id="move-cancel"]').click();
        await page.waitForTimeout(800);
        expect(await page.evaluate(() => window.game.movementMode)).toBe(false);
        expect(await page.evaluate(() => window.game.hero.position)).toEqual({ q: 0, r: -1 });
        expect(await page.evaluate(() => window.game.hero.movementPoints)).toBe(4);
    });
});
