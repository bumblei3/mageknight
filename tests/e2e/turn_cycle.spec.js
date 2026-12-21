import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Long-session regression: ending the 6th turn threw
 * "advanceTime is not a function" (TurnManager called a TimeManager method
 * that never existed), aborting end-of-turn processing and freezing the
 * counter. The top bar now shows the turn ("Zug N"), one up per end turn.
 */
test.describe('Turn cycle advances (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('the turn counter in the top bar goes up with every end turn', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        const shown = () => page.locator('#turn-number').textContent();

        expect(await shown()).toBe('1');
        for (let i = 1; i <= 6; i++) {
            await page.locator('#action-bar-end-turn').click();
            await expect.poll(shown, { timeout: 5000 }).toBe(String(i + 1));
        }

        const after = await page.evaluate(() => ({
            turn: window.game.turnManager.turnNumber,
            logTail: document.querySelector('#game-log')?.innerText.slice(-300),
        }));
        expect(after.turn).toBe(6);
        expect(after.logTail).not.toContain('not a function');
        expect(pageErrors).toEqual([]);
    });
});
