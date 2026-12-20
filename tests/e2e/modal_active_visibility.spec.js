import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Modals opened with the `active` class must actually become visible.
 *
 * `.modal` is display:none and only `.modal.show` got display:flex in
 * css/modals.css, so every caller that opens with classList.add('active')
 * (help, achievements, statistics, event, reward, game-over) toggled an
 * invisible class — the header buttons looked dead. The save/load overlay
 * had the opposite bug: no hidden state at all, so hide() (removing
 * `active`) left it on screen.
 */
test.describe('active-class modals are visible (real UI clicks)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('help button opens the help modal, close button hides it', async ({ page }) => {
        const modal = page.locator('#help-modal');
        await expect(modal).toBeHidden();

        await page.locator('#help-btn').click();
        await expect(modal).toBeVisible({ timeout: 5000 });
        await expect(modal).toHaveClass(/active/);

        await page.locator('#help-close').click();
        await expect(modal).toBeHidden({ timeout: 5000 });
    });
});
