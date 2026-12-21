import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DamageSystem } from '../js/combat/DamageSystem.js';

/** Minimal hero mock that records wounds. */
function makeHero({ armor = 2 } = {}) {
    return {
        armor,
        handWounds: 0,
        discardWounds: 0,
        takeWound() { this.handWounds++; },
        takeWoundToDiscard() { this.discardWounds++; },
    };
}

/** Enemy mock with the methods DamageSystem touches. */
function makeEnemy(overrides = {}) {
    return {
        name: 'TestEnemy',
        getEffectiveAttack() { return this.attack; },
        attack: 3,
        petrify: false,
        poison: false,
        vampiric: false,
        assassin: false,
        abilities: [],
        armorBonus: 0,
        ...overrides,
    };
}

describe('DamageSystem', () => {
    let ds;

    beforeEach(() => {
        ds = new DamageSystem();
    });

    describe('reset', () => {
        it('clears paralyzeTriggered state', () => {
            ds.paralyzeTriggered = true;
            ds.reset();
            expect(ds.paralyzeTriggered).toBe(false);
        });
    });

    describe('calculateDamage - normal', () => {
        it('applies ceil(totalDamage / armor) wounds to hand', () => {
            const hero = makeHero({ armor: 2 });
            const result = ds.calculateDamage(hero, [makeEnemy({ attack: 5 }), makeEnemy({ attack: 3 })]);
            expect(result.totalDamage).toBe(8);
            expect(result.woundsReceived).toBe(4); // ceil(8/2)
            expect(hero.handWounds).toBe(4);
            expect(hero.discardWounds).toBe(0);
        });

        it('returns zero wounds for NaN baseWounds (zero attack)', () => {
            const hero = makeHero({ armor: 2 });
            const result = ds.calculateDamage(hero, [makeEnemy({ attack: 0 })]);
            expect(result.woundsReceived).toBe(0);
            expect(hero.handWounds).toBe(0);
        });

        it('uses armor default of 1 when hero.armor is null', () => {
            const hero = { armor: null, handWounds: 0, discardWounds: 0, takeWound() { this.handWounds++; }, takeWoundToDiscard() { this.discardWounds++; } };
            const result = ds.calculateDamage(hero, [makeEnemy({ attack: 3 })]);
            expect(hero.armor).toBeNull();
            expect(result.woundsReceived).toBe(3); // ceil(3/1)
        });
    });

    describe('calculateDamage - poison', () => {
        it('splits poison wounds between hand and discard and doubles count', () => {
            const hero = makeHero({ armor: 2 });
            const result = ds.calculateDamage(hero, [makeEnemy({ attack: 4, poison: true })]);
            expect(hero.handWounds).toBe(2); // one per base wound (ceil(4/2)=2)
            expect(hero.discardWounds).toBe(2);
            expect(result.woundsReceived).toBe(4); // doubled for tracking
        });

        it('detects poison via abilities array', () => {
            const hero = makeHero({ armor: 1 });
            const enemy = makeEnemy({ attack: 2, abilities: ['poison'] });
            const result = ds.calculateDamage(hero, [enemy]);
            expect(result.woundsReceived).toBe(4); // doubled
            expect(hero.handWounds).toBe(2);
            expect(hero.discardWounds).toBe(2);
        });
    });

    describe('calculateDamage - petrify / paralyze', () => {
        it('sets paralyzeTriggered when a petrify enemy deals wounds', () => {
            const hero = makeHero({ armor: 1 });
            const result = ds.calculateDamage(hero, [makeEnemy({ attack: 2, petrify: true })]);
            expect(result.paralyzeTriggered).toBe(true);
        });

        it('does not trigger paralyze when no wounds received', () => {
            const hero = makeHero({ armor: 1 });
            const result = ds.calculateDamage(hero, [makeEnemy({ attack: 0, petrify: true })]);
            expect(result.paralyzeTriggered).toBe(false);
        });
    });

    describe('calculateDamage - vampiric', () => {
        it('adds armorBonus equal to woundsReceived when vampiric', () => {
            const hero = makeHero({ armor: 1 });
            const enemy = makeEnemy({ attack: 3, vampiric: true });
            ds.calculateDamage(hero, [enemy]);
            expect(enemy.armorBonus).toBe(3);
        });

        it('does not add armorBonus when no wounds received', () => {
            const hero = makeHero({ armor: 1 });
            const enemy = makeEnemy({ attack: 0, vampiric: true });
            ds.calculateDamage(hero, [enemy]);
            expect(enemy.armorBonus).toBe(0);
        });
    });

});
