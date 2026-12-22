import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: the action-bar Heal button never appeared. Its visibility
 * condition compared the wounds ARRAY with `(hero.wounds || 0) > 0`, which
 * is always false for an array of wound cards (NaN comparison) - even
 * though the hero logic itself uses wounds.length correctly. With a wound
 * and healing points available, the Heal action must show and heal.
 */
test.describe('Heal action (real UI)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('heal button appears with wound + healing points and heals on click', async ({ page }) => {
        await page.evaluate(() => {
            const g = window.game;
            g.hero.takeWound();
            g.hero.healingPoints = 2;
            g.renderHand();
            g.updateStats();
            g.actionBarManager?.render();
        });
        const before = await page.evaluate(() => ({
            wounds: window.game.hero.wounds.length,
            healing: window.game.hero.healingPoints,
        }));
        expect(before.wounds).toBeGreaterThan(0);
        expect(before.healing).toBe(2);

        const healBtn = page.locator('[data-action-id="heal"]');
        await expect(healBtn).toBeVisible({ timeout: 5000 });
        await healBtn.click();
        await page.waitForTimeout(800);

        const after = await page.evaluate(() => ({
            wounds: window.game.hero.wounds.length,
            healing: window.game.hero.healingPoints,
            logTail: document.querySelector('#game-log')?.innerText.slice(-200),
        }));
        expect(after.wounds).toBe(before.wounds - 1);
        expect(after.healing).toBe(before.healing - 1);
        expect(after.logTail).toMatch(/geheilt|healed/);
    });
});
