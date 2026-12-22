/**
 * The tutorial's chapters: what is on the map, what the hero holds, which
 * dice the source shows, and the guided steps. Each starts a fresh game.
 */
import { FREE_DECK, FREE_ENEMIES, FREE_MAP, FREE_START } from '../scenarios/FreeGame';
import { MapHex, RANGED_MAP, RANGED_ORC, TUTORIAL_MAP, TUTORIAL_ORC, TUTORIAL_UNKNOWN, WOUNDS_MAP, WOUNDS_ORC } from '../scenarios/Tutorial';
import { buildGuidedSteps, GuidedStep } from './tutorialSteps';
import { buildRangedSteps } from './rangedSteps';
import { buildWoundSteps } from './woundSteps';

// Turn 1 hand: March (+2 move) and Promise to play sideways (+1) reach the
// hills (cost 3); Determination, Rage and Tranquility stay for turn 2.
export const TUTORIAL_HAND = ['march', 'promise', 'determination', 'rage', 'tranquility'];
// Drawn at the end of turn 1, in this order (the hand refills to 5).
export const TUTORIAL_NEXT_DRAWS = ['stamina', 'swiftness'];
// The source in every tutorial turn: red for Rage played strong in the
// fight (4 attack); no green, so March is not played strong by chance.
export const TUTORIAL_DICE = ['red', 'blue', 'white'];

export interface Chapter {
    map: MapHex[];
    unknown: MapHex[];
    /** The orcs: position, and other values than the standard orc's. */
    orcs: { q: number; r: number; nameKey?: string; attack?: number; armor?: number; fame?: number }[];
    /** Where the hero stands; the middle if not given. */
    start?: { q: number; r: number };
    /** Another deck than the starter deck. */
    deck?: string[];
    /** Fixed hand; empty = drawn from the shuffled deck. */
    hand: string[];
    /** Drawn next, in this order. */
    draws: string[];
    /** Fixed dice; empty = rolled. */
    dice: string[];
    steps: () => GuidedStep[];
    objectiveKey: string;
}

/** The free game sits beside the chapters, but has no guided steps. */
export const FREE_GAME = 4;

export const CHAPTERS: Record<number, Chapter> = {
    1: {
        map: TUTORIAL_MAP,
        unknown: TUTORIAL_UNKNOWN,
        orcs: [{ ...TUTORIAL_ORC }],
        hand: TUTORIAL_HAND,
        draws: TUTORIAL_NEXT_DRAWS,
        dice: TUTORIAL_DICE,
        steps: buildGuidedSteps,
        objectiveKey: 'tutorial.objective',
    },
    2: {
        map: WOUNDS_MAP,
        unknown: [],
        // Attack 4 against the hero's armor 2: two wounds.
        orcs: [{ ...WOUNDS_ORC, nameKey: 'enemies.orcChief', attack: 4, armor: 4, fame: 4 }],
        // Two Rages beat armor 4 exactly; Determination alone cannot block 4.
        hand: ['swiftness', 'determination', 'rage', 'rage', 'tranquility'],
        draws: [],
        // Only green: whatever die is taken, it is the one Tranquility needs.
        dice: ['green', 'green', 'green'],
        steps: buildWoundSteps,
        objectiveKey: 'tutorial.wounds.objective',
    },
    3: {
        map: RANGED_MAP,
        unknown: [],
        // Attack 6 against the hero's armor 2: three wounds if it strikes.
        orcs: [{ ...RANGED_ORC, nameKey: 'enemies.orcBerserker', attack: 6, armor: 6, fame: 5 }],
        // One Bowshot strong (4) and one basic (2) beat armor 6 exactly.
        hand: ['swiftness', 'bowshot', 'bowshot', 'rage', 'determination'],
        draws: [],
        dice: ['blue', 'blue', 'blue'],
        steps: buildRangedSteps,
        objectiveKey: 'tutorial.ranged.objective',
    },
    [FREE_GAME]: {
        map: FREE_MAP,
        unknown: [],
        orcs: FREE_ENEMIES,
        start: FREE_START,
        deck: FREE_DECK,
        hand: [],
        draws: [],
        dice: [],
        steps: () => [],
        objectiveKey: 'free.objective',
    },
};

/** The chapter's number if it exists, else 1. */
export const chapterNumber = (n: unknown): number => (typeof n === 'number' && CHAPTERS[n] ? n : 1);
