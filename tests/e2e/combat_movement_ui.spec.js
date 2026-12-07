import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: moving into an enemy hex started combat but left the stale
 * movement controls ("Confirm Move" / "Cancel") and the movement coach
 * strip visible during the Block phase. Cause: initiateCombat emits
 * COMBAT_STARTED (which re-renders the action bar) while movementMode is
 * still true; exitMovementMode ran afterwards but emitted no event the
 * action bar listens to, so the stale buttons stayed for the whole fight.
 */
test.describe('Combat start clears movement UI', () => {
    test.setTimeout(60000);

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('no movement controls are shown during combat', async ({ page }) => {
        const gf = new GameFlow(page);

        // Setup: weak enemy on an adjacent revealed hex, hero in movement
        // mode with points to spend - then a REAL canvas click moves in.
        const target = await page.evaluate(() => {
            const game = window.game;
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Probe Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 1; enemy.health = 1; enemy.attack = 1;
            game.enemies.push(enemy);
            game.hero.position = { q: 0, r: 0 };
            game.hero.movementPoints = 5;
            game.enterMovementMode();
            game.render();
            return { q: 0, r: -1 };
        });

        const pos = await gf.getHexScreenPos(target.q, target.r);
        await page.mouse.click(pos.x, pos.y);

        await expect.poll(async () => page.evaluate(() => !!window.game.combat), { timeout: 10000 }).toBe(true);

        // Movement confirm/cancel must be gone, combat controls present.
        await expect(page.locator('[data-action-id="move-confirm"]')).toHaveCount(0);
        await expect(page.locator('[data-action-id="move-cancel"]')).toHaveCount(0);
        await expect(page.locator('#execute-attack-btn')).toBeVisible({ timeout: 5000 });

        const coach = await page.locator('#coach-strip').innerText().catch(() => '');
        expect(coach.toLowerCase()).not.toContain('click a reachable hex');
        expect(coach.toLowerCase()).not.toContain('klicke ein erreichbares hex');
    });
});
