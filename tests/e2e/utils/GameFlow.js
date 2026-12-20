import { expect } from '@playwright/test';

export class GameFlow {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;
        // Auto-accept native dialogs (confirm/alert) so tests don't hang in
        // headless Chromium. The End-Turn button, for example, shows a
        // confirm() prompt when actions remain; without this handler the
        // handler aborts and the turn never ends.
        this.page.on('dialog', (dialog) => {
            dialog.accept().catch(() => {});
        });
    }

    async loadGame() {
        await this.page.goto('/');
        await expect(this.page.locator('#loading-screen')).toBeHidden({ timeout: 15000 });
    }

    /** The guided tutorial opens with every game: close it so a spec can drive the board itself. */
    async skipTutorial() {
        const skipBtn = this.page.locator('#tutorial-skip-btn');
        await skipBtn.waitFor({ state: 'visible', timeout: 10000 });
        await skipBtn.click();
        await expect(this.page.locator('#tutorial-overlay')).toHaveCount(0);
    }

    /**
     * Full startup sequence: Load -> close the tutorial -> Verify Board
     */
    async ensureGameStarted() {
        await this.loadGame();
        await this.skipTutorial();

        // Wait for game to be initialized and scenario/hero to be set
        await this.page.waitForFunction(() => {
            return window.game &&
                window.game.gameState === 'playing' &&
                window.game.hero !== null;
        }, { timeout: 20000 });

        // Final verification that we are in-game and UI is ready
        const canvas = this.page.locator('canvas#game-board');
        await expect(canvas).toBeVisible({ timeout: 15000 });

        // Ensure UI elements like hand or mana are clickable
        await this.page.locator('#hand-cards').waitFor({ state: 'visible', timeout: 10000 });
    }

    /**
     * Get the screen position of a hex as DOM viewport coordinates,
     * correctly accounting for canvas vs display size scaling.
     * @param {number} q Axial Q
     * @param {number} r Axial R
     */
    async getHexScreenPos(q, r) {
        return await this.page.evaluate(({ q, r }) => {
            const canvas = window.game.canvas;
            const rect = canvas.getBoundingClientRect();
            const hexPixel = window.game.hexGrid.axialToPixel(q, r);

            // Important: Handle CSS scaling!
            // axialToPixel returns results in "canvas pixels" (usually 1600x1200)
            // rect.width/height is the "display size" in the browser (e.g. 1280x720)
            const scaleX = rect.width / canvas.width;
            const scaleY = rect.height / canvas.height;

            return {
                x: rect.left + (hexPixel.x * scaleX),
                y: rect.top + (hexPixel.y * scaleY)
            };
        }, { q, r });
    }
}
