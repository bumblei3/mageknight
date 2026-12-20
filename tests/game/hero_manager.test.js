import { describe, it, expect } from 'vitest';
import { GOLDYX } from '../../js/game/HeroManager.js';
import { Hero } from '../../js/hero.js';

describe('GOLDYX (the tutorial hero)', () => {
    it('has the fields a Hero needs', () => {
        expect(GOLDYX.id).toBe('goldyx');
        expect(GOLDYX.name).toBe('Goldyx');
        expect(GOLDYX.stats).toEqual({ armor: 2, handLimit: 5 });
        expect(GOLDYX.starterDeck.length).toBeGreaterThan(0);
        expect(GOLDYX.portrait).toMatch(/goldyx/);
    });

    it('builds a hero with armor 2, hand limit 5 and the 15-card starter deck', () => {
        const hero = new Hero(GOLDYX);
        expect(hero.armor).toBe(2);
        expect(hero.handLimit).toBe(5);
        expect(hero.deck.length + hero.hand.length).toBe(15);
    });
});
