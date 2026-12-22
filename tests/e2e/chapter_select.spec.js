import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/** Chapters can be picked in the first tutorial window and in the menu. */
for (const [width, height] of [[1366, 768], [390, 844], [360, 640]]) {
    test(`pick a chapter at ${width}x${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        const gf = new GameFlow(page);
        await gf.loadGame();
        const row = page.locator('#tutorial-chapters');
        const chapter = () => page.evaluate(() => window.game.chapter ?? 1);
        await expect(row).toBeVisible();
        await expect(row.locator('[aria-current]')).toHaveAttribute('data-chapter', '1');
        if (process.env.SHOTS) await page.waitForTimeout(1500);
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sel-${width}.png` });

        await row.locator('[data-chapter="2"]').click();
        await expect.poll(chapter).toBe(2);
        await expect(row.locator('[aria-current]')).toHaveAttribute('data-chapter', '2');
        await page.locator('#tutorial-next-btn').click();
        await expect(row).toBeHidden();

        // Finish chapter 2: the check mark shows in the menu.
        await page.evaluate(() => window.game.tutorial.complete());
        await page.locator('#header-more-btn').click();
        await expect(page.locator('#menu-chapter2-btn')).toHaveClass(/is-done/);
        await expect(page.locator('#new-game-btn')).not.toHaveClass(/is-done/);
        if (process.env.SHOTS) await page.waitForTimeout(1500);
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/menu-${width}.png` });
        await page.locator('#menu-chapter2-btn').click();
        await expect.poll(() => page.evaluate(() => window.game.tutorial.isRunning())).toBe(true);
        await page.evaluate(() => window.game.tutorial.skip());
        await page.locator('#header-more-btn').click();
        await page.locator('#new-game-btn').click();
        await expect.poll(chapter).toBe(1);
        // The new game's tutorial box opens after a moment; on small screens
        // it lies over the header, so go on from there.
        await expect(row).toBeVisible();
        await row.locator('[data-chapter="2"]').click();
        await expect.poll(chapter).toBe(2);
        await expect(row.locator('[data-chapter="2"]')).toHaveClass(/is-done/);
    });
}
