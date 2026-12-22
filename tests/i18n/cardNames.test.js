import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { setLanguage } from '../../js/i18n/index.js';
import de from '../../js/i18n/de.js';
import en from '../../js/i18n/en.js';
import { HELP } from '../../js/i18n/help.js';
import { CARD_DEFINITIONS } from '../../js/card/CardDefinitions.js';
import { Card, createWoundCard } from '../../js/card.js';
import { cardName } from '../../js/card/cardName.js';

describe('card names and help per language', () => {
    beforeEach(() => setLanguage('de'));
    afterEach(() => setLanguage('en'));

    it('every card has a name in both languages; English is the one in the definitions', () => {
        for (const [id, def] of Object.entries(CARD_DEFINITIONS)) {
            expect(de.cards.names[id], id).toBeTruthy();
            expect(en.cards.names[id], id).toBe(def.name);
        }
    });

    it('shows the name in the current language and leaves card.name alone', () => {
        const rage = new Card(CARD_DEFINITIONS.rage);
        expect(cardName(rage)).toBe('Wut');
        setLanguage('en');
        expect(cardName(rage)).toBe('Rage');
        expect(rage.name).toBe('Rage');
    });

    it('wounds, own names and no card at all', () => {
        expect(cardName(createWoundCard())).toBe('Wunde');
        expect(cardName({ id: 'rage', name: 'Test Attack' })).toBe('Test Attack');
        expect(cardName({ id: 'x', name: 'Eigene' })).toBe('Eigene');
        expect(cardName(undefined)).toBe('');
    });

    it('the German tutorial and help name the cards as the hand does', () => {
        const english = /\b(March|Promise|Stamina|Determination|Rage|Swiftness|Tranquility)\b/;
        expect(JSON.stringify(de.tutorial)).not.toMatch(english);
        expect(JSON.stringify(HELP.de)).not.toMatch(english);
        expect(Object.keys(HELP.en)).toEqual(Object.keys(HELP.de));
    });

    it('the help quotes the buttons as they are labelled', () => {
        for (const [help, lang] of [[HELP.de, de], [HELP.en, en]]) {
            expect(help.combat).toContain(lang.ui.actions.skipBlock);
            expect(help.combat).toContain(lang.combat.uiActions.acceptDamage);
            expect(help.combat).toContain(lang.ui.buttons.heal);
        }
    });
});
