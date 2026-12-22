/**
 * The guided tutorial's steps (scenario 'tutorial'). Each action step has a
 * doneWhen check on the game state, polled by TutorialManager: the step
 * moves on as soon as the player has done it (or got past it another way),
 * so a player who goes ahead never leaves the tutorial stuck. focus says
 * what to light up right now (a hand card by id, a DOM selector, map hexes)
 * and is asked again on every poll, so it can follow the player's progress.
 */
import type { CardAllow } from './cardLock';
import { TUTORIAL_HILLS, TUTORIAL_ORC, TUTORIAL_UNKNOWN, EXPLORE_COST } from '../scenarios/Tutorial';

export interface TutorialFocus {
    card?: string;              // hand card id
    selector?: string;          // DOM element
    hexes?: { q: number; r: number }[];
}

export interface GuidedStep {
    id: string;
    titleKey: string;
    textKey: string;
    tutorialBoxPosition?: 'top' | 'bottom' | 'center';
    doneWhen?: (game: any) => boolean;
    focus?: (game: any) => TutorialFocus | null;
    /**
     * The player did something else than the step asks and is stuck (a
     * different card played, Promise played for influence, a wrong hex):
     * the box offers to undo. entry is the hand when the step began.
     */
    offTrack?: (game: any, entry: StepEntry) => boolean;
    /** Live count shown under the text, e.g. block 1 of 2. */
    progress?: (game: any) => StepProgress | null;
    /**
     * The step can no longer be done, not even with undo (e.g. the fight
     * ended and the orc still stands): the box offers to start over.
     */
    stuck?: (game: any) => boolean;
    /** Cards the step lets the player use; none given = every card is free. */
    allow?: CardAllow;
    /**
     * The step is about looking at the hand (the colour legend): cards stay
     * locked for clicks but are shown in full colour, not greyed out.
     */
    showCards?: boolean;
    /** Last step: offer to go on with this chapter. */
    nextChapter?: number;
}

export interface StepProgress {
    key: string;
    have: number;
    need: number;
}

export interface StepEntry {
    hand: string[];
}

/** The unknown tile is revealed. */
const explored = (game: any) => TUTORIAL_UNKNOWN.every(({ q, r }) => game?.hexGrid?.getHex?.(q, r)?.revealed !== false);

/** A card other than the allowed ones left the hand since the step began. */
export const playedOther = (game: any, entry: StepEntry, allowed: string[]) => {
    const now = (game?.hero?.hand || []).map((c: any) => c.id);
    const left = [...entry.hand];
    for (const id of now) {
        const i = left.indexOf(id);
        if (i >= 0) left.splice(i, 1);
    }
    return left.some((id) => !allowed.includes(id));
};

export const at = (game: any, p: { q: number; r: number }) =>
    game?.hero?.position?.q === p.q && game?.hero?.position?.r === p.r;
export const turn = (game: any) => game?.turnManager?.turnNumber ?? 0;
export const mp = (game: any) => game?.hero?.movementPoints ?? 0;
export const phase = (game: any) => String(game?.combat?.phase || '');
export const orcBeaten = (game: any) => !(game?.enemies || []).some((e: any) => e && e.type === 'orc');
// From the fight on, every earlier step counts as done.
const fighting = (game: any) => !!game?.combat || orcBeaten(game);
export const inHand = (game: any, id: string) => (game?.hero?.hand || []).some((c: any) => c.id === id);
/** Red mana taken from the source (for Rage played strong). */
const hasRed = (game: any) => !!game?.hero?.hasMana?.('red');
const redDieLeft = (game: any) => !!game?.manaSource?.hasColor?.('red');
/** Movement still possible this turn: points left, plus what the hand can give (move cards their value, others +1 sideways). */
const movementLeft = (game: any) => mp(game) + (game?.hero?.hand || []).reduce((sum: number, c: any) => {
    if (c?.isWound?.() || c?.type === 'wound') return sum;
    const move = Number(c?.basicEffect?.movement) || 0;
    return sum + Math.max(move, 1);
}, 0);
/** Mana of this colour is held or still in the source (for a strong play). */
const manaFor = (game: any, color: string) =>
    !!color && (!!game?.hero?.hasMana?.(color) || !!game?.manaSource?.hasColor?.(color));
/**
 * Attack the hand can still add: attack cards their value (strong when its
 * mana is at hand, e.g. Rage with the red die: 4), others +1 sideways.
 */
