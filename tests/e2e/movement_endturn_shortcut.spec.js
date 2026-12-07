import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: Space (END_TURN shortcut) ended the turn while a movement
 * sequence was still unconfirmed. TurnManager.endTurn() neither exited
 * movement mode nor cleared the movement snapshot, so the action bar
 * kept showing Confirm/Cancel in the NEXT turn - and Cancel (Esc) then
 * restored the pre-turn position and movement points across the turn
 * boundary. Ending a turn must finalize the pending movement sequence:
 * stepped position kept, snapshot cleared, movement mode exited.
 */
test.describe('Space ends turn during movement (real UI)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('Space finalizes movement, ends turn, and Esc cannot restore across the turn', async ({ page }) => {
        const gf = new GameFlow(page);

        // Setup: deterministic hand with two movement cards (movement_confirm recipe).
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

        // Play two movement cards, step to (0,-1), still unconfirmed.
        await clickMoveCard();
        await clickMoveCard();
        expect(await page.evaluate(() => window.game.hero.movementPoints)).toBeGreaterThanOrEqual(4);
        await expect(page.locator('[data-action-id="move-confirm"]')).toBeVisible();

        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.hero.position), { timeout: 8000 })
            .toEqual({ q: 0, r: -1 });
        expect(await page.evaluate(() => window.game.movementMode)).toBe(true);

        const beforeTurn = await page.evaluate(() => window.game.turnManager.turnNumber);
        await page.evaluate(() => document.activeElement?.blur?.());
        await page.keyboard.press('Space');

        // Turn ended (confirm dialog auto-accepted by GameFlow) ...
        await expect.poll(async () => page.evaluate(() => window.game.turnManager.turnNumber), { timeout: 8000 })
            .toBeGreaterThan(beforeTurn);
        // ... and the movement sequence was finalized, not leaked into the next turn.
        await expect.poll(async () => page.evaluate(() => window.game.movementMode), { timeout: 8000 }).toBe(false);
        expect(await page.locator('[data-action-id="move-confirm"]').count()).toBe(0);
        expect(await page.locator('[data-action-id="move-cancel"]').count()).toBe(0);
        await expect(page.locator('#action-bar-end-turn')).toBeVisible();
        expect(await page.evaluate(() => window.game.hero.position)).toEqual({ q: 0, r: -1 });
        expect(await page.evaluate(() => window.game.hero.movementPoints)).toBe(0);

        // Esc must not resurrect the pre-turn snapshot (position/MP restore).
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
        expect(await page.evaluate(() => window.game.hero.position)).toEqual({ q: 0, r: -1 });
        expect(await page.evaluate(() => window.game.hero.movementPoints)).toBe(0);
        expect(await page.evaluate(() => window.game.movementMode)).toBe(false);
    });
});
