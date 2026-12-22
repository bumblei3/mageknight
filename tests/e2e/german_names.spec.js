import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/** German names on the hand, never cut off, and the help in both languages. */
for (const [w, h] of [[1440, 900], [1280, 720], [820, 1180], [390, 844], [360, 640]]) {
    test.describe(`German at ${w}x${h}`, () => {
        test.use({ viewport: { width: w, height: h }, locale: 'de-DE' });

        test('card names fit, help follows the language', async ({ page }) => {
            const gf = new GameFlow(page);
            await gf.loadGame();
            await page.locator('#tutorial-box').waitFor();
            const names = page.locator('#hand-cards .mk-card__name');
            await expect(names).toHaveText(['Marsch', 'Versprechen', 'Entschlossenheit', 'Wut', 'Ruhe']);
            // All cards that can ever be in the hand, the long names included.
            await page.evaluate(() => {
                const g = window.game;
                const all = [...g.hero.hand, ...g.hero.deck];
                g.hero.hand = [...new Map(all.map((c) => [c.id, c])).values()];
                g.hero.takeWound();
                g.renderHand();
            });
            const cut = await names.evaluateAll((els) => els.map((e) => {
                const range = document.createRange();
                range.selectNodeContents(e);
                const t = range.getBoundingClientRect(), c = e.closest('.mk-card').getBoundingClientRect(), b = e.getBoundingClientRect();
                return { name: e.textContent, wide: Math.round(t.width - c.width), low: Math.round(t.bottom - b.bottom), scroll: e.scrollWidth - e.clientWidth };
            }).filter((x) => x.wide > 0 || x.low > 2 || x.scroll > 1));
            if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/de-${w}.png` });
            expect(cut).toEqual([]);

            await page.evaluate(() => document.getElementById('help-btn').click());
            await page.locator('.help-tab[data-tab="cards"]').click();
            await expect(page.locator('#help-cards')).toContainText('Entschlossenheit');
            if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/help-${w}.png` });
            await page.evaluate(() => window.game.ui.toggleLanguage());
            await expect(page.locator('#help-cards')).toContainText('Determination');
            await expect(page.locator('.help-tab.active')).toHaveText('Cards');
            await expect(page.locator('#tutorial-title')).toHaveText('Welcome to Mage Knight!');
            await expect(page.locator('#tutorial-skip-btn')).toHaveText('Skip');
            await expect(page.locator('#hand-cards .mk-card').first()).toContainText('+2 Movement');
            await expect(page.locator('html')).toHaveAttribute('lang', 'en');
            await expect(page.locator('#help-start-chapter2')).toContainText('Chapter 2');
            if (process.env.SHOTS) { await page.locator('#help-close').click(); await page.waitForTimeout(600); await page.screenshot({ path: `${process.env.SHOTS}/en-${w}.png` }); }
        });
    });
}
