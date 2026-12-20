import { Scenario } from '../game/ScenarioManager';
import { TERRAIN_TYPES } from '../constants';

/**
 * Guided tutorial: two turns on a fixed map. Turn 1: March plus one card
 * sideways onto the hills (cost 3). Turn 2: Stamina onto the orc's plains,
 * block its attack 2 with Determination, beat armor 3 with Rage plus one
 * card sideways. Map, hand and orc are set up in setupTutorialGame
 * (js/tutorial/tutorialSetup.ts); the steps are in TutorialManager.
 */
export const TUTORIAL_HILLS = { q: 1, r: -1 };
export const TUTORIAL_ORC = { q: 2, r: -2 };

export const TUTORIAL_SCENARIO: Scenario = {
    id: 'tutorial',
    name: 'Tutorial: Dein erster Kampf',
    description: 'Lerne in zwei Zügen das Wichtigste: Karten spielen, laufen und kämpfen. Jeder Schritt wird dir gezeigt.',
    tutorial: true,
    image: 'mines_freedom',
    victoryConditions: {},
    mapConfig: {
        startTile: [],
        fixedHexes: [
            { q: 0, r: 0, terrain: TERRAIN_TYPES.PLAINS },
            { q: TUTORIAL_HILLS.q, r: TUTORIAL_HILLS.r, terrain: TERRAIN_TYPES.HILLS },
            { q: TUTORIAL_ORC.q, r: TUTORIAL_ORC.r, terrain: TERRAIN_TYPES.PLAINS },
            { q: 1, r: 0, terrain: TERRAIN_TYPES.FOREST },
            { q: 0, r: 1, terrain: TERRAIN_TYPES.PLAINS },
            { q: -1, r: 1, terrain: TERRAIN_TYPES.FOREST },
            { q: -1, r: 0, terrain: TERRAIN_TYPES.PLAINS },
            { q: 0, r: -1, terrain: TERRAIN_TYPES.FOREST }
        ]
    }
};
