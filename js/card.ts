/**
 * Card System for Mage Knight
 * Re-exports from modular components for backward compatibility
 */

export { GOLDYX_STARTER_DECK } from './card/CardDefinitions';

export {
    CARD_COLORS,
    CARD_TYPES
} from './constants';

// Re-export factory functions and Card class
export {
    Card,
    createDeck,
    shuffleDeck,
    createWoundCard
} from './card/CardFactory';

// Re-export types separately
export type { CardData, CardEffect } from './card/CardFactory';
