import { t } from '../i18n/index';
import { findCardDefinition } from './CardDefinitions';

/**
 * The card's name in the current language (`cards.names.<id>`). `card.name`
 * itself stays the fixed English name from the definitions; cards that are
 * not in there (or carry a name of their own) keep it.
 */
export function cardName(card: any): string {
    if (!card) return '';
    const wound = typeof card.isWound === 'function' ? card.isWound() : !!card.isWound;
    if (wound) return t('cards.names.wound');
    const definition = findCardDefinition(card.id);
    if (definition && definition.name === card.name) return t(`cards.names.${card.id}`);
    return card.name || 'Unknown';
}
