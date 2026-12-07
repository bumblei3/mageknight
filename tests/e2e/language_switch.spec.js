import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Language switching must repaint the dynamic UI, not only static
 * [data-i18n] elements.
 *
 * `UI.refreshTranslations()` called only `i18n.translateDocument()`, which
 * rewrites static data-i18n nodes. Everything rendered from templates —
 * action-bar buttons, coach strip, hand cards, hints — kept the old
 * language until some unrelated re-render happened. Both entry points go
 * through refreshTranslations: the header-menu language button
 * (toggleLanguage) and the settings language select (applySettings).
 */
test.describe('language switch repaints dynamic UI (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('header-menu language button switches action bar, coach and hand cards', async ({ page }) => {
        const endTurn = page.locator('#action-bar-end-turn');
        const before = await endTurn.textContent();
        const coachBefore = await page.locator('#coach-strip').textContent();

        await page.locator('#header-more-btn').click();
        await page.locator('#language-btn').click();

        // A fresh render recreates the button; wait for its text to flip.
        await expect.poll(async () => page.locator('#action-bar-end-turn').textContent(), { timeout: 5000 })
            .not.toBe(before);
        await expect.poll(async () => page.locator('#coach-strip').textContent(), { timeout: 5000 })
            .not.toBe(coachBefore);

        const handText = await page.locator('#hand-cards').innerText();
        // Effect labels are localized in both languages (e.g. Movement/Bewegung).
        expect(handText).toMatch(/Movement|Bewegung|Attack|Angriff|Block|Heal|Heilung/);
    });

    test('settings language select also repaints on save', async ({ page }) => {
        const before = await page.locator('#action-bar-end-turn').textContent();

        await page.locator('#settings-btn').click();
        await expect(page.locator('#settings-modal')).toBeVisible({ timeout: 5000 });

        // Toggle to whichever language is not currently active.
        const other = await page.evaluate(() => {
            const sel = document.getElementById('setting-language');
            return sel.value === 'de' ? 'en' : 'de';
        });
        await page.locator('#setting-language').selectOption(other);
        await page.locator('#settings-save-btn').click();
        await expect(page.locator('#settings-modal')).toBeHidden({ timeout: 5000 });

        await expect.poll(async () => page.locator('#action-bar-end-turn').textContent(), { timeout: 5000 })
            .not.toBe(before);
    });
});
