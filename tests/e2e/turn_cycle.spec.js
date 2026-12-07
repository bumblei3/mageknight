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

    test('six end turns advance to round 2 night and Volkare marches', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));

        // Setup: reveal the hex west of Volkare's spawn so his greedy step
        // toward the portal has somewhere to go.
        const before = await page.evaluate(() => {
            const g = window.game;
            // Clone an existing hex into (-2,0) so Volkare's greedy step
            // toward the portal has a revealed hex to move onto.
            const src = g.hexGrid.getHex(-1, 0);
            if (src) {
                g.hexGrid.hexes.set(g.hexGrid.getHexKey(-2, 0), { ...src, q: -2, r: 0, terrain: 'plains', revealed: true });
            }
            const hex = g.hexGrid.getHex(-2, 0);
            if (hex) hex.revealed = true;
            return {
                round: g.timeManager.round,
                isDay: g.timeManager.isDay(),
                turn: g.turnManager.turnNumber,
                volkare: g.volkare ? { ...g.volkare.position } : null,
                westHex: !!hex,
            };
        });
        expect(before.round).toBe(1);

        for (let i = 0; i < 6; i++) {
            await page.locator('#action-bar-end-turn').click();
            await page.waitForTimeout(700);
        }

        const after = await page.evaluate(() => ({
            round: window.game.timeManager.round,
            isNight: window.game.timeManager.isNight(),
            turn: window.game.turnManager.turnNumber,
            volkare: window.game.volkare ? { ...window.game.volkare.position } : null,
            handSize: window.game.hero.hand.length,
            logTail: document.querySelector('#game-log')?.innerText.slice(-300),
        }));
        console.log('MEASURE after6turns: ' + JSON.stringify({ before, after, pageErrors }));

        expect(after.turn).toBeGreaterThanOrEqual(6);
        expect(after.round).toBe(2);
        expect(after.isNight).toBe(true);
        // Volkare took his round step west->east toward the portal.
        expect(after.volkare).not.toEqual(before.volkare);
        expect(after.logTail).toContain('Volkare marches');
        expect(after.logTail).not.toContain('not a function');
        expect(pageErrors).toEqual([]);
    });
});
