import { GOLDYX_STARTER_DECK } from '../card/CardDefinitions';

/**
 * The tutorial's hero. The game has only Goldyx: the tutorial hand and
 * draw order are built from his starter deck.
 */
export interface HeroDefinition {
    id: string;
    name: string;
    title: string;
    stats: { armor: number; handLimit: number };
    starterDeck: any[];
    portrait: string;
    color: string;
}

export const GOLDYX: HeroDefinition = {
    id: 'goldyx',
    name: 'Goldyx',
    title: 'Draconum-Erzmagier',
    stats: { armor: 2, handLimit: 5 },
    starterDeck: GOLDYX_STARTER_DECK,
    portrait: 'assets/heroes/goldyx_portrait.webp',
    color: '#ff4d4d'
};
