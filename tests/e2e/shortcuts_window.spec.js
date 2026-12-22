import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/** The shortcut window from the settings: centred, in the page's language. */
test.use({ viewport: { width: 1366, height: 768 }, locale: 'en-US' });

test('shortcut window opens in the middle and closes', async ({ page }) => {
    const gf = new GameFlow(page);
    await gf.loadGame();
    await page.evaluate(() => window.game.tutorial.skip());
    await page.locator('#settings-btn').click();
    await page.locator('#settings-shortcuts-btn').click();
    const box = page.locator('#shortcuts-modal .modal-content');
    await expect(box).toBeVisible();
    await expect(box).toContainText('End turn');
    await expect.poll(async () => {
        const b = await box.boundingBox();
        return Math.abs(b.x + b.width / 2 - 683) < 5 && Math.abs(b.y + b.height / 2 - 384) < 5;
    }).toBe(true);
    if (process.env.SHOTS) await page.waitForTimeout(800);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/keys.png` });
    await page.locator('#shortcuts-close').click();
    await expect(box).toBeHidden();
});
