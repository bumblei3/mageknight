import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Layout regression at 1280x720 in combat:
 * - The right sidebar flex-shrinks its panels: the Mana panel collapsed to
 *   a 26px strip (dice invisible) while the Combat panel overflowed past
 *   the sidebar height.
 * - Compact hand cards are height-fixed at 140px but their content needs
 *   ~197px, so effect/reason text is clipped at the card's bottom edge.
 */
test.describe('Combat layout at 1280x720', () => {
    test.setTimeout(90000);

    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('mana dice visible, execute button inside combat panel, card text unclipped', async ({ page }) => {
        const gf = new GameFlow(page);

        // Setup: deterministic combat via real canvas move-in.
        await page.evaluate(() => {
            const game = window.game;
            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Layout Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 3; enemy.health = 4; enemy.attack = 2;
            game.enemies.push(enemy);
            game.hero.position = { q: 0, r: 0 };
            game.hero.movementPoints = 5;
            game.enterMovementMode();
            game.render();
        });
        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => !!window.game.combat), { timeout: 10000 }).toBe(true);
        await page.waitForTimeout(800);

        // Mana dice must be actually visible, not squeezed into a header strip.
        const manaBox = await page.locator('.mana-panel').boundingBox();
        const dieBox = await page.locator('.mana-panel .mana-die').first().boundingBox();
        expect(manaBox, 'mana panel exists').not.toBeNull();
        expect(dieBox, 'at least one mana die exists').not.toBeNull();
        expect(dieBox.height, `mana die height ${dieBox?.height}`).toBeGreaterThan(10);
        expect(dieBox.y).toBeGreaterThanOrEqual(manaBox.y);
        expect(dieBox.y + dieBox.height).toBeLessThanOrEqual(manaBox.y + manaBox.height + 1);

        // Execute button stays inside the combat panel bounds.
        const panelBox = await page.locator('.combat-panel').boundingBox();
        const btnBox = await page.locator('#execute-attack-btn').boundingBox();
        expect(panelBox).not.toBeNull();
        expect(btnBox).not.toBeNull();
        expect(btnBox.y + btnBox.height).toBeLessThanOrEqual(panelBox.y + panelBox.height + 1);
        expect(btnBox.y).toBeGreaterThanOrEqual(panelBox.y);

        // No hand card content clipped at the bottom edge.
        const clipped = await page.evaluate(() =>
            [...document.querySelectorAll('#hand-cards .mk-card')].map((c) => ({
                name: c.querySelector('.mk-card__name')?.textContent || '?',
                scrollH: c.scrollHeight,
                clientH: c.clientHeight,
            })).filter((c) => c.scrollH > c.clientH + 2)
        );
        expect(clipped, `clipped cards: ${JSON.stringify(clipped)}`).toEqual([]);
    });
});
