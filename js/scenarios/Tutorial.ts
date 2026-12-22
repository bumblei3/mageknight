import { TERRAIN_TYPES } from '../constants';
import type { TerrainType } from '../terrain';

/**
 * The tutorial map: eight fixed hexes, all in sight. Turn 1: March plus one
 * card sideways onto the hills (cost 3). Turn 2: Stamina onto the orc's
 * plains, block its attack 2 with Determination, beat armor 3 with Rage plus
 * one card sideways, then explore the unknown tile beside it (2 movement,
 * from Swiftness). Hand and orc are set up in setupTutorialGame
 * (js/tutorial/tutorialSetup.ts); the steps are in js/tutorial/tutorialSteps.ts.
 */
export const TUTORIAL_HILLS = { q: 1, r: -1 };
export const TUTORIAL_ORC = { q: 2, r: -2 };

export interface MapHex { q: number; r: number; terrain: TerrainType }

export const TUTORIAL_MAP: MapHex[] = [
    { q: 0, r: 0, terrain: TERRAIN_TYPES.PLAINS },
    { q: TUTORIAL_HILLS.q, r: TUTORIAL_HILLS.r, terrain: TERRAIN_TYPES.HILLS },
    { q: TUTORIAL_ORC.q, r: TUTORIAL_ORC.r, terrain: TERRAIN_TYPES.PLAINS },
    { q: 1, r: 0, terrain: TERRAIN_TYPES.FOREST },
    { q: 0, r: 1, terrain: TERRAIN_TYPES.PLAINS },
    { q: -1, r: 1, terrain: TERRAIN_TYPES.FOREST },
    { q: -1, r: 0, terrain: TERRAIN_TYPES.PLAINS },
    { q: 0, r: -1, terrain: TERRAIN_TYPES.FOREST }
];

/**
 * The unknown tile beside the orc: drawn as "?" until the hero explores it
 * from the orc's hex (EXPLORE_COST movement), then all of it is revealed.
 */
export const TUTORIAL_UNKNOWN: MapHex[] = [
    { q: 3, r: -3, terrain: TERRAIN_TYPES.FOREST },
    { q: 3, r: -2, terrain: TERRAIN_TYPES.PLAINS },
    { q: 2, r: -3, terrain: TERRAIN_TYPES.HILLS }
];

export const EXPLORE_COST = 2;

/**
 * Chapter 2 (wounds and healing): the stronger orc stands right beside the
 * hero, so the one turn is about the fight and what comes after it.
 */
export const WOUNDS_ORC = { q: 1, r: -1 };

export const WOUNDS_MAP: MapHex[] = [
    { q: 0, r: 0, terrain: TERRAIN_TYPES.PLAINS },
    { q: WOUNDS_ORC.q, r: WOUNDS_ORC.r, terrain: TERRAIN_TYPES.PLAINS },
    { q: 1, r: 0, terrain: TERRAIN_TYPES.HILLS },
    { q: 0, r: 1, terrain: TERRAIN_TYPES.PLAINS },
    { q: -1, r: 1, terrain: TERRAIN_TYPES.FOREST },
    { q: -1, r: 0, terrain: TERRAIN_TYPES.PLAINS },
    { q: 0, r: -1, terrain: TERRAIN_TYPES.FOREST }
];

/** Chapter 3 (ranged attack): again one fight right beside the hero. */
export const RANGED_ORC = { q: 1, r: 0 };

export const RANGED_MAP: MapHex[] = [
    { q: 0, r: 0, terrain: TERRAIN_TYPES.PLAINS },
    { q: RANGED_ORC.q, r: RANGED_ORC.r, terrain: TERRAIN_TYPES.PLAINS },
    { q: 1, r: -1, terrain: TERRAIN_TYPES.FOREST },
    { q: 0, r: 1, terrain: TERRAIN_TYPES.HILLS },
    { q: -1, r: 1, terrain: TERRAIN_TYPES.PLAINS },
    { q: -1, r: 0, terrain: TERRAIN_TYPES.FOREST },
    { q: 0, r: -1, terrain: TERRAIN_TYPES.HILLS }
];
