
import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow';

test.describe('Card Interaction Flow', () => {
    test.beforeEach(async ({ page }) => {
        page.on('console', msg => console.log('PAGE LOG:', msg.text()));
        await page.goto('/');
        await page.locator('#loading-screen').waitFor({ state: 'hidden', timeout: 15000 });

        // Setup game state
        await page.evaluate(() => {
            console.log('Setting up test state...');
            const Game = window.game;
            // Free play: the guided tutorial would lock all but its own card.
            Game.tutorial?.stop?.();
            // Ensure we have a clean state without enemies nearby for interaction tests
            Game.mapManager.hexGrid.setHex(0, 0, { terrain: 'plains' });
            Game.hero.reset();
            Game.hero.position = { q: 0, r: 0 };

            // Finding cards: Check both deck and current hand (since game auto-draws)
            const allCards = [...Game.hero.deck, ...Game.hero.hand];
            const stamina = allCards.find(c => c.id === 'stamina' || c.name === 'Stamina');
            const promise = allCards.find(c => c.id === 'promise' || c.name === 'Promise');

            // clear hand first
            Game.hero.hand = [];

            if (stamina) Game.hero.hand.push(stamina);
            if (promise) Game.hero.hand.push(promise);

            // Add a wound
            Game.hero.takeWound();

            Game.ui.handRenderer.renderHandCards(Game.hero.hand,
                (i, c) => {
                    console.log('Card clicked:', i, c.name);
                    Game.interactionController.handleCardClick(i, c);
                }
            );
            Game.ui.updateHeroStats(Game.hero);
        });
    });

    test('should play basic card effect by clicking (auto-play without mana)', async ({ page }) => {
        // Initial state
        const initialPoints = await page.evaluate(() => window.game.hero.movementPoints);
        expect(initialPoints).toBe(0);

        // Click Stamina card (Green) - use .card or .mk-card selector
        // Since no mana is available, the basic effect should auto-play without modal
        const card = page.locator('#hand-cards .card, #hand-cards .mk-card').filter({ hasText: 'Stamina' }).first();
        await card.click({ timeout: 10000 });

        // No modal should appear (auto-play basic effect)
        // Verify movement points increased (Stamina gives 2)
        await expect(async () => {
            const points = await page.evaluate(() => window.game.hero.movementPoints);
            expect(points).toBe(2);
        }).toPass();

        // Verify card moved (hand size 3 -> 2)
        const handSize = await page.locator('#hand-cards .card, #hand-cards .mk-card').count();
        expect(handSize).toBe(2);
    });

    test('should show error when clicking wound card', async ({ page }) => {
        const woundCard = page.locator('.card.wound-card, .mk-card--wound').first();
        await expect(woundCard).toBeVisible();

        // Click it (force: the hand-cards layer overlaps the card's hit-test point)
        await woundCard.click({ force: true });

        // Hand size should NOT change (3 cards)
        const handSize = await page.locator('#hand-cards .card, #hand-cards .mk-card').count();
        expect(handSize).toBe(3);
    });

    test('should open modal for strong effect if mana is available', async ({ page }) => {
        // Give usable mana to hero (tempMana is what spendMana checks)
        await page.evaluate(() => {
            window.game.hero.tempMana = ['green'];
        });

        // Click Stamina card (Green)
        const card = page.locator('#hand-cards .card, #hand-cards .mk-card').filter({ hasText: 'Stamina' }).first();
        await card.click({ timeout: 10000 });

        // Modal should appear
        const modal = page.locator('#card-play-modal');
        await expect(modal).toBeVisible();

        // Click "Play Strong"
        await page.locator('#play-strong-btn').click();

        // Verify strong effect (Stamina Strong = 4 movement)
        await expect(async () => {
            const points = await page.evaluate(() => window.game.hero.movementPoints);
            expect(points).toBe(4);
        }).toPass();
    });

    test('should play card sideways via right click', async ({ page }) => {
        // Right-click opens the card window; outside a fight it offers +1 movement.
        const before = await page.evaluate(() => window.game.hero.movementPoints);
        await page.locator('#hand-cards .mk-card', { hasText: 'Promise' }).first().click({ button: 'right' });
        const preview = page.locator('.mk-card-preview');
        await expect(preview.locator('[data-action="play-sideways"][data-effect="block"]')).toHaveCount(0);
        await preview.locator('[data-action="play-sideways"][data-effect="movement"]').click();

        await expect.poll(() => page.evaluate(() => window.game.hero.movementPoints)).toBe(before + 1);
        expect(await page.evaluate(() => window.game.hero.hand.some((c) => c.id === 'promise'))).toBe(false);
        await expect(preview).toBeHidden();
        // The log says what happened, as it does for a normal play.
        await expect(page.locator('#game-log')).toContainText(/Promise (seitlich gespielt|played sideways)/);
    });
});
