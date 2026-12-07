import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: toasts were anchored bottom-right, directly over the hand
 * cards, for their full 3s lifetime - hiding the recommended card (e.g. the
 * block card in combat) and eating clicks. Toasts are purely informational
 * (no buttons, auto-expire), so they must neither cover the hand nor
 * intercept pointer events.
 */
test.describe('Toast placement', () => {
    test.setTimeout(60000);

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('toasts do not cover the hand and do not intercept clicks', async ({ page }) => {
        await page.evaluate(() => {
            window.game.showToast('Probe toast one', 'warning');
            window.game.showToast('Probe toast two', 'info');
        });
        const toast = page.locator('.toast-container .toast').first();
        await expect(toast).toBeVisible({ timeout: 5000 });
        await page.waitForTimeout(900); // let slide-in finish

        const toastBox = await toast.boundingBox();
        const handBox = await page.locator('#hand-cards').boundingBox();
        expect(toastBox).not.toBeNull();
        expect(handBox).not.toBeNull();

        const overlapsHand =
            toastBox.x < handBox.x + handBox.width &&
            toastBox.x + toastBox.width > handBox.x &&
            toastBox.y < handBox.y + handBox.height &&
            toastBox.y + toastBox.height > handBox.y;
        expect(overlapsHand, `toast ${JSON.stringify(toastBox)} overlaps hand ${JSON.stringify(handBox)}`).toBe(false);

        // Pointer events pass through: the topmost element at the toast
        // center must not be the toast itself.
        const hit = await page.evaluate(({ x, y }) => {
            const el = document.elementFromPoint(x, y);
            return el ? (el.className || el.tagName) : null;
        }, { x: toastBox.x + toastBox.width / 2, y: toastBox.y + toastBox.height / 2 });
        expect(String(hit)).not.toContain('toast');
    });
});
