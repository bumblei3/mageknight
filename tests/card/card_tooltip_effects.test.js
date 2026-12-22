/**
 * Card tooltips must describe effects, not internal bookkeeping.
 *
 * The raw effect object carries `type`, `value`, `condition`, … .
 * The tooltip used to iterate it blindly, so every hand card showed rows like
 * "• type influence (+influence)" and "• condition reputation_loss" — junk
 * keys plus a nonsensical "(+influence)" delta.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { TooltipManager } from '../../js/ui/TooltipManager';
import { Card as CardClass } from '../../js/card';
import { CARD_DEFINITIONS } from '../../js/card/CardDefinitions';
import { setLanguage } from '../../js/i18n/index';

beforeEach(() => setLanguage('de'));

function cardFor(id) {
    return new CardClass(CARD_DEFINITIONS[id]);
}

function tooltipTextOf(id) {
    const el = document.createElement('div');
    el.innerHTML = new TooltipManager().createCardTooltipHTML(cardFor(id));
    return el.textContent || '';
}

describe('card tooltip — effect rows', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('never leaks bookkeeping keys', () => {
        const text = tooltipTextOf('threaten');

        expect(text).not.toMatch(/\btype\b/);
        expect(text).not.toMatch(/\bvalue\b/);
        expect(text).not.toMatch(/reputation_loss/);
        expect(text).not.toMatch(/\(\+influence\)/);
    });

    it('shows the influence value and the reputation cost (Threaten)', () => {
        const text = tooltipTextOf('threaten');

        expect(text).toContain('Einfluss');
        expect(text).toContain('Ansehen');
        expect(text).toContain('-1');
    });

    it('labels a crystal card instead of rendering an empty effect list (Crystallize)', () => {
        const text = tooltipTextOf('crystallize');

        expect(text).toContain('Manakristall');
        expect(text).not.toContain('• crystal');
    });

    it('describes a next-card bonus instead of calling it unimplemented (Concentrate)', () => {
        const text = tooltipTextOf('concentrate');

        expect(text).toContain('Bonus auf nächste Karte');
        expect(text).not.toContain('noch nicht implementiert');
    });

    it('names the basic and the strong value', () => {
        const text = tooltipTextOf('swiftness');

        expect(text).toContain('Bewegung');
        expect(text).toContain('+2');
        expect(text).toMatch(/Stark \(1 Mana Wei(ß|ss)\).*\+4/s);
    });
});