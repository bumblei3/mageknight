import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * The fight step asks for the red die in the mana source. It was hidden on
 * screens below 820px height and lay under the tutorial box on phones and
 * tablets: the step could not be done as written. Real clicks, so anything
 * in the way fails the test.
 */
const SIZES = {
    'laptop 1366x768': { width: 1366, height: 768 },
    'laptop 1280x720': { width: 1280, height: 720 },
    'tablet 820x1180': { width: 820, height: 1180 },
    'phone 390x844': { width: 390, height: 844 },
    'small phone 360x640': { width: 360, height: 640 },
};

for (const [name, viewport] of Object.entries(SIZES)) {
    test.describe(`tutorial fight on ${name}`, () => {
        test.use({ viewport });

        test('block, take the red die, strong Rage, win', async ({ page }) => {
            const gf = new GameFlow(page);
            await gf.loadGame();
            await page.locator('#tutorial-box').waitFor();
            await page.evaluate(() => {
                const g = window.game;
                g.hero.position = { ...g.enemies[0].position };
                g.combatOrchestrator.initiateCombat(g.enemies[0]);
                g.tutorial.showStep(g.tutorial.steps.findIndex((s) => s.id === 'block'));
            });
            const card = (n) => page.locator('#hand-cards .mk-card[data-index]', { hasText: n }).first();
            const fightBtn = page.locator('#execute-attack-btn');
            const click = (l) => l.click({ timeout: 8000 });

            await click(card('Determination'));
            await expect(page.locator('#tutorial-progress')).toContainText('✓');
            await click(fightBtn);
            await expect.poll(() => page.evaluate(() => window.game.combat?.phase)).toBe('attack');

            const die = page.locator('#mana-source .mana-die.red:not(.used)');
            await expect(die).toHaveAttribute('data-tutorial-highlight', 'true');
            // Clickable is not enough: the drawer was fully transparent on phones.
            const opacity = await die.evaluate((el) => {
                let o = 1;
                for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
                return o;
            });
            expect(opacity).toBeGreaterThan(0.9);
            await click(die);
            await expect.poll(() => page.evaluate(() => window.game.hero.hasMana('red'))).toBe(true);
            await page.waitForTimeout(500);
            await click(card('Rage'));
            await click(page.locator('#play-strong-btn'));
            await expect(page.locator('#tutorial-progress')).toContainText('4');
            await click(fightBtn);
            await expect.poll(() => page.evaluate(() => window.game.enemies.length)).toBe(0);
        });
    });
}
