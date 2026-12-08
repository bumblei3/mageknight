import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Organic defeat playthrough (real input only).
 *
 * There was no hero-death rule wired at all: nothing ever set
 * `result.defeat`, wounds accumulated without bound, and the defeat
 * overlay was unreachable in real play. Mage Knight core rule: when
 * wounds fill the hand limit, the hero is defeated. Setup only steers
 * the odds (attack-20 enemy, empty block); the death itself — damage
 * resolution, defeat overlay, restart — happens through real clicks.
 */
test.describe('defeat playthrough (real input)', () => {
    test.setTimeout(180000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('lethal damage fills the hand with wounds -> defeat overlay -> restart fresh', async ({ page }) => {
        const gf = new GameFlow(page);

        await page.evaluate(() => {
            const game = window.game;
            const pool = [...(game.hero.deck || []), ...game.hero.hand];
            const moveOnly = pool.find((c) => {
                const b = c.basicEffect || {};
                const s = c.strongEffect || {};
                return (b.move || s.move) > 0 && !(b.attack || s.attack || b.ranged || s.ranged || b.block || s.block);
            }) || game.hero.hand[0];
            game.hero.hand = [moveOnly];
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Doom Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 99; enemy.health = 99; enemy.attack = 20;
            game.enemies.push(enemy);
            game.hero.position = { q: 0, r: 0 };
            game.hero.movementPoints = 99;
            game.renderHand();
            game.enterMovementMode();
            game.render();
        });

        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');

        // Take the hit unblocked: end block with 0 block, then resolve damage
        // via the combat panel's execute button (damage phase action).
        await page.locator('[data-action-id="combat-block-done"]').click();
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('damage');
        await page.locator('#execute-attack-btn').click();

        await expect.poll(async () => page.evaluate(() => window.game.hero.wounds.length), { timeout: 10000 })
            .toBeGreaterThanOrEqual(1);
        const wounds = await page.evaluate(() => ({
            count: window.game.hero.wounds.length,
            handLimit: window.game.hero.handLimit,
        }));
        expect(wounds.count).toBeGreaterThanOrEqual(wounds.handLimit);

        // Attack phase with no cards played kills the turn: execute at 0 ends combat.
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('attack');
        await page.locator('#execute-attack-btn').click();

        const overlay = page.locator('#game-over-defeat-modal');
        await expect(overlay).toBeVisible({ timeout: 10000 });
        const stats = await page.evaluate(() =>
            document.getElementById('game-over-defeat-stats')?.textContent || '');
        expect(stats).toContain(`Wunden: ${wounds.count}`);
        expect(stats).not.toContain('HP:');

        await page.locator('#game-over-restart-btn').click();
        await expect(overlay).toBeHidden({ timeout: 5000 });
        const fresh = await page.evaluate(() => ({
            gameState: window.game.gameState,
            wounds: window.game.hero.wounds.length,
            fame: window.game.hero.fame,
            hand: window.game.hero.hand.length,
            combat: window.game.combat,
        }));
        expect(fresh.gameState).toBe('playing');
        expect(fresh.wounds).toBe(0);
        expect(fresh.fame).toBe(0);
        expect(fresh.hand).toBeGreaterThan(0);
        expect(fresh.combat).toBeNull();
    });
});
