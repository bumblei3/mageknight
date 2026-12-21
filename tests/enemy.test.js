import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Enemy, createEnemy } from '../js/enemy.js';

describe('Enemy', () => {
    describe('constructor defaults', () => {
        it('applies data values and sensible defaults', () => {
            const e = new Enemy({ type: 'goblin', armor: 4, attack: 3, name: 'Goblin' });
            expect(e.type).toBe('goblin');
            expect(e.armor).toBe(4);
            expect(e.attack).toBe(3);
            expect(e.fortified).toBe(false);
            expect(e.defensive).toBe(false);
            expect(e.arcaneImmune).toBe(false);
            expect(e.armorBonus).toBe(0);
            expect(e.attackType).toBe('physical');
            expect(e.lowerArmor).toBe(2); // floor(4/2)
            expect(e.icon).toBe('👹');
        });

        it('derives id and name fallback when missing', () => {
            const e = new Enemy({ type: 'goblin' });
            expect(e.id).toContain('enemy_');
            expect(typeof e.name).toBe('string');
            expect(e.name.length).toBeGreaterThan(0);
        });

        it('computes lowerArmor from armor when not provided', () => {
            const e = new Enemy({ type: 'x', armor: 7 });
            expect(e.lowerArmor).toBe(3); // floor(7/2)
        });

        it('honors explicit lowerArmor', () => {
            const e = new Enemy({ type: 'x', armor: 7, lowerArmor: 1 });
            expect(e.lowerArmor).toBe(1);
        });

        it('honors an explicit lowerArmor of 0 (does not derive floor(armor/2))', () => {
            // lowerArmor: 0 is a valid, deliberate value (armor never drops
            // below 0). The `||` default would silently reset it to floor(7/2)=3.
            const e = new Enemy({ type: 'x', armor: 7, lowerArmor: 0 });
            expect(e.lowerArmor).toBe(0);
        });
    });

    describe('getResistanceMultiplier', () => {
        it('halves fire damage when fireResist', () => {
            const e = new Enemy({ type: 'x', fireResist: true });
            expect(e.getResistanceMultiplier('fire')).toBe(0.5);
        });
        it('halves ice damage when iceResist', () => {
            const e = new Enemy({ type: 'x', iceResist: true });
            expect(e.getResistanceMultiplier('ice')).toBe(0.5);
        });
        it('halves physical damage when physicalResist', () => {
            const e = new Enemy({ type: 'x', physicalResist: true });
            expect(e.getResistanceMultiplier('physical')).toBe(0.5);
        });
        it('returns 1 for non-resisted elements', () => {
            const e = new Enemy({ type: 'x', fireResist: true });
            expect(e.getResistanceMultiplier('ice')).toBe(1.0);
        });
    });

    describe('getCurrentArmor', () => {
        it('returns base armor plus bonus', () => {
            const e = new Enemy({ type: 'x', armor: 4 });
            e.armorBonus = 2;
            expect(e.getCurrentArmor()).toBe(6);
        });
        it('lowers armor for elusive enemy during attack when blocked', () => {
            const e = new Enemy({ type: 'x', armor: 6, elusive: true, lowerArmor: 1 });
            expect(e.getCurrentArmor(true, true)).toBe(1 + 0);
        });
        it('keeps base armor for elusive enemy when not blocked', () => {
            const e = new Enemy({ type: 'x', armor: 6, elusive: true });
            expect(e.getCurrentArmor(false, true)).toBe(6);
        });
        it('keeps base armor for elusive enemy outside attack phase', () => {
            const e = new Enemy({ type: 'x', armor: 6, elusive: true });
            expect(e.getCurrentArmor(true, false)).toBe(6);
        });
    });

    describe('getEffectiveAttack / getBlockRequirement', () => {
        it('doubles attack when brutal', () => {
            const e = new Enemy({ type: 'x', attack: 3, brutal: true });
            expect(e.getEffectiveAttack()).toBe(6);
        });
        it('leaves attack when not brutal', () => {
            const e = new Enemy({ type: 'x', attack: 3 });
            expect(e.getEffectiveAttack()).toBe(3);
        });
        it('doubles block requirement when swift', () => {
            const e = new Enemy({ type: 'x', attack: 3, swift: true });
            expect(e.getBlockRequirement()).toBe(6);
        });
        it('keeps block requirement when not swift', () => {
            const e = new Enemy({ type: 'x', attack: 3 });
            expect(e.getBlockRequirement()).toBe(3);
        });
    });

    describe('isDefeated', () => {
        it('returns true when attack >= current armor', () => {
            const e = new Enemy({ type: 'x', armor: 4 });
            expect(e.isDefeated(4)).toBe(true);
            expect(e.isDefeated(5)).toBe(true);
        });
        it('returns false when attack < current armor', () => {
            const e = new Enemy({ type: 'x', armor: 4 });
            expect(e.isDefeated(3)).toBe(false);
        });
        it('returns false when no attack value given', () => {
            const e = new Enemy({ type: 'x', armor: 4 });
            expect(e.isDefeated()).toBe(false);
        });
    });

    describe('getState / loadState', () => {
        it('serializes core fields', () => {
            const e = new Enemy({ type: 'goblin', armor: 4, attack: 3, fame: 2 });
            const s = e.getState();
            expect(s.type).toBe('goblin');
            expect(s.armor).toBe(4);
            expect(s.fame).toBe(2);
        });
        it('returns early on null state', () => {
            const e = new Enemy({ type: 'x' });
            expect(() => e.loadState(null)).not.toThrow();
        });
        it('restores position from state', () => {
            const e = new Enemy({ type: 'x' });
            e.loadState({ position: { q: 1, r: 2 } });
            expect(e.position).toEqual({ q: 1, r: 2 });
        });
        it('clears position when state has none', () => {
            const e = new Enemy({ type: 'x', position: { q: 5, r: 5 } });
            e.loadState({});
            expect(e.position).toBeNull();
        });
    });

    describe('clone', () => {
        it('produces an equivalent enemy', () => {
            const e = new Enemy({ type: 'x', armor: 4, attack: 3, swift: true, fireResist: true });
            const c = e.clone();
            expect(c).not.toBe(e);
            expect(c.armor).toBe(4);
            expect(c.swift).toBe(true);
            expect(c.fireResist).toBe(true);
        });
    });
});

describe('enemy factories', () => {
    it('createEnemy returns an Enemy from a known definition', () => {
        // goblin is a core enemy type in the definitions
        const e = createEnemy('goblin', { q: 1, r: 1 });
        expect(e).not.toBeNull();
        expect(e.type).toBe('goblin');
        expect(e.position).toEqual({ q: 1, r: 1 });
    });

    it('createEnemy returns null for unknown type', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(createEnemy('nonexistent_enemy_xyz')).toBeNull();
        spy.mockRestore();
    });

});
