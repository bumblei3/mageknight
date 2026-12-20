import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Long-session regression: ending the 6th turn threw
 * "advanceTime is not a function" (TurnManager called a TimeManager method
 * that never existed), aborting end-of-turn processing - the round/day-night
 * cycle froze at round 1 day and Volkare (driven by TIME_CHANGED) never
 * moved for the whole game.
 */
test.describe('Turn cycle advances (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('six end turns advance to round 2 night', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));

        const before = await page.evaluate(() => ({
            round: window.game.timeManager.round,
            turn: window.game.turnManager.turnNumber,
        }));
        expect(before.round).toBe(1);

        for (let i = 0; i < 6; i++) {
            await page.locator('#action-bar-end-turn').click();
            await page.waitForTimeout(700);
        }

        const after = await page.evaluate(() => ({
            round: window.game.timeManager.round,
            isNight: window.game.timeManager.isNight(),
            turn: window.game.turnManager.turnNumber,
            handSize: window.game.hero.hand.length,
            logTail: document.querySelector('#game-log')?.innerText.slice(-300),
        }));
        console.log('MEASURE after6turns: ' + JSON.stringify({ before, after, pageErrors }));

        expect(after.turn).toBeGreaterThanOrEqual(6);
        expect(after.round).toBe(2);
        expect(after.isNight).toBe(true);
        expect(after.logTail).not.toContain('not a function');
        expect(pageErrors).toEqual([]);
    });
});
