/**
 * Card effects must reach the engine.
 *
 * The starter cards declare effects like `{ type: 'mana_token', value: 1 }`.
 * `Card.normalizeEffect()` lifts those declarations onto the direct
 * properties `Hero.playCard()` applies; every declared key must be known.
 */
import { describe, it, expect } from 'vitest';
import { Card } from '../../js/card/CardFactory';
import { CARD_DEFINITIONS, GOLDYX_STARTER_DECK, findCardDefinition } from '../../js/card/CardDefinitions';
import {
    collectEffectKeys,
    KNOWN_EFFECT_KEYS,
    EFFECT_TYPE_TO_KEY,
    EFFECT_FIELDS,
    PRIMARY_EFFECT_ORDER
} from '../../js/card/effectMeta';
import { HeroBuilder } from '../test-helpers.js';

/** Hero with exactly one card in hand and an empty discard pile. */
function heroWithCard(id) {
    const card = new Card(CARD_DEFINITIONS[id]);
    const hero = new HeroBuilder().withHand([card]).withDeck([]).build();
    hero.discard = [];
    return { hero, card };
}

describe('starter cards — declared effects change hero state', () => {
    it.each([
        ['march', 'movementPoints', 2],
        ['rage', 'attackPoints', 2],
        ['determination', 'blockPoints', 2],
        ['promise', 'influencePoints', 2],
        ['tranquility', 'healingPoints', 1]
    ])('%s gives %s %i', (id, field, value) => {
        const { hero } = heroWithCard(id);
        hero.playCard(0, false);
        expect(hero[field]).toBe(value);
    });

    it('grants a mana token of the card colour (Mana Draw)', () => {
        const { hero } = heroWithCard('mana_draw');
        hero.playCard(0, false);
        expect(hero.tempMana).toEqual(['white']);
    });

    it('grants a mana crystal of the card colour (Crystallize)', () => {
        const { hero, card } = heroWithCard('crystallize');
        hero.playCard(0, false);
        expect(card.color).toBe('blue');
        expect(hero.crystals.blue).toBe(1);
    });

    it('crystal gains respect the cap of 3 per colour', () => {
        const { hero } = heroWithCard('crystallize');
        hero.crystals.blue = 2;
        hero.addMana('blue');
        hero.playCard(0, true); // strong: 3 crystals, only one slot left
        expect(hero.crystals.blue).toBe(3);
    });

    it('costs reputation when the effect carries condition reputation_loss (Threaten)', () => {
        const { hero } = heroWithCard('threaten');
        hero.playCard(0, false);
        expect(hero.influencePoints).toBe(2);
        expect(hero.reputation).toBe(-1);
    });

    it('leaves reputation alone for a card without the condition', () => {
        const { hero } = heroWithCard('rage');
        hero.playCard(0, false);
        expect(hero.reputation).toBe(0);
    });
});

describe('card data guard', () => {
    it('every key declared on an effect is known to the engine', () => {
        const declared = collectEffectKeys(Object.values(CARD_DEFINITIONS));
        expect(declared.filter((key) => !KNOWN_EFFECT_KEYS.includes(key))).toEqual([]);
    });

    it('every declared effect type is mapped (wounds declare none)', () => {
        const types = Object.values(CARD_DEFINITIONS).flatMap((def) => [def.basicEffect?.type, def.advancedEffect?.type]);
        expect(types.filter((type) => type && type !== 'none' && !(type in EFFECT_TYPE_TO_KEY))).toEqual([]);
    });

    it('every mapped key has a display field, in Concentrate order', () => {
        const fieldKeys = EFFECT_FIELDS.map((field) => field.key);
        Object.values(EFFECT_TYPE_TO_KEY).forEach((key) => expect(fieldKeys).toContain(key));
        expect(PRIMARY_EFFECT_ORDER).toEqual(fieldKeys);
    });

    it('every card of the starter deck resolves by id (saves store ids)', () => {
        GOLDYX_STARTER_DECK.forEach((id) => expect(findCardDefinition(id)?.id).toBe(id));
        expect(findCardDefinition('nope')).toBeUndefined();
    });

    it('collectEffectKeys ignores nulls and non-effect keys', () => {
        expect(collectEffectKeys([null, undefined, 3, { name: 'x' }])).toEqual([]);
        expect(collectEffectKeys([{ basicEffect: { type: 'move', value: 2 }, strongEffect: null }])).toEqual(['type', 'value']);
    });
});
