/**
 * The combat rules the tutorial teaches, without the board game's enemy
 * abilities: block must reach the enemy's attack, unblocked attack divided
 * by the hero's armor (rounded up) gives the wounds, and the predictor says
 * what ending the phase would do.
 */
import { describe, it, expect, vi } from 'vitest';
import { BlockingEngine } from '../../js/combat/BlockingEngine';
import { DamageSystem } from '../../js/combat/DamageSystem';
import { CombatPredictor } from '../../js/combat/CombatPredictor';
import { Enemy, createEnemy } from '../../js/enemy';
import { COMBAT_PHASES } from '../../js/constants';

const orc = (id = 'orc1') => Object.assign(createEnemy('orc'), { id });

describe('BlockingEngine', () => {
    const engine = new BlockingEngine();

    it('blocks when the points reach the attack (orc: 2)', () => {
        expect(engine.calculateBlock(orc(), 2).blocked).toBe(true);
        expect(engine.calculateBlock(orc(), 1).blocked).toBe(false);
    });

    it('adds up several block sources, in every input shape', () => {
        const sources = [{ value: 1 }, { value: 1, element: 'physical' }];
        expect(engine.calculateBlock(orc(), sources).totalBlock).toBe(2);
        expect(engine.calculateBlock(orc(), { blocks: sources }).totalBlock).toBe(2);
        expect(engine.calculateBlock(orc(), { value: 3 }).totalBlock).toBe(3);
        expect(engine.calculateBlock(orc(), 'junk').totalBlock).toBe(0);
    });
});

describe('DamageSystem', () => {
    const hero = (armor) => ({ armor, takeWound: vi.fn() });

    it('gives ceil(attack / armor) wounds to the hand', () => {
        const h = hero(2);
        const r = new DamageSystem().calculateDamage(h, [new Enemy({ type: 'x', attack: 5 })]);
        expect(r.totalDamage).toBe(5);
        expect(r.woundsReceived).toBe(3);
        expect(h.takeWound).toHaveBeenCalledTimes(3);
    });

    it('sums all unblocked enemies and treats armor below 1 as 1', () => {
        const h = hero(0);
        const r = new DamageSystem().calculateDamage(h, [orc('a'), orc('b')]);
        expect(r.woundsReceived).toBe(4);
    });

    it('no unblocked enemies, no wounds', () => {
        const h = hero(2);
        expect(new DamageSystem().calculateDamage(h, []).woundsReceived).toBe(0);
        expect(h.takeWound).not.toHaveBeenCalled();
    });
});

describe('CombatPredictor', () => {
    const combat = (phase, enemies, extra = {}) => ({
        phase, enemies, enemy: enemies[0], hero: { armor: 2 },
        blockedEnemies: new Set(), defeatedEnemies: [], ...extra
    });

    it('is silent once the fight is over', () => {
        expect(CombatPredictor.getPredictedOutcome(combat(COMBAT_PHASES.COMPLETE, [orc()]))).toBeNull();
    });

    it('block phase: wounds from what is not blocked', () => {
        const p = CombatPredictor.getPredictedOutcome(combat(COMBAT_PHASES.BLOCK, [orc()]));
        expect(p.totalEnemyAttack).toBe(2);
        expect(p.expectedWounds).toBe(1);
    });

    it('block points already played count against the current enemy', () => {
        const c = combat(COMBAT_PHASES.BLOCK, [orc()]);
        expect(CombatPredictor.getPredictedOutcome(c, 0, 2).expectedWounds).toBe(0);
        expect(CombatPredictor.getPredictedOutcome(c, 0, 1).expectedWounds).toBe(1);
    });

    it('a blocked enemy deals no damage', () => {
        const o = orc();
        const c = combat(COMBAT_PHASES.BLOCK, [o], { blockedEnemies: new Set([o.id]) });
        expect(CombatPredictor.getPredictedOutcome(c).expectedWounds).toBe(0);
    });

    it('attack phase: names the enemies the attack points defeat (orc armor 3)', () => {
        const c = combat(COMBAT_PHASES.ATTACK, [orc()]);
        expect(CombatPredictor.getPredictedOutcome(c, 3).enemiesDefeated).toEqual([orc().name]);
        expect(CombatPredictor.getPredictedOutcome(c, 2).enemiesDefeated).toEqual([]);
    });

    it('no attack prediction in the damage phase', () => {
        const c = combat(COMBAT_PHASES.DAMAGE, [orc()]);
        expect(CombatPredictor.getPredictedOutcome(c, 5).enemiesDefeated).toEqual([]);
    });
});
