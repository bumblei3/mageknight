import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Sideways play in combat via the real UI: right-click a card, use the
 * preview modal's sideways option. In Block phase that must add +1 block.
 * Playing the same attack card upright in Block phase must be rejected
 * without consuming it (previously it vanished with no effect).
 */
test.describe('Sideways play in combat (real UI)', () => {
    test.setTimeout(90000);

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('attack card: upright in Block rejected, sideways block counts', async ({ page }) => {
        const gf = new GameFlow(page);

        // Setup: deterministic hand (one attack card), weak enemy adjacent,
        // move in with a real canvas click to start combat (Block phase,
        // ranged auto-skips with no ranged card in hand).
        await page.evaluate(() => {
            const game = window.game;
            const rage =
                [...(game.hero.deck || []), ...game.hero.hand].find((c) => c.name === 'Rage') ||
                game.hero.hand[0];
            game.hero.hand = [rage];
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Sideways Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 2; enemy.health = 3; enemy.attack = 2;
            game.enemies.push(enemy);
            game.hero.position = { q: 0, r: 0 };
            game.hero.movementPoints = 5;
            game.renderHand();
            game.enterMovementMode();
            game.render();
        });
        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');

        const rageCard = page.locator('#hand-cards .card, #hand-cards .mk-card', { hasText: 'Rage' }).first();
        await expect(rageCard).toBeVisible();

        // 1) Upright play in Block phase: rejected, card stays in hand.
        await rageCard.click();
        await page.waitForTimeout(800);
        const afterUpright = await page.evaluate(() => ({
            hand: window.game.hero.hand.length,
            block: window.game.combatOrchestrator.combatBlockTotal,
            log: document.querySelector('#game-log')?.innerText.slice(-300),
        }));
        expect(afterUpright.hand).toBe(1);
        expect(afterUpright.block).toBe(0);
        expect(afterUpright.log).toContain('stays in hand');

        // 2) Right-click -> preview modal -> sideways Block (+1).
        await rageCard.click({ button: 'right' });
        const sidewaysBlock = page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="block"]');
        await expect(sidewaysBlock).toBeVisible({ timeout: 5000 });
        await sidewaysBlock.click();
        await page.waitForTimeout(800);

        const afterSideways = await page.evaluate(() => ({
            hand: window.game.hero.hand.length,
            block: window.game.combatOrchestrator.combatBlockTotal,
            activeBlocks: window.game.combatOrchestrator.activeBlocks,
        }));
        expect(afterSideways.hand).toBe(0);
        expect(afterSideways.block).toBe(1);
        expect(afterSideways.activeBlocks).toEqual([{ value: 1, element: 'physical' }]);
    });
});
