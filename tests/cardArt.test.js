import { describe, it, expect } from 'vitest';
import { CARD_ICONS, cardIconFor } from '../js/ui/components/cardArt.js';
import { createCard } from '../js/ui/components/Card.js';

describe('cardArt', () => {
    it('has a drawn svg symbol for every basic effect', () => {
        for (const key of ['movement', 'attack', 'ranged', 'siege', 'block', 'influence', 'healing', 'mana']) {
            expect(CARD_ICONS[key]).toMatch(/^<svg class="mk-card__icon"/);
        }
    });

    it('picks the symbol of the main basic effect', () => {
        expect(cardIconFor({ movement: 2 })).toBe(CARD_ICONS.movement);
        expect(cardIconFor({ block: 2 })).toBe(CARD_ICONS.block);
        expect(cardIconFor({ attack: 2, block: 1 })).toBe(CARD_ICONS.attack);
        expect(cardIconFor({})).toBe('');
        expect(cardIconFor(undefined)).toBe('');
    });

    it('draws the symbol on the card face instead of an emoji', () => {
        const el = createCard({ card: { name: 'March', type: 'action', color: 'green', basicEffect: { movement: 2 }, strongEffect: { movement: 4 } } });
        const art = el.querySelector('.mk-card__art');
        expect(art.classList.contains('mk-card__art--drawn')).toBe(true);
        expect(art.querySelector('svg')).not.toBeNull();
        expect(art.textContent).not.toContain('👣');
    });
});
