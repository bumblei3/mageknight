import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: the combat action-bar buttons (skip ranged, done blocking,
 * execute attack, end combat) advertise the Space shortcut (<kbd>Space</kbd>
 * and "Space (…)" tooltips; the secondary hint even says "Space = skip
 * phase"). But ShortcutManager binds Space to END_TURN, so pressing Space
 * in combat only produced the "finish the combat first" end-turn warning
 * and never advanced the phase. Space in combat must run the current
 * phase's action; Space outside combat must still end the turn.
 */
test.describe('Combat Space shortcut (real keyboard)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    async function startBlockPhaseCombat(page) {
        const gf = new GameFlow(page);
        await page.evaluate(() => {
            const game = window.game;
            const rage =
                [...(game.hero.deck || []), ...game.hero.hand].find((c) => c.name === 'Rage') ||
                game.hero.hand[0];
            game.hero.hand = [rage];
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Shortcut Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 2; enemy.health = 3; enemy.attack = 0; // 0 attack: damage phase auto-resolves (nothing to assign)
            game.enemies.push(enemy);
            game.hero.position = { q: 0, r: 0 };
            game.hero.movementPoints = 5;
            game.renderHand();
            game.enterMovementMode();
            game.render();
        });
        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        // Ranged auto-skips with no ranged card in hand -> Block phase.
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');
        // Keyboard input must target the page, not a focused button
        // (Space on a focused button activates that button natively).
        await page.evaluate(() => document.activeElement?.blur?.());
    }

    test('Space in Block phase advances to Attack instead of end-turn warning', async ({ page }) => {
        await startBlockPhaseCombat(page);

        // The one phase control is on screen (combat panel); Space does the same.
        await expect(page.locator('#execute-attack-btn')).toBeVisible();
        await expect(page.locator('#execute-attack-btn')).toHaveText(/Block beenden|End Block/);
        await expect(page.locator('#action-bar [data-action-id="combat-block-done"]')).toBeHidden();

        await page.keyboard.press('Space');

        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 8000 }).toBe('attack');
        const log = await page.evaluate(() => document.querySelector('#game-log')?.innerText.slice(-400) || '');
        expect(log).not.toContain('Finish the combat before ending your turn');
    });

    test('Space outside combat still ends the turn', async ({ page }) => {
        await page.evaluate(() => {
            const g = window.game;
            g.hero.movementPoints = 0;
            document.activeElement?.blur?.();
        });
        const before = await page.evaluate(() => window.game.turnManager.turnNumber);
        await page.keyboard.press('Space');
        await expect.poll(async () => page.evaluate(() => window.game.turnManager.turnNumber), { timeout: 8000 })
            .toBeGreaterThan(before);
    });
});
