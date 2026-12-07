import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: hovering a hand card for 800ms opened a full-screen modal
 * (.mk-card-preview-overlay). The modal intercepted subsequent clicks on
 * other cards and on the board - after playing a card, the cursor resting
 * on the hand re-triggered it, blocking the hex click that movement card
 * play requires. Hover must not open a modal; the explicit preview path
 * (right-click) remains available.
 */
test.describe('Card hover preview', () => {
    test.setTimeout(60000);

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('hovering a hand card does not open the preview modal', async ({ page }) => {
        const card = page.locator('#hand-cards .card, #hand-cards .mk-card').first();
        await expect(card).toBeVisible();
        await card.hover();
        // Well past the old 800ms hover delay.
        await page.waitForTimeout(1500);
        await expect(page.locator('.mk-card-preview-overlay')).toHaveCount(0);
    });

    test('right-click still opens the explicit preview modal', async ({ page }) => {
        const card = page.locator('#hand-cards .card, #hand-cards .mk-card').first();
        await expect(card).toBeVisible();
        await card.click({ button: 'right' });
        await expect(page.locator('.mk-card-preview-overlay')).toBeVisible({ timeout: 5000 });
        await page.keyboard.press('Escape');
        await expect(page.locator('.mk-card-preview-overlay')).toHaveCount(0, { timeout: 5000 });
    });

    test('two cards can be played in sequence without overlay interference', async ({ page }) => {
        const handBefore = await page.evaluate(() => window.game.hero.hand.length);
        expect(handBefore).toBeGreaterThan(1);

        const cards = page.locator('#hand-cards .card, #hand-cards .mk-card');
        await cards.first().click();
        await page.waitForTimeout(500);
        // Dismiss a possible basic/strong choice modal by picking basic.
        const basicBtn = page.locator('#play-basic-btn');
        if (await basicBtn.isVisible({ timeout: 800 }).catch(() => false)) {
            await basicBtn.click().catch(() => {});
            await page.waitForTimeout(400);
        }
        await expect.poll(async () => page.evaluate(() => window.game.hero.hand.length)).toBe(handBefore - 1);

        // Second card: hover rests on the hand after the first play - this is
        // where the old hover modal re-opened and intercepted the click.
        await cards.first().hover();
        await page.waitForTimeout(1200);
        await expect(page.locator('.mk-card-preview-overlay')).toHaveCount(0);
        await cards.first().click({ timeout: 10000 });
        await page.waitForTimeout(500);
        if (await basicBtn.isVisible({ timeout: 800 }).catch(() => false)) {
            await basicBtn.click().catch(() => {});
            await page.waitForTimeout(400);
        }
        await expect.poll(async () => page.evaluate(() => window.game.hero.hand.length)).toBe(handBefore - 2);
    });
});
