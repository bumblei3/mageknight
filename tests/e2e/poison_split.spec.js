import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Poison wound split (real combat entry via canvas click): the documented
 * rule gives the hero 2 wounds per poison wound dealt — one to HAND and
 * one to DISCARD. Pre-fix, calculateDamage routed ALL poison wounds to
 * the discard pile (hand got 0), so the hand-blocking half of poison
 * never happened (and wounds[] only counted the discard half).
 *
 * Setup stages a poison enemy (attack 6) on a revealed neighbour hex and
 * walks in with a real canvas click; block-done resolves the damage.
 * Expected with armor 2: base = ceil(6/2) = 3 → 3 hand + 3 discard.
 */
test.describe('poison wound split (real combat)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        await new GameFlow(page).ensureGameStarted();
    });

    test('poison damage splits wounds between hand and discard', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        const gf = new GameFlow(page);

        const target = await page.evaluate(() => {
            const g = window.game;
            const heroKey = g.hexGrid.getHexKey(g.hero.position.q, g.hero.position.r);
            let enemyHex = null;
            for (const [key, hex] of g.hexGrid.hexes) {
                if (key !== heroKey && hex.revealed) { enemyHex = hex; break; }
            }
            const nbrs = g.hexGrid.getNeighbors(enemyHex.q, enemyHex.r)
                .filter((n) => g.hexGrid.hasHex(n.q, n.r));
            const enemy = g.enemyAI.generateEnemy('plains', g.hero.level);
            enemy.poison = true;
            enemy.attack = 6;
            enemy.armor = 99;
            enemy.hp = 99;
            enemy.brutal = false;
            enemy.swift = false;
            enemy.vampiric = false;
            enemy.abilities = ['poison'];
            enemy.attackType = 'physical';
            enemy.position = { q: enemyHex.q, r: enemyHex.r };
            g.enemies.push(enemy);
            g.hero.position = { q: nbrs[0].q, r: nbrs[0].r };
            g.hero.movementPoints = 99;
            g.hero.fame = -100; // suppress incidental level-ups
            g.actionManager.enterMovementMode();
            g.updateStats();
            return { q: enemyHex.q, r: enemyHex.r };
        });
        console.log('POISON target hex:', JSON.stringify(target));

        const pos = await gf.getHexScreenPos(target.q, target.r);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(
            () => page.evaluate(() => window.game.combat?.phase ?? null),
            { timeout: 10000 },
        ).toBeTruthy();

        // Walk ranged/block/damage phases with real phase buttons until
        // the damage is resolved and the attack phase is reached.
        for (let i = 0; i < 5; i++) {
            const phase = await page.evaluate(() => window.game.combat?.phase ?? null);
            if (phase === 'attack') break;
            if (phase === 'ranged') {
                await page.locator('[data-action-id="combat-ranged"]').click();
            } else if (phase === 'block') {
                await page.locator('[data-action-id="combat-block-done"]').click();
            } else if (phase === 'damage') {
                await page.locator('#execute-attack-btn').click();
            }
            await page.waitForTimeout(800);
        }
        await expect.poll(
            () => page.evaluate(() => window.game.combat?.phase ?? null),
            { timeout: 10000 },
        ).toBe('attack');

        const dist = await page.evaluate(() => {
            const h = window.game.hero;
            const isWound = (c) => typeof c.isWound === 'function' && c.isWound();
            return {
                armor: h.armor,
                woundsTotal: h.wounds.length,
                handWounds: h.hand.filter(isWound).length,
                discardWounds: h.discard.filter(isWound).length,
            };
        });
        console.log('POISON distribution:', JSON.stringify(dist));
        expect(pageErrors).toEqual([]);
        // ceil(6 / armor 2) = 3 base wounds -> 3 to hand + 3 to discard.
        expect(dist.handWounds).toBe(3);
        expect(dist.discardWounds).toBe(3);
        expect(dist.woundsTotal).toBe(6);
    });
});
