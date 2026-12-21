/**
 * Sets up the guided tutorial game (scenario 'tutorial', js/scenarios/Tutorial.ts)
 * after the normal new-game setup: one orc instead of random enemies, and a
 * fixed hand and draw order so every step can name the card to play.
 */
import { createEnemy } from '../enemy';
import { TUTORIAL_ORC } from '../scenarios/Tutorial';

// Turn 1 hand: March (+2 move) and Promise to play sideways (+1) reach the
// hills (cost 3); Determination, Rage and Tranquility stay for turn 2.
export const TUTORIAL_HAND = ['march', 'promise', 'determination', 'rage', 'tranquility'];
// Drawn at the end of turn 1, in this order (the hand refills to 5).
export const TUTORIAL_NEXT_DRAWS = ['stamina', 'swiftness'];
// The source in every tutorial turn: red for Rage played strong in the
// fight (4 attack); no green, so March is not played strong by chance.
export const TUTORIAL_DICE = ['red', 'blue', 'white'];

export function setupTutorialGame(game: any): void {
    const orc = createEnemy('orc', { ...TUTORIAL_ORC });
    game.enemies = orc ? [orc] : [];
    game.manaSource?.fixDice?.(TUTORIAL_DICE);
    if (game.entityManager) game.entityManager.enemies = game.enemies;

    const hero = game.hero;
    if (!hero) return;
    const pool = [...hero.hand, ...hero.deck, ...(hero.discard || [])];
    const take = (id: string) => {
        const i = pool.findIndex((c: any) => c.id === id);
        return i >= 0 ? pool.splice(i, 1)[0] : null;
    };
    const hand = TUTORIAL_HAND.map(take).filter(Boolean);
    const next = TUTORIAL_NEXT_DRAWS.map(take).filter(Boolean);
    hero.hand = hand;
    hero.discard = [];
    // drawCard() pops from the end: the first card to draw goes last.
    hero.deck = [...pool, ...next.reverse()];
    // The hand on screen is drawn from the store: publish the new hand.
    hero.syncStore?.();
}
