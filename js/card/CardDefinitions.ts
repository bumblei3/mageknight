import { CARD_TYPES, CARD_COLORS } from '../constants';

export const CARD_DEFINITIONS: Record<string, any> = {
    'rage': {
        id: 'rage',
        name: 'Rage',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.RED,
        cost: 0,
        basicEffect: { type: 'attack', value: 2 },
        advancedEffect: { type: 'attack', value: 4 },
        image: 'rage.png'
    },
    'determination': {
        id: 'determination',
        name: 'Determination',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.BLUE,
        cost: 0,
        basicEffect: { type: 'block', value: 2 },
        advancedEffect: { type: 'block', value: 5 },
        image: 'determination.png'
    },
    'swiftness': {
        id: 'swiftness',
        name: 'Swiftness',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.WHITE,
        cost: 0,
        basicEffect: { type: 'move', value: 2 },
        advancedEffect: { type: 'move', value: 4 },
        image: 'swiftness.png'
    },
    'march': {
        id: 'march',
        name: 'March',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.GREEN,
        cost: 0,
        basicEffect: { type: 'move', value: 2 },
        advancedEffect: { type: 'move', value: 4 },
        image: 'march.png'
    },
    'stamina': {
        id: 'stamina',
        name: 'Stamina',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.GREEN,
        cost: 0,
        basicEffect: { type: 'move', value: 2 },
        advancedEffect: { type: 'move', value: 4 },
        image: 'stamina.png'
    },
    'tranquility': {
        id: 'tranquility',
        name: 'Tranquility',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.GREEN,
        cost: 0,
        basicEffect: { type: 'heal', value: 1 },
        advancedEffect: { type: 'heal', value: 2 },
        image: 'tranquility.png'
    },
    'promise': {
        id: 'promise',
        name: 'Promise',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.WHITE,
        cost: 0,
        basicEffect: { type: 'influence', value: 2 },
        advancedEffect: { type: 'influence', value: 5 },
        image: 'promise.png'
    },
    // Chapter 3 only: not in the starter deck.
    'bowshot': {
        id: 'bowshot',
        name: 'Bowshot',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.BLUE,
        cost: 0,
        basicEffect: { type: 'ranged', value: 2 },
        advancedEffect: { type: 'ranged', value: 4 },
        image: 'bowshot.png'
    },
    'threaten': {
        id: 'threaten',
        name: 'Threaten',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.RED,
        cost: 0,
        basicEffect: { type: 'influence', value: 2, condition: 'reputation_loss' },
        advancedEffect: { type: 'influence', value: 5, condition: 'reputation_loss' },
        image: 'threaten.png'
    },
    'crystallize': {
        id: 'crystallize',
        name: 'Crystallize',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.BLUE,
        cost: 0,
        basicEffect: { type: 'crystal', value: 1 },
        advancedEffect: { type: 'crystal', value: 3 },
        image: 'crystallize.png'
    },
    'mana_draw': {
        id: 'mana_draw',
        name: 'Mana Draw',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.WHITE,
        cost: 0,
        basicEffect: { type: 'mana_token', value: 1 },
        advancedEffect: { type: 'mana_token', value: 2 },
        image: 'mana_draw.png'
    },
    'concentrate': {
        id: 'concentrate',
        name: 'Concentrate',
        type: CARD_TYPES.ACTION,
        color: CARD_COLORS.WHITE,
        cost: 0,
        basicEffect: { type: 'enhance_next', value: 2 },
        advancedEffect: { type: 'enhance_next', value: 5 },
        image: 'concentrate.png'
    },
    'wound': {
        id: 'wound',
        name: 'Wound',
        type: CARD_TYPES.WOUND,
        color: CARD_COLORS.GREY,
        cost: 0,
        basicEffect: { type: 'none' },
        advancedEffect: { type: 'none' },
        image: 'wound.png'
    }
};

export const GOLDYX_STARTER_DECK = [
    'rage', 'determination', 'swiftness', 'march', 'stamina',
    'tranquility', 'promise', 'threaten', 'crystallize', 'mana_draw',
    'concentrate', 'march', 'swiftness', 'determination', 'rage'
];

/** Resolve a card id to its definition (saves store card ids). */
export function findCardDefinition(id: string): any | undefined {
    return CARD_DEFINITIONS[id];
}
