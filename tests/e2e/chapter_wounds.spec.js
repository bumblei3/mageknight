import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/** Chapter 2, "Wunden und Heilen", played with real clicks on desktop and phone. */
for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    test.describe(`chapter 2 (${name})`, () => {
        test.setTimeout(90000);
        test.use({ viewport });

        test('take two wounds, win, heal both', async ({ page }) => {
            const pageErrors = [];
            page.on('pageerror', (e) => pageErrors.push(e.message));
            const gf = new GameFlow(page);
            await gf.ensureGameStarted();

            const card = (n) => page.locator('#hand-cards .mk-card[data-index]', { hasText: n }).first();
            const waitStep = (id) => expect.poll(
                () => page.evaluate(() => window.game.tutorial.steps[window.game.tutorial.currentStep]?.id), { timeout: 10000 }).toBe(id);
            const settle = () => page.waitForTimeout(500);
            const shot = async (n) => { if (process.env.SHOTS) { await settle(); await page.screenshot({ path: `${process.env.SHOTS}/${name}-${n}.png` }); } };
            const playBasic = async (n) => {
                await settle();
                await card(n).click();
                const basic = page.locator('#play-basic-btn');
                if (await basic.isVisible({ timeout: 700 }).catch(() => false)) await basic.click();
            };
            const wounds = () => page.evaluate(() => window.game.hero.wounds.length);
            const fightBtn = page.locator('#execute-attack-btn');

            await page.locator('#help-btn').click();
            await page.locator('#help-start-chapter2').click();
            await waitStep('w_welcome');
            await expect(page.locator('#tutorial-chapter-btn')).toBeHidden();
            await shot('1-welcome');
            await page.locator('#tutorial-next-btn').click();

            await waitStep('w_move');
            await playBasic('Swiftness');
            await expect.poll(() => page.evaluate(() => window.game.hero.movementPoints)).toBe(2);
            await settle();
            const pos = await gf.getHexScreenPos(1, -1);
            await page.mouse.click(pos.x, pos.y);

            await waitStep('w_no_block');
            await expect.poll(() => page.evaluate(() => window.game.combat?.phase)).toBe('block');
            await shot('2-noblock');
            await fightBtn.click();
            await waitStep('w_damage');
            await expect(fightBtn).toHaveText(/^(Schaden nehmen|Take damage)$/);
            await shot('3-damage');
            await fightBtn.click();

            await waitStep('w_wounds');
            expect(await wounds()).toBe(2);
            await shot('4-wounds');
            await page.locator('#tutorial-next-btn').click();

            await waitStep('w_attack');
            await playBasic('Rage');
            await expect(page.locator('#tutorial-progress')).toHaveText(/2 (von|of) 4/);
            await playBasic('Rage');
            await expect(page.locator('#tutorial-progress')).toHaveText(/4 (von|of) 4 ✓/);
            await fightBtn.click();

            await waitStep('w_tranquility');
            await shot('5-tranquility');
            const die = page.locator('#mana-source .mana-die.green:not(.used)').first();
            await die.click();
            await expect.poll(() => page.evaluate(() => window.game.hero.hasMana('green'))).toBe(true);
            await settle();
            await card('Tranquility').click();
            await page.locator('#play-strong-btn').click();

            await waitStep('w_heal');
            await shot('6-heal');
            const heal = page.locator('[data-action-id="heal"]');
            await heal.click();
            await expect.poll(wounds).toBe(1);
            await heal.click();
            await expect.poll(wounds).toBe(0);

            await waitStep('w_complete');
            // The button is gone with the last wound, not left dead in the bar.
            await expect(heal).toHaveCount(0);
            // (On the phone "End Turn" moves under the pointer and shows its own.)
            await expect(page.locator('.game-tooltip:visible', { hasText: /^\s*(Heilen|Heal)\s*$/ })).toHaveCount(0);
            await expect(page.locator('#hand-cards .mk-card', { hasText: /Verletzung|Wunde/ })).toHaveCount(0);
            await shot('7-complete');
            await page.locator('#tutorial-next-btn').click();
            await expect(page.locator('#tutorial-box')).toHaveCount(0);
            expect(pageErrors).toEqual([]);
        });
    });
}
