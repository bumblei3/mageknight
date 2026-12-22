import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/** The free game with real clicks: start, walk, fight, retreat, result. */
for (const [width, height, locale] of [[1366, 768, 'de-DE'], [390, 844, 'en-US']]) {
    test.describe(`free game at ${width}x${height}`, () => {
        test.use({ viewport: { width, height }, locale });

        test('start, retreat from an orc, win', async ({ page }) => {
            const pageErrors = [];
            page.on('pageerror', (e) => pageErrors.push(e.message));
            const gf = new GameFlow(page);
            await gf.loadGame();
            const modal = page.locator('#free-game-modal');
            const shot = async (n) => { if (process.env.SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: `${process.env.SHOTS}/${width}-${n}.png` }); } };
            const position = () => page.evaluate(() => `${window.game.hero.position.q},${window.game.hero.position.r}`);
            const step = async (q, r) => {
                const p = await gf.getHexScreenPos(q, r);
                await page.mouse.click(p.x, p.y);
            };

            await page.locator('#tutorial-chapters [data-chapter="4"]').click();
            await expect(modal).toBeVisible();
            await shot('1-intro');
            await modal.getByRole('button').click();
            await expect(modal).toHaveCount(0);
            await expect(page.locator('#hand-cards .mk-card[data-index]')).toHaveCount(5);
            await expect(page.locator('#tutorial-box')).toHaveCount(0);

            // Enough movement for two steps: next to the orc, then onto it.
            await page.evaluate(() => {
                window.game.hero.movementPoints = 6;
                window.game.enterMovementMode();
            });
            await shot('2-map');
            await step(-1, 0);
            await expect.poll(position).toBe('-1,0');
            await page.waitForTimeout(500);
            await step(0, 0);
            const fightBtn = page.locator('#execute-attack-btn');
            await expect(fightBtn).toBeVisible();
            await shot('3-fight');
            for (let i = 0; i < 4 && await page.evaluate(() => !!window.game.combat); i++) {
                await fightBtn.click();
                await page.waitForTimeout(200);
            }
            await expect.poll(position).toBe('-1,0');
            expect(await page.evaluate(() => window.game.enemies.length)).toBe(3);
            await shot('4-retreat');

            await page.evaluate(() => {
                const g = window.game;
                for (const orc of [...g.enemies]) {
                    g.combatOrchestrator.initiateCombat(orc);
                    g.combat.phase = 'attack';
                    g.combatOrchestrator.combatAttackTotal = orc.armor;
                    g.combatOrchestrator.executeAttackAction();
                }
            });
            await expect(modal).toContainText(/(Züge|Turns): 1, (Wunden|wounds): 1/);
            await shot('5-won');
            await modal.getByRole('button').first().click();
            await expect(modal).toContainText(/Bestwert|best/);
            await page.keyboard.press('Enter');
            await expect(modal).toHaveCount(0);
            expect(pageErrors).toEqual([]);
        });
    });
}
