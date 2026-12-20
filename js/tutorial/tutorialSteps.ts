/**
 * The guided tutorial's steps (scenario 'tutorial'). Each action step has a
 * doneWhen check on the game state, polled by TutorialManager: the step
 * moves on as soon as the player has done it (or got past it another way),
 * so a player who goes ahead never leaves the tutorial stuck. focus says
 * what to light up right now (a hand card by id, a DOM selector, map hexes)
 * and is asked again on every poll, so it can follow the player's progress.
 */
import { TUTORIAL_HILLS, TUTORIAL_ORC } from '../scenarios/Tutorial';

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
}

const at = (game: any, p: { q: number; r: number }) =>
    game?.hero?.position?.q === p.q && game?.hero?.position?.r === p.r;
const turn = (game: any) => game?.turnManager?.turnNumber ?? 0;
const mp = (game: any) => game?.hero?.movementPoints ?? 0;
const phase = (game: any) => String(game?.combat?.phase || '');
export const orcBeaten = (game: any) => !(game?.enemies || []).some((e: any) => e && e.type === 'orc');
// From the fight on, every earlier step counts as done.
const fighting = (game: any) => !!game?.combat || orcBeaten(game);
const inHand = (game: any, id: string) => (game?.hero?.hand || []).some((c: any) => c.id === id);

export function buildGuidedSteps(): GuidedStep[] {
    return [
        {
            id: 'welcome',
            titleKey: 'tutorial.welcome.title',
            textKey: 'tutorial.welcome.text',
            tutorialBoxPosition: 'top',
            focus: () => ({ hexes: [TUTORIAL_ORC] }),
        },
        {
            id: 'hand',
            titleKey: 'tutorial.hand.title',
            textKey: 'tutorial.hand.text',
            tutorialBoxPosition: 'top',
            focus: () => ({ selector: '#hand-cards' }),
        },
        {
            id: 'play_march',
            titleKey: 'tutorial.playMarch.title',
            textKey: 'tutorial.playMarch.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => mp(g) >= 2 || !at(g, { q: 0, r: 0 }) || turn(g) > 0 || fighting(g),
            focus: () => ({ card: 'march' }),
        },
        {
            id: 'sideways',
            titleKey: 'tutorial.sideways.title',
            textKey: 'tutorial.sideways.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => mp(g) >= 3 || !at(g, { q: 0, r: 0 }) || turn(g) > 0 || fighting(g),
            focus: (g) => ({ card: inHand(g, 'promise') ? 'promise' : undefined, hexes: [TUTORIAL_HILLS] }),
        },
        {
            id: 'move',
            titleKey: 'tutorial.move.title',
            textKey: 'tutorial.move.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => at(g, TUTORIAL_HILLS) || turn(g) > 0 || fighting(g),
            focus: () => ({ hexes: [TUTORIAL_HILLS] }),
        },
        {
            id: 'end_turn',
            titleKey: 'tutorial.endTurn.title',
            textKey: 'tutorial.endTurn.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => turn(g) > 0 || fighting(g),
            focus: (g) => ({ selector: g?.movementMode ? '[data-action-id="move-confirm"]' : '#action-bar-end-turn' }),
        },
        {
            id: 'play_stamina',
            titleKey: 'tutorial.playStamina.title',
            textKey: 'tutorial.playStamina.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => mp(g) >= 2 || fighting(g),
            focus: () => ({ card: 'stamina' }),
        },
        {
            id: 'enter_fight',
            titleKey: 'tutorial.enterFight.title',
            textKey: 'tutorial.enterFight.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => fighting(g),
            focus: () => ({ hexes: [TUTORIAL_ORC] }),
        },
        {
            id: 'block',
            titleKey: 'tutorial.block.title',
            textKey: 'tutorial.block.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => ['attack', 'complete', 'reward'].includes(phase(g)) || orcBeaten(g),
            focus: (g) => {
                if (phase(g) === 'ranged') return { selector: '[data-action-id="combat-ranged"]' };
                const blocked = g?.combatOrchestrator?.combatBlockTotal ?? 0;
                if (blocked < 2 && inHand(g, 'determination')) return { card: 'determination' };
                return { selector: '[data-action-id="combat-block-done"]' };
            },
        },
        {
            id: 'attack',
            titleKey: 'tutorial.attack.title',
            textKey: 'tutorial.attack.text',
            tutorialBoxPosition: 'top',
            doneWhen: (g) => orcBeaten(g) && !g?.combat,
            focus: (g) => {
                if (phase(g) !== 'attack') return { selector: '[data-action-id="combat-end"]' };
                const total = g?.combatOrchestrator?.combatAttackTotal ?? 0;
                if (total < 2 && inHand(g, 'rage')) return { card: 'rage' };
                if (total < 3) {
                    const spare = ['tranquility', 'swiftness', 'determination'].find((id) => inHand(g, id));
                    return spare ? { card: spare } : null;
                }
                return { selector: '[data-action-id="combat-attack"]' };
            },
        },
        {
            id: 'won',
            titleKey: 'tutorial.won.title',
            textKey: 'tutorial.won.text',
            tutorialBoxPosition: 'center',
        },
        {
            id: 'strong',
            titleKey: 'tutorial.strong.title',
            textKey: 'tutorial.strong.text',
            tutorialBoxPosition: 'center',
            focus: () => ({ selector: '#mana-source' }),
        },
        {
            id: 'explore',
            titleKey: 'tutorial.explore.title',
            textKey: 'tutorial.explore.text',
            tutorialBoxPosition: 'center',
        },
        {
            id: 'complete',
            titleKey: 'tutorial.complete.title',
            textKey: 'tutorial.complete.text',
            tutorialBoxPosition: 'center',
        },
    ];
}
