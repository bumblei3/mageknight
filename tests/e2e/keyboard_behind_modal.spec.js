import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression: the card-play modal (#card-play-modal) is shown via inline
 * style.display='flex' without .show/.active, so isUIBlocked() does not
 * see it. Keyboard shortcuts therefore fired BEHIND the open modal:
 * pressing 1-5 played a card while the modal still waited for a
 * basic/strong choice (leaving a stale modal bound to the old index),
 * and Space ended the turn behind the modal. Shortcuts must be inert
 * while any modal is open.
 */
test.describe('Keyboard shortcuts behind card-play modal (real keyboard)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    // Deterministic setup (mana_keyboard recipe): hand=[Stamina, Rage],
    // take a green die so Stamina's strong variant is affordable (Rage's
    // red strong is not), open the card-play modal for Stamina (index 0)
    // with a real card click.
    async function openCardPlayModal(page) {
        await page.evaluate(() => {
            const g = window.game;
            const pool = [...(g.hero.deck || []), ...g.hero.hand];
            const stamina = pool.find((c) => c.name === 'Stamina');
            const rage = pool.find((c) => c.name === 'Rage');
            const removed = new Set([...g.hero.hand].filter((c) => c !== stamina && c !== rage));
            g.hero.hand = [stamina, rage];
            g.hero.deck = (g.hero.deck || []).filter((c) => !removed.has(c));
            g.hero.movementPoints = 0;
            g.hero.tempMana = [];
            if (Array.isArray(g.hero.manaInventory)) g.hero.manaInventory = [];
            if (Array.isArray(g.manaSource.dice) && g.manaSource.dice.length > 0) {
                g.manaSource.dice[0] = 'green';
            }
            g.manaSource.usedDice?.clear?.();
            g.renderHand();
            if (typeof g.renderMana === 'function') g.renderMana();
            g.updateStats();
        });
        const die = page.locator('button.mana-die.green, button.mana-die.gold').first();
        await expect(die).toBeVisible({ timeout: 5000 });
        await die.click();
        await expect.poll(async () => page.evaluate(() => window.game.hero.tempMana.length), { timeout: 5000 }).toBeGreaterThan(0);

        await page.locator('#hand-cards .card, #hand-cards .mk-card').first().click();
        await expect(page.locator('#card-play-modal')).toBeVisible({ timeout: 5000 });
        expect(await page.evaluate(() => window.game.hero.hand.length)).toBe(2);
        // Keys must target the page, not a focused control inside/behind the modal.
        await page.evaluate(() => document.activeElement?.blur?.());
    }

    test('number key behind open card-play modal does not play another card', async ({ page }) => {
        await openCardPlayModal(page);

        // Card 2 (Rage) has no affordable strong variant, so a direct
        // handleCardClick would finishCardPlay it immediately.
        await page.keyboard.press('2');
        await page.waitForTimeout(800);

        const state = await page.evaluate(() => ({
            hand: window.game.hero.hand.length,
            modalDisplay: getComputedStyle(document.getElementById('card-play-modal')).display,
        }));
        expect(state.hand).toBe(2);
        expect(state.modalDisplay).not.toBe('none');
    });

    test('Space behind open card-play modal does not end the turn', async ({ page }) => {
        await openCardPlayModal(page);
        const before = await page.evaluate(() => window.game.turnManager.turnNumber);

        await page.keyboard.press('Space');
        await page.waitForTimeout(800);

        expect(await page.evaluate(() => window.game.turnManager.turnNumber)).toBe(before);
        expect(await page.evaluate(() => window.game.hero.hand.length)).toBe(2);
    });
});
