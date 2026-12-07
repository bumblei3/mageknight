import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Crash-dialog soft reset (real UI click) must recover a playable game.
 *
 * `attemptSoftReset` (js/errorBoundary.ts) calls
 * `game.combatOrchestrator?.reset?.()` — CombatOrchestrator had no reset()
 * method, so the call was a silent no-op: after a crash mid-combat the
 * stale combat panel stayed on screen and gameState stayed 'combat'
 * (soft-lock: no movement, no combat object). The dialog button is real
 * input; combat entry uses the canvas-click recipe from the combat specs.
 */
test.describe('crash soft reset recovers from combat (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('soft-reset button: combat cleared, panel hidden, turn can end', async ({ page }) => {
        const gf = new GameFlow(page);

        await page.evaluate(() => {
            const game = window.game;
            const rage =
                [...(game.hero.deck || []), ...game.hero.hand].find((c) => c.name === 'Rage') ||
                game.hero.hand[0];
            game.hero.hand = [rage];
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Crash Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 2; enemy.health = 3; enemy.attack = 0;
            game.enemies.push(enemy);
            game.hero.position = { q: 0, r: 0 };
            game.hero.movementPoints = 5;
            game.renderHand();
            game.enterMovementMode();
            game.render();
        });
        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');
        await expect(page.locator('#combat-panel')).toBeVisible({ timeout: 5000 });

        // Trigger the crash dialog the way a critical runtime error does.
        await page.evaluate(() => {
            window.dispatchEvent(new ErrorEvent('error', { error: new Error('undefined is not a function') }));
        });
        await expect(page.locator('#mk-crash-dialog')).toBeVisible({ timeout: 5000 });

        await page.locator('#crash-soft-reset').click();

        await expect(page.locator('#mk-crash-dialog')).toBeHidden({ timeout: 5000 });
        await expect.poll(async () => page.evaluate(() => window.game.gameState), { timeout: 5000 }).toBe('playing');
        const state = await page.evaluate(() => ({
            combat: window.game.combat,
        }));
        expect(state.combat).toBeNull();
        await expect(page.locator('#combat-panel')).toBeHidden({ timeout: 5000 });

        // Recovered game is actually playable again: ending the turn works.
        const beforeTurn = await page.evaluate(() => window.game.turnManager.turnNumber);
        await page.locator('#action-bar-end-turn').click();
        await expect.poll(async () => page.evaluate(() => window.game.turnManager.turnNumber), { timeout: 8000 })
            .toBeGreaterThan(beforeTurn);
    });
});
