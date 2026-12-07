import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: map exploration was not reachable with the mouse.
 *
 * The visible action-bar "Erkunden" button only appeared while standing on
 * an unconquered site hex (ActionBarManager.canExplore checked hex.site),
 * while actually laying a new map tile requires an adjacent unknown hex.
 * The legacy #explore-btn that implements map exploration is deliberately
 * hidden (display:none panel, clipped 1px button), so a mouse user at the
 * edge of the known map had no visible way to expand it - keyboard "E"
 * aside. The action-bar button must follow mapManager.canExplore.
 */
test.describe('Map exploration via action bar', () => {
    test.setTimeout(60000);

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('explore button is visible at the known-map edge and lays a tile', async ({ page }) => {
        // Setup: hero on an edge hex of the start tile (adjacent unknown
        // hexes exist), with enough movement points. (0,-1) has no site.
        await page.evaluate(() => {
            const game = window.game;
            game.hero.position = { q: 0, r: -1 };
            game.hero.movementPoints = 4;
            game.updateStats();
            game.actionBarManager?.render();
        });

        const before = await page.evaluate(() => ({
            hexes: window.game.hexGrid.hexes.size,
            mp: window.game.hero.movementPoints,
            canExplore: window.game.mapManager.canExplore(0, -1),
        }));
        expect(before.canExplore).toBe(true);

        const exploreBtn = page.locator('[data-action-id="explore-site"]');
        await expect(exploreBtn).toBeVisible({ timeout: 5000 });

        await exploreBtn.click();
        await page.waitForTimeout(800);

        const after = await page.evaluate(() => ({
            hexes: window.game.hexGrid.hexes.size,
            mp: window.game.hero.movementPoints,
        }));
        expect(after.hexes).toBeGreaterThan(before.hexes);
        expect(after.mp).toBe(before.mp - 2);
    });
});
