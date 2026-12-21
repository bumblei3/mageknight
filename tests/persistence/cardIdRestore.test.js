/**
 * Card ids must survive a save/load round trip: saves store ids
 * (`deck: ['rage', …]`) and loadState() turns them back into real cards.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { HeroBuilder } from '../test-helpers.js';
import { createDeck } from '../../js/card/CardFactory.js';

describe('hero.loadState restores real cards from ids', () => {
    afterEach(() => vi.restoreAllMocks());

    it('keeps a save/load round trip intact', () => {
        const hero = new HeroBuilder().withHand(createDeck(['mana_draw', 'rage'])).withDeck(createDeck(['crystallize'])).build();
        hero.discard = [];
        const reloaded = new HeroBuilder().withHand([]).withDeck([]).build();

        reloaded.loadState(hero.getState());

        expect(reloaded.hand.map((card) => card.id)).toEqual(['mana_draw', 'rage']);
        expect(reloaded.hand[0].getEffect(false).mana).toBe(1);
        expect(reloaded.deck[0].name).toBe('Crystallize');
    });

    it('still warns and substitutes a placeholder for unknown ids', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const hero = new HeroBuilder().withHand([]).withDeck([]).build();

        hero.loadState({ deck: ['bogus_card'], hand: [], discard: [], wounds: [] });

        expect(hero.deck[0].name).toBe('Unknown Card');
        expect(warn).toHaveBeenCalledWith('Card definition not found for ID: bogus_card');
    });
});
