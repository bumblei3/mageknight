/**
 * Chapter 2, "Wunden und Heilen": one turn against an orc too strong to
 * block. Take the damage, see the wounds clog the hand, win anyway, then
 * heal with Tranquility played strong. Same step format as chapter 1
 * (tutorialSteps.ts).
 */
import { WOUNDS_ORC } from '../scenarios/Tutorial';
import { GuidedStep, at, cannotBeatOrc, inHand, mp, orcBeaten, phase, playedOther, turn } from './tutorialSteps';

const START = { q: 0, r: 0 };
const wounds = (g: any): number => g?.hero?.wounds?.length ?? 0;
const healing = (g: any): number => g?.hero?.healingPoints ?? 0;
const hasGreen = (g: any): boolean => !!g?.hero?.hasMana?.('green');
const woundInHand = (g: any): string | undefined =>
    (g?.hero?.hand || []).find((c: any) => c?.isWound?.())?.id;
const fighting = (g: any): boolean => !!g?.combat || orcBeaten(g);
/** The damage is taken: the fight is in its attack phase, or over. */
const hurt = (g: any): boolean => orcBeaten(g) || ['attack', 'complete'].includes(phase(g));
const fightLost = (g: any): boolean => !g?.combat && !orcBeaten(g);
/** The turn ended before the healing was done: the points and the mana are gone. */
const healingGone = (g: any): boolean => turn(g) > 0 && wounds(g) > 0;

export function buildWoundSteps(): GuidedStep[] {
    return [
        {
            id: 'w_welcome',
            allow: { cards: [], sideways: [], readFirst: true },
            titleKey: 'tutorial.wounds.welcome.title',
            textKey: 'tutorial.wounds.welcome.text',
            focus: () => ({ hexes: [WOUNDS_ORC] }),
        },
        {
            id: 'w_move',
            allow: { cards: ['swiftness'], sideways: [] },
            titleKey: 'tutorial.wounds.move.title',
            textKey: 'tutorial.wounds.move.text',
            doneWhen: fighting,
            focus: (g) => mp(g) < 2 && inHand(g, 'swiftness') ? { card: 'swiftness' } : { hexes: [WOUNDS_ORC] },
            offTrack: (g, e) => !fighting(g) && ((!at(g, START) && !at(g, WOUNDS_ORC)) || playedOther(g, e, ['swiftness'])),
            stuck: (g) => !fighting(g) && turn(g) > 0,
        },
        {
            id: 'w_no_block',
            allow: { cards: [], sideways: [] },
            titleKey: 'tutorial.wounds.noBlock.title',
            textKey: 'tutorial.wounds.noBlock.text',
            doneWhen: (g) => phase(g) === 'damage' || hurt(g),
            focus: () => ({ selector: '#execute-attack-btn' }),
            stuck: fightLost,
        },
        {
            id: 'w_damage',
            allow: { cards: [], sideways: [] },
            titleKey: 'tutorial.wounds.damage.title',
            textKey: 'tutorial.wounds.damage.text',
            doneWhen: hurt,
            focus: () => ({ selector: '#execute-attack-btn' }),
            stuck: fightLost,
        },
        {
            id: 'w_wounds',
            allow: { cards: [], sideways: [], readFirst: true },
            showCards: true,
            titleKey: 'tutorial.wounds.hand.title',
            textKey: 'tutorial.wounds.hand.text',
            focus: (g) => ({ card: woundInHand(g) }),
        },
        {
            id: 'w_attack',
            allow: { cards: ['rage'], sideways: [] },
            titleKey: 'tutorial.wounds.attack.title',
            textKey: 'tutorial.wounds.attack.text',
            doneWhen: (g) => orcBeaten(g) && !g?.combat,
            focus: (g) => inHand(g, 'rage') ? { card: 'rage' } : { selector: '#execute-attack-btn' },
            stuck: (g) => fightLost(g) || cannotBeatOrc(g),
            progress: (g) => phase(g) !== 'attack' ? null : {
                key: 'tutorial.progress.attack',
                have: g?.combatOrchestrator?.combatAttackTotal ?? 0,
                need: g?.combat?.enemy?.armor ?? 4,
            },
        },
        {
            id: 'w_tranquility',
            allow: { cards: ['tranquility'], sideways: [] },
            titleKey: 'tutorial.wounds.tranquility.title',
            textKey: 'tutorial.wounds.tranquility.text',
            doneWhen: (g) => healing(g) >= 2 || wounds(g) === 0,
            focus: (g) => hasGreen(g)
                ? { card: 'tranquility' }
                : { selector: '#mana-source .mana-die.green:not(.used)' },
            // Played basic it heals only one of the two wounds.
            offTrack: (g) => !inHand(g, 'tranquility') && healing(g) < 2 && wounds(g) > 0,
            stuck: healingGone,
        },
        {
            id: 'w_heal',
            allow: { cards: [], sideways: [] },
            titleKey: 'tutorial.wounds.heal.title',
            textKey: 'tutorial.wounds.heal.text',
            doneWhen: (g) => wounds(g) === 0,
            focus: () => ({ selector: '[data-action-id="heal"]' }),
            stuck: healingGone,
            progress: (g) => ({ key: 'tutorial.progress.heal', have: Math.max(0, 2 - wounds(g)), need: 2 }),
        },
        {
            id: 'w_complete',
            titleKey: 'tutorial.wounds.complete.title',
            textKey: 'tutorial.wounds.complete.text',
            nextChapter: 3,
            tutorialBoxPosition: 'center',
        },
    ];
}
