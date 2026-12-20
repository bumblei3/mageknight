import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Starting a new game from the header menu must not leak the previous
 * session's state (real clicks all the way: Neues Spiel -> scenario card
 * -> hero card).
 *
 * Leaks verified by code inspection of startNewGame (js/game.ts) before
 * the fix: ActionManager undo/redo history was never cleared (undoing in
 * the new game would restore the previous hero's snapshot), per-session
 * statistics were never reset (StatisticsManager.startGame() has no
 * callers), and a stale combat object/panel survived a mid-combat restart.
 * Turn counter reset already worked via the turnNumber setter proxy.
 */
test.describe('new game restart loop (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    async function restartViaMenu(page, scenarioIndex = 1) {
        await page.locator('#header-more-btn').click();
        await page.locator('#new-game-btn').click();
        await expect(page.locator('#scenario-selection-modal')).toBeVisible({ timeout: 5000 });
        const scenarioId = await page.evaluate((idx) =>
            document.querySelectorAll('.scenario-card:not([data-scenario="tutorial"])')[idx]?.dataset.scenario, scenarioIndex);
        await page.locator('.scenario-card:not([data-scenario="tutorial"])').nth(scenarioIndex).click();
        await expect(page.locator('#hero-selection-modal')).toBeVisible({ timeout: 5000 });
        await page.locator('#hero-selection-modal .select-hero-btn').first().click();
        await expect.poll(async () => page.evaluate(() => window.game.gameState), { timeout: 8000 }).toBe('playing');
        return scenarioId;
    }

    test('undo/redo history and session stats do not leak into the new game', async ({ page }) => {
        const before = await page.evaluate(() => {
            const g = window.game;
            g.hero.fame = 42;
            g.hero.position = { q: 2, r: -1 };
            g.actionManager.saveCheckpoint();
            g.statisticsManager.increment('enemiesDefeated');
            g.statisticsManager.increment('enemiesDefeated');
            g.statisticsManager.increment('enemiesDefeated');
            return { gamesPlayed: g.statisticsManager.get('gamesPlayed') };
        });
        expect(await page.locator('#undo-btn')).toBeEnabled();

        const scenarioId = await restartViaMenu(page, 1);

        const after = await page.evaluate(() => ({
            scenarioId: window.game.scenarioManager.getCurrentScenario().id,
            fame: window.game.hero.fame,
            pos: window.game.hero.position,
            enemiesDefeated: window.game.statisticsManager.get('enemiesDefeated'),
            gamesPlayed: window.game.statisticsManager.get('gamesPlayed'),
        }));
        expect(after.scenarioId).toBe(scenarioId);
        expect(after.fame).toBe(0);
        expect(after.pos).toEqual({ q: 0, r: 0 });
        expect(after.enemiesDefeated).toBe(0);
        expect(after.gamesPlayed).toBe(before.gamesPlayed + 1);
        await expect(page.locator('#undo-btn')).toBeDisabled();
        await expect(page.locator('#redo-btn')).toBeDisabled();
    });

    test('restarting mid-combat clears the stale combat', async ({ page }) => {
        const gf = new GameFlow(page);
        await page.evaluate(() => {
            const game = window.game;
            game.hero.hand = [game.hero.hand[0]];
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Restart Orc';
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

        await restartViaMenu(page, 0);

        const state = await page.evaluate(() => ({
            combat: window.game.combat,
            gameState: window.game.gameState,
        }));
        expect(state.combat).toBeNull();
        expect(state.gameState).toBe('playing');
        await expect(page.locator('#combat-panel')).toBeHidden({ timeout: 5000 });
    });

    test('turn counter resets and advances by exactly one per end-turn click', async ({ page }) => {
        await page.locator('#action-bar-end-turn').click();
        await page.waitForTimeout(800);
        await page.locator('#action-bar-end-turn').click();
        await page.waitForTimeout(800);
        const midTurn = await page.evaluate(() => window.game.turnManager.turnNumber);
        expect(midTurn).toBeGreaterThanOrEqual(2);

        await restartViaMenu(page, 0);

        const freshTurn = await page.evaluate(() => window.game.turnManager.turnNumber);
        expect(freshTurn).toBe(0);
        await page.locator('#action-bar-end-turn').click();
        await page.waitForTimeout(800);
        const afterTurn = await page.evaluate(() => window.game.turnManager.turnNumber);
        expect(afterTurn).toBe(1);
    });
});
