import { describe, it, expect, beforeEach } from 'vitest';
import { CombatUIManager } from '../js/ui/CombatUIManager.js';

describe('attack button in the tutorial', () => {
    function setup(running) {
        document.body.innerHTML = '<div id="combat-info"></div><button id="execute-attack-btn"></button>';
        const ui = { game: { combat: { enemies: [{ armor: 3 }] }, tutorial: { isRunning: () => running } } };
        const m = Object.create(CombatUIManager.prototype);
        m.ui = ui;
        m.elements = { combatInfo: document.getElementById('combat-info') };
        return m;
    }
    const btn = () => document.getElementById('execute-attack-btn');
    beforeEach(() => { document.body.innerHTML = ''; });

    it('says what is missing while the attack is too low', () => {
        const m = setup(true);
        m.updateCombatTotals(1, 0, 'attack');
        expect(btn().textContent).toMatch(/^(Angreifen \(1 von 3\)|Attack \(1 of 3\))$/);
        expect(btn().classList.contains('is-waiting')).toBe(true);
    });

    it('turns into the plain attack button once enough', () => {
        const m = setup(true);
        m.updateCombatTotals(3, 0, 'attack');
        expect(btn().classList.contains('is-waiting')).toBe(false);
        expect(btn().textContent).not.toMatch(/von|of/);
    });

    it('keeps "Kampf beenden" outside the tutorial', () => {
        const m = setup(false);
        m.updateCombatTotals(0, 0, 'attack');
        expect(btn().classList.contains('is-waiting')).toBe(false);
        expect(btn().textContent).toMatch(/beenden|End/i);
    });
});
