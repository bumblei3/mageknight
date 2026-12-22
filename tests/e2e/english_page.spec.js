import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/** In English no German is left: text, hover text and screen-reader names. */
test.describe('English page', () => {
    test.use({ locale: 'en-US' });

    const germanLeft = (page) => page.evaluate(() => {
        const german = /[äöüß]|\b(und|der|das|Karten?|Zug|Hilfe|Sprache|Held|Wunden|Kampf|Angriff|Bewegung|Schaden|Einstellungen|Schnell|Sofort|Spiele|Gespielt|Klick(en)?|Mana-Quelle|Fernkampf|Wiederholen|Allgemein)\b/i;
        const found = new Set();
        const root = document.getElementById('app') || document.body;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const el = n.nodeType === 3 ? n.parentElement : n;
            // The loading screen is gone by now; "Deutsch" names a language.
            if (el.closest('script, style, #loading-screen, .loading-screen, option[value="de"]')) continue;
            const texts = n.nodeType === 3 ? [n.textContent] : ['title', 'aria-label', 'data-tooltip'].map((a) => n.getAttribute(a));
            for (const x of texts) if (x && german.test(x)) found.add(`${el.id || el.className || el.tagName}: ${x.trim().slice(0, 80)}`);
        }
        return [...found];
    });

    test('nothing German at the start, in a fight and after it', async ({ page }) => {
        const gf = new GameFlow(page);
        await gf.loadGame();
        await page.locator('#tutorial-box').waitFor();
        expect.soft(await germanLeft(page)).toEqual([]);

        await page.evaluate(() => {
            const g = window.game;
            g.hero.position = { ...g.enemies[0].position };
            g.combatOrchestrator.initiateCombat(g.enemies[0]);
        });
        await page.waitForTimeout(300);
        expect.soft(await germanLeft(page)).toEqual([]);

        // Switching the language in the block phase keeps the phase's button.
        const button = page.locator('#execute-attack-btn');
        await expect(button).toHaveText('End Block');
        await page.evaluate(() => window.game.ui.toggleLanguage());
        await expect(button).toHaveText('Block beenden');
        await page.evaluate(() => window.game.ui.toggleLanguage());
        await expect(button).toHaveText('End Block');
        expect.soft(await germanLeft(page)).toEqual([]);

        await page.evaluate(() => {
            const o = window.game.combatOrchestrator;
            o.executeAttackAction();
            o.executeAttackAction();
        });
        await page.waitForTimeout(300);
        expect(await germanLeft(page)).toEqual([]);
    });
});
