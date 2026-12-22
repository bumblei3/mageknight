/**
 * Sets up a chapter's game (js/tutorial/chapters.ts) after the normal
 * new-game setup: its orcs, and (in the guided ones) a fixed hand, draw order and dice so every
 * step can name the card to play.
 */
import { createDeck } from '../card';
import { createEnemy } from '../enemy';
import { findCardDefinition } from '../card/CardDefinitions';
import { t } from '../i18n/index';
import { CHAPTERS, chapterNumber } from './chapters';

export function setupTutorialGame(game: any): void {
    const chapter = CHAPTERS[chapterNumber(game.chapter)];
    game.enemies = chapter.orcs.flatMap(({ q, r, nameKey, ...values }, i) => {
        const orc = createEnemy('orc', { q, r });
        return orc ? [Object.assign(orc, { id: `orc_${i}` }, values, nameKey ? { name: t(nameKey) } : {})] : [];
    });
    if (chapter.dice.length > 0) game.manaSource?.fixDice?.(chapter.dice);
    if (game.entityManager) game.entityManager.enemies = game.enemies;

    const hero = game.hero;
    if (!hero || chapter.hand.length === 0) return;
    const pool = [...hero.hand, ...hero.deck, ...(hero.discard || [])];
    const take = (id: string) => {
        const i = pool.findIndex((c: any) => c.id === id);
        if (i >= 0) return pool.splice(i, 1)[0];
        // A card only this chapter has (Bowshot): not in the starter deck.
        return findCardDefinition(id) ? createDeck([id])[0] : null;
    };
    const hand = chapter.hand.map(take).filter(Boolean);
    const next = chapter.draws.map(take).filter(Boolean);
    hero.hand = hand;
    hero.discard = [];
    // drawCard() pops from the end: the first card to draw goes last.
    hero.deck = [...pool, ...next.reverse()];
    // The hand on screen is drawn from the store: publish the new hand.
    hero.syncStore?.();
}
