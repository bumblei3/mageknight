import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Combat at phone width (390x844, touch) with real taps.
 *
 * The combat panel lives in the right sidebar, which is an off-canvas
 * drawer on mobile — showCombatPanel must slide it in automatically or
 * the fight is unplayable. Sideways play (right-click on desktop) must be
 * reachable via the card long-press preview (500ms touch hold in
 * js/ui/components/Card.ts), since touch has no right click.
 */
test.describe('mobile combat (390x844 touch, real taps)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    async function startBlockPhaseCombat(page, gf) {
        await page.evaluate(() => {
            const game = window.game;
            const rage =
                [...(game.hero.deck || []), ...game.hero.hand].find((c) => c.name === 'Rage') ||
                game.hero.hand[0];
            game.hero.hand = [rage];
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Mobile Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 0; enemy.health = 2; enemy.attack = 0;
            game.enemies.push(enemy);
            game.hero.position = { q: 0, r: 0 };
            game.hero.movementPoints = 99;
            game.renderHand();
            game.enterMovementMode();
            game.render();
        });
        const pos = await gf.getHexScreenPos(0, -1);
        await page.touchscreen.tap(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');
    }

    test('combat auto-opens the right drawer; block-done, card tap and execute win the fight', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        const gf = new GameFlow(page);
        await startBlockPhaseCombat(page, gf);

        // Right drawer slid in automatically; combat panel inside viewport.
        await expect(page.locator('.hud-right')).toHaveClass(/expanded/);
        await expect(page.locator('#combat-panel')).toBeVisible({ timeout: 5000 });
        // The drawer slides in (0.3 s): wait for it to arrive, then the panel
        // must end inside the viewport.
        await expect.poll(async () => {
            const panelBox = await page.locator('#combat-panel').boundingBox();
            return panelBox ? panelBox.x + panelBox.width : Infinity;
        }, { timeout: 5000 }).toBeLessThanOrEqual(390);

        await page.locator('#execute-attack-btn').tap();
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('attack');

        await page.locator('#hand-cards .mk-card', { hasText: 'Rage' }).first().tap();
        await page.waitForTimeout(800);
        const attackTotal = await page.evaluate(() => window.game.combatOrchestrator.combatAttackTotal);
        expect(attackTotal).toBeGreaterThan(0);

        await page.locator('#execute-attack-btn').tap();
        await expect.poll(async () => page.evaluate(() => window.game.combat), { timeout: 10000 }).toBeNull();
        expect(errors).toEqual([]);
    });

    test('long-press preview offers sideways block in block phase', async ({ page }) => {
        const gf = new GameFlow(page);
        await startBlockPhaseCombat(page, gf);

        const card = page.locator('#hand-cards .mk-card', { hasText: 'Rage' }).first();
        const box = await card.boundingBox();
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;

        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x, y, id: 1 }],
        });
        await page.waitForTimeout(900);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

        const sidewaysBlock = page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="block"]');
        await expect(sidewaysBlock).toBeVisible({ timeout: 5000 });
        await sidewaysBlock.tap();
        await page.waitForTimeout(800);

        const after = await page.evaluate(() => ({
            hand: window.game.hero.hand.length,
            block: window.game.combatOrchestrator.combatBlockTotal,
        }));
        expect(after.hand).toBe(0);
        expect(after.block).toBe(1);
    });
});
