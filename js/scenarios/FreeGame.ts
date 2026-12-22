import { TERRAIN_TYPES } from '../constants';
import type { MapHex } from './Tutorial';

/**
 * The free game: all that the chapters taught, without a guide. Three orcs,
 * each harder than the one before and farther away; the hero starts on the
 * left edge. The numbers were tried out with a simple computer player
 * (tests/freeGame.test.js).
 */
const { PLAINS, FOREST, HILLS } = TERRAIN_TYPES;

export const FREE_START = { q: -2, r: 1 };

export const FREE_ENEMIES = [
    { q: 0, r: 0, attack: 2, armor: 3, fame: 2 },
    { q: 0, r: 2, nameKey: 'enemies.orcChief', attack: 4, armor: 4, fame: 4 },
    { q: 2, r: -1, nameKey: 'enemies.orcBerserker', attack: 6, armor: 6, fame: 5 },
];

export const FREE_MAP: MapHex[] = [
    { q: -2, r: 0, terrain: FOREST },
    { q: -2, r: 1, terrain: PLAINS },
    { q: -2, r: 2, terrain: HILLS },
    { q: -1, r: -1, terrain: HILLS },
    { q: -1, r: 0, terrain: PLAINS },
    { q: -1, r: 1, terrain: FOREST },
    { q: -1, r: 2, terrain: PLAINS },
    { q: 0, r: -2, terrain: PLAINS },
    { q: 0, r: -1, terrain: PLAINS },
    { q: 0, r: 0, terrain: PLAINS },
    { q: 0, r: 1, terrain: HILLS },
    { q: 0, r: 2, terrain: PLAINS },
    { q: 1, r: -2, terrain: FOREST },
    { q: 1, r: -1, terrain: HILLS },
    { q: 1, r: 0, terrain: PLAINS },
    { q: 1, r: 1, terrain: PLAINS },
    { q: 2, r: -2, terrain: PLAINS },
    { q: 2, r: -1, terrain: PLAINS },
    { q: 2, r: 0, terrain: FOREST }
];

/** Only cards the chapters showed; Promise is good for playing sideways. */
export const FREE_DECK = [
    'march', 'march', 'stamina', 'swiftness', 'swiftness',
    'determination', 'determination', 'rage', 'rage', 'rage',
    'bowshot', 'bowshot', 'tranquility', 'tranquility', 'promise'
];
