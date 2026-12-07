import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Debug panel buttons must do what they say (real clicks).
 *
 * Reveal Map was a stub logging "revealMap not implemented"; Spawn Orc
 * pushed a plain object (no Enemy methods, fixed position {0,0}) that
 * combat/UI code cannot safely treat as an enemy. Both now use the real
 * game paths: reveal all logic hexes, and spawn via enemyAI at the hero.
 */
test.describe('debug panel (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    async function openPanel(page) {
        await page.locator('.debug-toggle').click();
        await expect(page.locator('#debug-panel')).toBeVisible({ timeout: 5000 });
    }

    test('Reveal Map reveals hidden hexes', async ({ page }) => {
        // Setup: fog a few hexes so the reveal has visible work to do.
        await page.evaluate(() => {
            let n = 0;
            for (const hex of window.game.hexGrid.logic.hexes.values()) {
                if (n++ < 3) hex.revealed = false;
            }
        });

        await openPanel(page);
        await page.locator('#debug-panel button', { hasText: 'Reveal Map' }).click();

        await expect.poll(async () => page.evaluate(() =>
            [...window.game.hexGrid.logic.hexes.values()].every((h) => h.revealed),
        ), { timeout: 5000 }).toBe(true);
        const logText = await page.evaluate(() =>
            `${document.querySelector('#debug-log-container')?.textContent || ''} ${document.querySelector('#game-log')?.textContent || ''}`);
        expect(logText).toContain('Revealed map');
        expect(logText).not.toContain('not implemented');
    });

    test('Spawn Orc creates a real enemy at the hero position', async ({ page }) => {
        const before = await page.evaluate(() => ({
            count: window.game.enemies.length,
            heroPos: { ...window.game.hero.position },
        }));

        await openPanel(page);
        await page.locator('#debug-panel button', { hasText: 'Spawn Orc' }).click();

        const after = await page.evaluate((heroPos) => {
            const e = window.game.enemies[window.game.enemies.length - 1];
            return {
                count: window.game.enemies.length,
                hasBlockReq: typeof e?.getBlockRequirement === 'function',
                pos: e?.position,
                heroPos,
            };
        }, before.heroPos);
        expect(after.count).toBe(before.count + 1);
        expect(after.hasBlockReq).toBe(true);
        expect(after.pos).toEqual(after.heroPos);
    });

    test('Toggle FPS shows the perf overlay', async ({ page }) => {
        await openPanel(page);
        await page.locator('#debug-panel button', { hasText: 'Toggle FPS' }).click();
        await expect(page.locator('#perf-overlay')).toBeVisible({ timeout: 5000 });
    });
});