export const attackLeft = (game: any) => (game?.hero?.hand || []).reduce((sum: number, c: any) => {
    if (c?.isWound?.() || c?.type === 'wound') return sum;
    const basic = Number(c?.basicEffect?.attack || c?.basicEffect?.ranged) || 0;
    const strong = basic && manaFor(game, c?.color) ? Number(c?.strongEffect?.attack || c?.strongEffect?.ranged) || 0 : 0;
    return sum + Math.max(basic, strong, 1);
}, 0);
/** The orc can no longer be beaten in this fight, whatever is played. */
export const cannotBeatOrc = (game: any) => {
    if (!game?.combat || phase(game) !== 'attack') return false;
    const have = game?.combatOrchestrator?.combatAttackTotal ?? 0;
    const need = game?.combat?.enemy?.armor ?? 3;
    return have + attackLeft(game) < need;
};
/** The orc can no longer be reached from the hills this turn. */
const cannotReachOrc = (game: any) => !fighting(game) && at(game, TUTORIAL_HILLS) && movementLeft(game) < 2;

export function buildGuidedSteps(): GuidedStep[] {
    return [
        {
            id: 'welcome',
            allow: { cards: [], sideways: [], readFirst: true },
            titleKey: 'tutorial.welcome.title',
            textKey: 'tutorial.welcome.text',
            tutorialBoxPosition: 'top',
            focus: () => ({ hexes: [TUTORIAL_ORC] }),
        },
        {
            id: 'hand',
            allow: { cards: [], sideways: [], readFirst: true },
            showCards: true,
            titleKey: 'tutorial.hand.title',
            textKey: 'tutorial.hand.text',
            tutorialBoxPosition: 'top',
            focus: () => ({ selector: '#hand-cards' }),
        },
        {
            id: 'play_march',
            allow: { cards: ['march'], sideways: [] },
            titleKey: 'tutorial.playMarch.title',
            textKey: 'tutorial.playMarch.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => mp(g) >= 2 || !at(g, { q: 0, r: 0 }) || turn(g) > 0 || fighting(g),
            focus: () => ({ card: 'march' }),
            // Promise early is fine sideways (+1), not for its influence (0).
            offTrack: (g, e) => playedOther(g, e, ['march', 'promise']) || (!inHand(g, 'promise') && mp(g) < 1),
        },
        {
            id: 'sideways',
            allow: { cards: [], sideways: ['promise'] },
            titleKey: 'tutorial.sideways.title',
            textKey: 'tutorial.sideways.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => mp(g) >= 3 || !at(g, { q: 0, r: 0 }) || turn(g) > 0 || fighting(g),
            focus: (g) => ({ card: inHand(g, 'promise') ? 'promise' : undefined, hexes: [TUTORIAL_HILLS] }),
            // Promise played for its influence (not sideways) leaves 2 points.
            offTrack: (g, e) => playedOther(g, e, ['promise']) || (!inHand(g, 'promise') && mp(g) < 3),
        },
        {
            id: 'move',
            allow: { cards: [], sideways: [] },
            titleKey: 'tutorial.move.title',
            textKey: 'tutorial.move.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => at(g, TUTORIAL_HILLS) || turn(g) > 0 || fighting(g),
            focus: () => ({ hexes: [TUTORIAL_HILLS] }),
            offTrack: (g) => !at(g, { q: 0, r: 0 }) && !at(g, TUTORIAL_HILLS),
        },
        {
            id: 'end_turn',
            allow: { cards: [], sideways: [] },
            titleKey: 'tutorial.endTurn.title',
            textKey: 'tutorial.endTurn.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => turn(g) > 0 || fighting(g),
            focus: (g) => ({ selector: g?.movementMode ? '[data-action-id="move-confirm"]' : '#action-bar-end-turn' }),
            // Determination, Rage and Tranquility are for the fight next turn:
            // spending them now (e.g. sideways) leaves too little for it.
            offTrack: (g, e) => !fighting(g) && playedOther(g, e, []),
        },
        {
            id: 'play_stamina',
            allow: { cards: ['stamina', 'swiftness'], sideways: [] },
            stuck: cannotReachOrc,
            titleKey: 'tutorial.playStamina.title',
            textKey: 'tutorial.playStamina.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => mp(g) >= 2 || fighting(g),
            focus: () => ({ card: 'stamina' }),
            offTrack: (g, e) => playedOther(g, e, ['stamina', 'swiftness']),
        },
        {
            id: 'enter_fight',
            allow: { cards: [], sideways: [] },
            stuck: cannotReachOrc,
            titleKey: 'tutorial.enterFight.title',
            textKey: 'tutorial.enterFight.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => fighting(g),
            focus: () => ({ hexes: [TUTORIAL_ORC] }),
            // On the orc hex the fight is only waiting for the move
            // animation (combat starts a moment later): that is the goal,
            // not a different move.
            offTrack: (g) => !fighting(g) && !at(g, TUTORIAL_HILLS) && !at(g, TUTORIAL_ORC),
        },
        {
            id: 'block',
            allow: { cards: ['determination'], sideways: [] },
            stuck: (g) => !g?.combat && !orcBeaten(g),
            titleKey: 'tutorial.block.title',
            textKey: 'tutorial.block.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => ['attack', 'complete', 'reward'].includes(phase(g)) || orcBeaten(g),
            focus: (g) => {
                if (phase(g) === 'ranged') return { selector: '#execute-attack-btn' };
                const blocked = g?.combatOrchestrator?.combatBlockTotal ?? 0;
                if (blocked < 2 && inHand(g, 'determination')) return { card: 'determination' };
                return { selector: '#execute-attack-btn' };
            },
            // Rage spent on blocking leaves too little for the attack.
            offTrack: (g, e) => phase(g) === 'block' && playedOther(g, e, ['determination']),
            progress: (g) => phase(g) !== 'block' ? null : {
                key: 'tutorial.progress.block',
                have: g?.combatOrchestrator?.combatBlockTotal ?? 0,
                need: g?.combat?.enemy?.attack ?? 2,
            },
        },
        {
            id: 'attack',
            allow: { cards: ['rage'], sideways: ['tranquility', 'swiftness', 'determination', 'stamina', 'march', 'promise'] },
            stuck: (g) => (!g?.combat && !orcBeaten(g)) || cannotBeatOrc(g),
            titleKey: 'tutorial.attack.title',
            textKey: 'tutorial.attack.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => orcBeaten(g) && !g?.combat,
            focus: (g) => {
                if (phase(g) !== 'attack') return { selector: '#execute-attack-btn' };
                const total = g?.combatOrchestrator?.combatAttackTotal ?? 0;
                // First the red die, then Rage played strong (4 attack).
                if (total < 2 && inHand(g, 'rage') && !hasRed(g) && redDieLeft(g)) return { selector: '#mana-source .mana-die.red:not(.used)' };
                if (total < 2 && inHand(g, 'rage')) return { card: 'rage' };
                if (total < 3) {
                    const spare = ['tranquility', 'swiftness', 'determination'].find((id) => inHand(g, id));
                    return spare ? { card: spare } : null;
                }
                return { selector: '#execute-attack-btn' };
            },
            progress: (g) => phase(g) !== 'attack' ? null : {
                key: 'tutorial.progress.attack',
                have: g?.combatOrchestrator?.combatAttackTotal ?? 0,
                need: g?.combat?.enemy?.armor ?? 3,
            },
        },
        {
            id: 'won',
            allow: { cards: [], sideways: [] },
            titleKey: 'tutorial.won.title',
            textKey: 'tutorial.won.text',
            tutorialBoxPosition: 'center',
        },
        {
            id: 'explore',
            allow: { cards: ['swiftness', 'stamina', 'march'], sideways: ['*'] },
            titleKey: 'tutorial.explore.title',
            textKey: 'tutorial.explore.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => explored(g),
            focus: (g) => ({
                card: mp(g) < EXPLORE_COST && inHand(g, 'swiftness') ? 'swiftness' : undefined,
                hexes: TUTORIAL_UNKNOWN.map(({ q, r }) => ({ q, r })),
            }),
            // Swiftness spent elsewhere (walked off): no way to pay for it.
            offTrack: (g) => !explored(g) && mp(g) < EXPLORE_COST && !inHand(g, 'swiftness'),
        },
        {
            id: 'strong',
            titleKey: 'tutorial.strong.title',
            textKey: 'tutorial.strong.text',
            tutorialBoxPosition: 'center',
            focus: () => ({ selector: '#mana-source' }),
        },
        {
            id: 'complete',
            titleKey: 'tutorial.complete.title',
            textKey: 'tutorial.complete.text',
            nextChapter: 2,
            tutorialBoxPosition: 'center',
        },
    ];
}
