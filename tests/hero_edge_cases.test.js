
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Hero from '../js/hero.js';
import { Card, CARD_TYPES } from '../js/card.js';
import { setupGlobalMocks, resetMocks, createSpy } from './test-mocks.js';

// Setup global mocks
setupGlobalMocks();

describe('Hero Edge Cases', () => {
    let hero;

    beforeEach(() => {
        resetMocks();
        hero = new Hero('TestHero');
    });

    afterEach(() => {
        resetMocks();
    });

    it('should reset properly for new game', () => {
        hero.level = 5;
        hero.fame = 100;
        hero.wounds = 3;
        hero.hand = [new Card({ id: 'c1' })];

        hero.reset();

        expect(hero.level).toBe(1);
        expect(hero.fame).toBe(0);
        expect(hero.wounds.length).toBe(0);
        expect(hero.hand.length).toBe(5); // Initial hand size
        expect(hero.deck.length).toBeGreaterThan(0);
        expect(hero.discard.length).toBe(0);
    });
});
