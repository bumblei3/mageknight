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

    test('achievements and statistics menu entries open their modals', async ({ page }) => {
        await page.locator('#header-more-btn').click();
        await page.locator('#achievements-btn').click();
        const achievements = page.locator('#achievements-modal');
        await expect(achievements).toBeVisible({ timeout: 5000 });
        await page.locator('#achievements-close').click();
        await expect(achievements).toBeHidden({ timeout: 5000 });

        await page.locator('#header-more-btn').click();
        await page.locator('#statistics-btn').click();
        const statistics = page.locator('#statistics-modal');
        await expect(statistics).toBeVisible({ timeout: 5000 });
        await page.locator('#statistics-close').click();
        await expect(statistics).toBeHidden({ timeout: 5000 });
    });

    test('event, reward and game-over modals display when opened with active', async ({ page }) => {
        // CSS contract for the remaining active-only callers (their real
        // triggers are combat-end / world-event paths): the class alone
        // must flip display from none to flex, like the real-button cases.
        const displays = await page.evaluate(() => {
            const ids = ['event-modal', 'reward-modal', 'game-over-defeat-modal', 'game-over-victory-modal'];
            return ids.map((id) => {
                const el = document.getElementById(id);
                const before = getComputedStyle(el).display;
                el.classList.add('active');
                const after = getComputedStyle(el).display;
                el.classList.remove('active');
                return { id, before, after };
            });
        });
        for (const { id, before, after } of displays) {
            expect(before, id).toBe('none');
            expect(after, id).toBe('flex');
        }
    });

    test('save/load overlay hides again after cancel', async ({ page }) => {
        await page.locator('#header-more-btn').click();
        await page.locator('#load-btn').click();
        const overlay = page.locator('.save-load-modal-overlay');
        await expect(overlay).toBeVisible({ timeout: 5000 });

        await overlay.locator('.cancel-btn').click();
        await expect(overlay).toBeHidden({ timeout: 5000 });
    });
});
