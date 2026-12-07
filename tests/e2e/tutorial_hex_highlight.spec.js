import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Tutorial movement step must highlight reachable hexes on the canvas.
 *
 * `TutorialManager.highlightReachableHexes` called
 * `hexGrid.getHexElement?.(q, r)` — no such method exists (the hex grid is
 * canvas-rendered, there are no per-hex DOM elements), so the highlight
 * silently never happened. HexGridRenderer now has a dedicated tutorial
 * channel (setTutorialHexes/clearTutorialHexes) drawn as a pulsing blue
 * outline, independent from the gameplay movement highlights.
 *
 * Setup puts the hero in movement mode (reachable hexes computed), then
 * every asserted transition is driven by real clicks: help → start
 * tutorial → next ×4 to the movement step → next away from it.
 */
test.describe('tutorial reachable-hex highlight (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('movement step highlights reachable hexes; leaving the step clears only tutorial channel', async ({ page }) => {
        await page.evaluate(() => {
            const g = window.game;
            g.hero.movementPoints = 6;
            g.enterMovementMode();
            g.render();
        });
        const reachable = await page.evaluate(() => window.game.reachableHexes?.length ?? 0);
        expect(reachable).toBeGreaterThan(0);

        await page.locator('#help-btn').click();
        await page.locator('#help-start-tutorial').click();
        await expect(page.locator('#tutorial-next-btn')).toBeVisible({ timeout: 5000 });

        // welcome -> hero_stats -> hand_cards -> mana_source -> movement
        for (let i = 0; i < 4; i++) {
            await page.locator('#tutorial-next-btn').click();
        }

        await expect.poll(async () => page.evaluate(() => window.game.tutorial?.currentStep), { timeout: 5000 }).toBe(4);

        const highlighted = await page.evaluate(() => window.game.hexGrid.renderer.tutorialHexes.size);
        expect(highlighted).toBeGreaterThan(0);

        // Leaving the movement step clears the tutorial channel but keeps
        // the gameplay movement highlights (still in movement mode).
        await page.locator('#tutorial-next-btn').click();
        await expect.poll(async () => page.evaluate(() => window.game.hexGrid.renderer.tutorialHexes.size), { timeout: 5000 }).toBe(0);
        const gameplay = await page.evaluate(() => window.game.hexGrid.renderer.highlightedHexes.size);
        expect(gameplay).toBe(reachable);

        await page.keyboard.press('Escape');
    });
});
