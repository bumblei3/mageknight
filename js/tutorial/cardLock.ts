/**
 * Guided tutorial: in each step only the card the step asks for can be
 * played (and only the cards it names can go sideways). Everything else is
 * dimmed and a click says what is due instead. This keeps the player on
 * the path, so the right cards are left for the fight. After the tutorial
 * (or after "Überspringen") every card is free again.
 */
import { cardName } from '../card/cardName';
import { t } from '../i18n/index';

export interface CardAllow {
    /** Card ids that may be played (basic or strong). */
    cards: string[];
    /** Card ids that may be played sideways; '*' = any card. */
    sideways: string[];
    /** Info step: read the box and click "Weiter" first. */
    readFirst?: boolean;
}

export type PlayKind = 'play' | 'sideways';

function currentAllow(game: any): CardAllow | null {
    const tm = game?.tutorial;
    if (!tm?.isRunning?.()) return null;
    return tm.currentAllow?.() ?? null;
}

/** Whether the tutorial lets this card be played this way now. */
export function tutorialAllows(game: any, card: any, kind: PlayKind): boolean {
    const allow = currentAllow(game);
    if (!allow) return true;
    const id = card?.id;
    if (kind === 'play') return allow.cards.includes(id);
    return allow.sideways.includes('*') || allow.sideways.includes(id);
}

/** Whether the card can be used at all in this step (for dimming). */
export function tutorialCardUsable(game: any, card: any): boolean {
    return tutorialAllows(game, card, 'play') || tutorialAllows(game, card, 'sideways');
}

/** What to say when a locked card is clicked. */
export function tutorialLockMessage(game: any): string {
    const allow = currentAllow(game);
    if (!allow) return '';
    if (allow.readFirst) return t('tutorial.lock.readFirst');
    const hand: any[] = game?.hero?.hand || [];
    const nameOf = (ids: string[]) => cardName(hand.find((c) => ids.includes(c?.id)));
    const play = nameOf(allow.cards);
    if (play) return t('tutorial.lock.play', { name: play });
    const side = allow.sideways.includes('*') ? null : nameOf(allow.sideways);
    if (side) return t('tutorial.lock.sideways', { name: side });
    if (allow.sideways.includes('*')) return '';
    return t('tutorial.lock.none');
}

/**
 * Guard for a play path: true (and a hint) when the tutorial blocks it.
 */
export function tutorialBlocksCard(game: any, card: any, kind: PlayKind): boolean {
    if (tutorialAllows(game, card, kind)) return false;
    game?.sound?.error?.();
    game?.showToast?.(tutorialLockMessage(game), 'info');
    return true;
}
