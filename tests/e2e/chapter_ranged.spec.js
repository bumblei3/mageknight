import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/** Chapter 3, "Fernkampf", played with real clicks; German on the laptop. */
const SIZES = [['desktop', 1440, 900, 'en-US'], ['laptop', 1366, 768, 'de-DE'], ['phone', 390, 844, 'en-US']];
for (const [name, width, height, locale] of SIZES) {
    test.describe(`chapter 3 (${name})`, () => {
        test.setTimeout(90000);
        test.use({ viewport: { width, height }, locale });

        test('shoot the berserker before it strikes', async ({ page }) => {
            const pageErrors = [];
            page.on('pageerror', (e) => pageErrors.push(e.message));
            const gf = new GameFlow(page);
            await gf.loadGame();
            const bow = page.locator('#hand-cards .mk-card[data-index]', { hasText: /Bowshot|Bogenschuss/ });
            const waitStep = (id) => expect.poll(
                () => page.evaluate(() => window.game.tutorial.steps[window.game.tutorial.currentStep]?.id), { timeout: 10000 }).toBe(id);
            const settle = () => page.waitForTimeout(500);
            const shot = async (n) => { if (process.env.SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: `${process.env.SHOTS}/${name}-${n}.png` }); } };
            const next = page.locator('#tutorial-next-btn');
            const fightBtn = page.locator('#execute-attack-btn');

            await page.locator('#tutorial-chapters [data-chapter="3"]').click();
            await waitStep('r_welcome');
            await shot('1-welcome');
            await next.click();
            await waitStep('r_card');
            await expect(bow).toHaveCount(2);
            await expect(bow.first()).toContainText(/\+2 (Ranged|Fernkampf)/);
            await shot('2-card');
            await next.click();

            await waitStep('r_move');
            await settle();
            await page.locator('#hand-cards .mk-card[data-index]', { hasText: /Swiftness|Schnelligkeit/ }).click();
            const basic = page.locator('#play-basic-btn');
            if (await basic.isVisible({ timeout: 700 }).catch(() => false)) await basic.click();
            await expect.poll(() => page.evaluate(() => window.game.hero.movementPoints)).toBe(2);
            await settle();
            const pos = await gf.getHexScreenPos(1, 0);
            await page.mouse.click(pos.x, pos.y);

            await waitStep('r_phase');
            await shot('3-phase');
            await next.click();

            await waitStep('r_strong');
            await expect(fightBtn).toHaveText(/0 (von|of) 6/);
            await page.locator('#mana-source .mana-die.blue:not(.used)').first().click();
            await expect.poll(() => page.evaluate(() => window.game.hero.hasMana('blue'))).toBe(true);
            await settle();
            await bow.first().click();
            await page.locator('#play-strong-btn').click();

            await waitStep('r_second');
            await expect(page.locator('#tutorial-progress')).toHaveText(/4 (von|of) 6/);
            await shot('4-second');
            await settle();
            await bow.first().click();
            if (await basic.isVisible({ timeout: 700 }).catch(() => false)) await basic.click();

            await waitStep('r_shoot');
            await expect(fightBtn).toHaveText(/^(Schießen|Shoot)$/);
            await shot('5-shoot');
            await fightBtn.click();

            await waitStep('r_complete');
            expect(await page.evaluate(() => window.game.hero.wounds.length)).toBe(0);
            await shot('6-complete');
            await next.click();
            await expect(page.locator('#tutorial-box')).toHaveCount(0);
            expect(pageErrors).toEqual([]);
        });
    });
}
