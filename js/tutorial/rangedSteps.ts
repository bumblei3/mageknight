/**
 * Chapter 3, "Fernkampf": one turn against an orc that hits far too hard.
 * Ranged attack comes before blocking: beat its armor there and it never
 * strikes. Same step format as chapter 1 (tutorialSteps.ts).
 */
import { RANGED_ORC } from '../scenarios/Tutorial';
import { GuidedStep, at, inHand, mp, orcBeaten, phase, playedOther, turn } from './tutorialSteps';

const START = { q: 0, r: 0 };
const FIRST_SHOT = 4;
const total = (g: any): number => g?.combatOrchestrator?.combatRangedTotal ?? 0;
const need = (g: any): number => g?.combat?.enemy?.armor ?? 6;
const hasBlue = (g: any): boolean => !!g?.hero?.hasMana?.('blue');
const fighting = (g: any): boolean => !!g?.combat || orcBeaten(g);
/** The ranged phase is over and the orc still stands: the chance is gone. */
const missed = (g: any): boolean => !orcBeaten(g) && phase(g) !== 'ranged';
/** Both cards are played and it is still too little: only undo helps. */
const tooWeak = (g: any): boolean => phase(g) === 'ranged' && !inHand(g, 'bowshot') && total(g) < need(g);
const progress = (g: any) => phase(g) !== 'ranged' ? null : { key: 'tutorial.progress.ranged', have: total(g), need: need(g) };

export function buildRangedSteps(): GuidedStep[] {
    return [
        {
            id: 'r_welcome',
            allow: { cards: [], sideways: [], readFirst: true },
            titleKey: 'tutorial.ranged.welcome.title',
            textKey: 'tutorial.ranged.welcome.text',
            focus: () => ({ hexes: [RANGED_ORC] }),
        },
        {
            id: 'r_card',
            allow: { cards: [], sideways: [], readFirst: true },
            showCards: true,
            titleKey: 'tutorial.ranged.card.title',
            textKey: 'tutorial.ranged.card.text',
            focus: () => ({ card: 'bowshot' }),
        },
        {
            id: 'r_move',
            allow: { cards: ['swiftness'], sideways: [] },
            titleKey: 'tutorial.ranged.move.title',
            textKey: 'tutorial.ranged.move.text',
            doneWhen: fighting,
            focus: (g) => mp(g) < 2 && inHand(g, 'swiftness') ? { card: 'swiftness' } : { hexes: [RANGED_ORC] },
            offTrack: (g, e) => !fighting(g) && ((!at(g, START) && !at(g, RANGED_ORC)) || playedOther(g, e, ['swiftness'])),
            stuck: (g) => !fighting(g) && turn(g) > 0,
        },
        {
            id: 'r_phase',
            allow: { cards: [], sideways: [], readFirst: true },
            titleKey: 'tutorial.ranged.phase.title',
            textKey: 'tutorial.ranged.phase.text',
            focus: () => ({ selector: '#combat-panel' }),
        },
        {
            id: 'r_strong',
            allow: { cards: ['bowshot'], sideways: [] },
            titleKey: 'tutorial.ranged.strong.title',
            textKey: 'tutorial.ranged.strong.text',
            doneWhen: (g) => orcBeaten(g) || total(g) >= FIRST_SHOT,
            focus: (g) => hasBlue(g)
                ? { card: 'bowshot' }
                : { selector: '#mana-source .mana-die.blue:not(.used)' },
            stuck: missed,
            progress,
        },
        {
            id: 'r_second',
            allow: { cards: ['bowshot'], sideways: [] },
            titleKey: 'tutorial.ranged.second.title',
            textKey: 'tutorial.ranged.second.text',
            doneWhen: (g) => orcBeaten(g) || total(g) >= need(g),
            focus: () => ({ card: 'bowshot' }),
            offTrack: tooWeak,
            stuck: missed,
            progress,
        },
        {
            id: 'r_shoot',
            allow: { cards: [], sideways: [] },
            titleKey: 'tutorial.ranged.shoot.title',
            textKey: 'tutorial.ranged.shoot.text',
            doneWhen: (g) => orcBeaten(g) && !g?.combat,
            focus: () => ({ selector: '#execute-attack-btn' }),
            offTrack: tooWeak,
            stuck: missed,
        },
        {
            id: 'r_complete',
            titleKey: 'tutorial.ranged.complete.title',
            textKey: 'tutorial.ranged.complete.text',
            nextChapter: 4,
            tutorialBoxPosition: 'center',
        },
    ];
}
