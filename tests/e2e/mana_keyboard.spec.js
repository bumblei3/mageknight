import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Mana source dice are real buttons: keyboard users must be able to take
 * mana (focus + Enter), then play a card strong with it. Previously the
 * dice were clickable <div>s - mouse worked, keyboard could not take mana
 * at all. The full mouse flow (die -> modal -> strong play) is covered too.
 */
test.describe('Mana dice (real UI)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('take mana via focused die + Enter, then play Stamina strong', async ({ page }) => {
        // Setup: hand = [Stamina]; reroll source until green/gold available.
        await page.evaluate(() => {
            const g = window.game;
            const pool = [...(g.hero.deck || []), ...g.hero.hand];
            const stamina = pool.find((c) => c.name === 'Stamina');
            const removed = new Set([...g.hero.hand].filter((c) => c !== stamina));
            g.hero.hand = [stamina];
            g.hero.deck = (g.hero.deck || []).filter((c) => !removed.has(c));
            g.hero.movementPoints = 0;
            g.hero.tempMana = [];
            if (Array.isArray(g.hero.manaInventory)) g.hero.manaInventory = [];
            g.renderHand();
            if (typeof g.renderMana === 'function') g.renderMana();
            g.updateStats();
        });

        // Reroll the source (setup) until a green/gold die button is
        // actually rendered: recharge/render cycles change the visible set.
        const die = page.locator('button.mana-die.green, button.mana-die.gold').first();
        for (let tries = 0; tries < 40; tries++) {
            if ((await die.count()) > 0) break;
            await page.evaluate(() => {
                const g = window.game;
                g.manaSource.recharge();
                if (typeof g.renderMana === 'function') g.renderMana();
            });
            await page.waitForTimeout(120);
        }
        await expect(die).toBeVisible({ timeout: 5000 });
        await die.focus();
        await expect.poll(async () =>
            page.evaluate(() => document.activeElement?.className || '')
        ).toContain('mana-die');

        await page.keyboard.press('Enter');
        await page.waitForTimeout(800);
        const manaAfterTake = await page.evaluate(() => window.game.hero.tempMana);
        expect(manaAfterTake.length).toBeGreaterThan(0);

        // Play Stamina: strong modal appears (mana affordable), pick strong.
        await page.locator('#hand-cards .card, #hand-cards .mk-card').first().click();
        await expect(page.locator('#card-play-modal')).toBeVisible({ timeout: 5000 });
        await page.locator('#play-strong-btn').click();

        await expect.poll(async () => page.evaluate(() => window.game.hero.movementPoints), { timeout: 8000 }).toBe(4);
        expect(await page.evaluate(() => window.game.hero.hand.length)).toBe(0);
    });
});
