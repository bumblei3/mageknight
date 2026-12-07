import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Game-over overlay buttons (real clicks).
 *
 * The defeat/victory overlays are shown from CombatOrchestrator.onCombatEnd,
 * but their buttons called methods that did not exist:
 * `game.restartScenario?.()` and `game.stopGame?.()` were silent no-ops
 * (the overlay hid, the dead game stayed), and the victory
 * "Nächstes Szenario" button only hid the overlay. Setup shows the overlay
 * via the same ui entry points onCombatEnd uses; every button assertion
 * after that is a real UI click.
 */
test.describe('game-over overlay buttons (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('defeat overlay: "Nochmal spielen" restarts same scenario with fresh hero', async ({ page }) => {
        const before = await page.evaluate(() => {
            const g = window.game;
            g.hero.fame = 99;
            g.hero.wounds = [{}, {}];
            g.hero.position = { q: 3, r: 3 };
            g.ui.showGameOverDefeat('Test Orc', 'Dein Held wurde besiegt.');
            return {
                scenarioId: g.scenarioManager.getCurrentScenario().id,
                heroId: g.hero.id,
            };
        });
        await expect(page.locator('#game-over-defeat-modal')).toBeVisible({ timeout: 5000 });

        await page.locator('#game-over-restart-btn').click();

        await expect(page.locator('#game-over-defeat-modal')).toBeHidden({ timeout: 5000 });
        const after = await page.evaluate(() => {
            const g = window.game;
            return {
                gameState: g.gameState,
                scenarioId: g.scenarioManager.getCurrentScenario().id,
                heroId: g.hero.id,
                fame: g.hero.fame,
                wounds: g.hero.wounds.length,
                pos: g.hero.position,
                hand: g.hero.hand.length,
            };
        });
        expect(after.gameState).toBe('playing');
        expect(after.scenarioId).toBe(before.scenarioId);
        expect(after.heroId).toBe(before.heroId);
        expect(after.fame).toBe(0);
        expect(after.wounds).toBe(0);
        expect(after.pos).toEqual({ q: 0, r: 0 });
        expect(after.hand).toBeGreaterThan(0);
    });

    test('defeat overlay: "Hauptmenü" opens scenario selection', async ({ page }) => {
        await page.evaluate(() => {
            window.game.ui.showGameOverDefeat('Test Orc', 'Dein Held wurde besiegt.');
        });
        await expect(page.locator('#game-over-defeat-modal')).toBeVisible({ timeout: 5000 });

        await page.locator('#game-over-menu-btn').click();

        await expect(page.locator('#game-over-defeat-modal')).toBeHidden({ timeout: 5000 });
        await expect(page.locator('#scenario-selection-modal')).toBeVisible({ timeout: 5000 });
    });

    test('victory overlay: "Nächstes Szenario" starts the following scenario', async ({ page }) => {
        const before = await page.evaluate(() => {
            const g = window.game;
            const ids = Object.keys(g.scenarioManager.scenarios);
            const idx = ids.indexOf(g.scenarioManager.getCurrentScenario().id);
            g.ui.showGameOverVictory('Szenario geschafft!', {});
            return { scenarioId: ids[idx], expectedNext: ids[idx + 1] ?? null, heroId: g.hero.id };
        });
        expect(before.expectedNext).not.toBeNull();
        await expect(page.locator('#game-over-victory-modal')).toBeVisible({ timeout: 5000 });

        await page.locator('#game-over-next-btn').click();

        await expect(page.locator('#game-over-victory-modal')).toBeHidden({ timeout: 5000 });
        const after = await page.evaluate(() => {
            const g = window.game;
            return {
                gameState: g.gameState,
                scenarioId: g.scenarioManager.getCurrentScenario().id,
                heroId: g.hero.id,
                pos: g.hero.position,
            };
        });
        expect(after.gameState).toBe('playing');
        expect(after.scenarioId).toBe(before.expectedNext);
        expect(after.heroId).toBe(before.heroId);
        expect(after.pos).toEqual({ q: 0, r: 0 });
    });
});
