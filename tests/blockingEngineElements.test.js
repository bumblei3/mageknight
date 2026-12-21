import { describe, it, expect } from 'vitest';
import { BlockingEngine } from '../js/combat/BlockingEngine.js';
import { ATTACK_ELEMENTS } from '../js/constants.js';

function makeEnemy(overrides = {}) {
    return {
        name: 'TestEnemy',
        attackType: ATTACK_ELEMENTS.PHYSICAL,
        getBlockRequirement: () => 4,
        ...overrides,
    };
}

const E = ATTACK_ELEMENTS;

describe('BlockingEngine', () => {
    let engine;
    beforeEach(() => { engine = new BlockingEngine(); });

    describe('blockInput parsing', () => {
        it('accepts a raw number', () => {
            const r = engine.calculateBlock(makeEnemy(), 4);
            expect(r.blocked).toBe(true);
            expect(r.consumedPoints).toBe(4);
        });

        it('accepts a single block source object', () => {
            const r = engine.calculateBlock(makeEnemy(), { value: 4, element: E.PHYSICAL });
            expect(r.blocked).toBe(true);
            expect(r.consumedPoints).toBe(4);
        });

        it('accepts an array of block sources', () => {
            const r = engine.calculateBlock(makeEnemy(), [
                { value: 2, element: E.PHYSICAL },
                { value: 2, element: E.PHYSICAL },
            ]);
            expect(r.blocked).toBe(true);
            expect(r.consumedPoints).toBe(4);
        });

        it('accepts object with .blocks array', () => {
            const r = engine.calculateBlock(makeEnemy(), {
                blocks: [{ value: 4, element: E.PHYSICAL }],
            });
            expect(r.blocked).toBe(true);
        });

        it('reads movementPoints from object form (when not passed directly)', () => {
            const enemy = makeEnemy({ cumbersome: true, getBlockRequirement: () => 8 });
            // movementPoints reduces block requirement for cumbersome enemies
            const r = engine.calculateBlock(enemy, { value: 4, element: E.PHYSICAL, movementPoints: 3 });
            // requirement 8 - 3 = 5; block 4 < 5 -> not blocked
            expect(r.blocked).toBe(false);
        });

        it('treats null/undefined input as zero block', () => {
            const r = engine.calculateBlock(makeEnemy(), null);
            expect(r.blocked).toBe(false);
            expect(r.consumedPoints).toBe(0);
        });
    });

    describe('element efficiency - card blocks', () => {
        function blockVs(enemyElement, blockElement, value = 4) {
            const enemy = makeEnemy({ attackType: enemyElement, getBlockRequirement: () => 4 });
            return engine.calculateBlock(enemy, { value, element: blockElement });
        }

        it('physical vs physical blocks fully', () => {
            const r = blockVs(E.PHYSICAL, E.PHYSICAL);
            expect(r.blocked).toBe(true);
            expect(r.isInefficient).toBe(false);
        });

        it('cold_fire blocks are wildcard (full vs any element)', () => {
            const r = blockVs(E.FIRE, E.COLD_FIRE);
            expect(r.isInefficient).toBe(false);
            expect(r.blocked).toBe(true);
            const r2 = blockVs(E.ICE, E.COLD_FIRE);
            expect(r2.isInefficient).toBe(false);
        });

        it('fire block vs fire enemy is inefficient (0.5)', () => {
            const r = blockVs(E.FIRE, E.FIRE);
            expect(r.isInefficient).toBe(true);
            expect(r.blocked).toBe(false); // 4 * 0.5 = 2 < 4
        });

        it('physical block vs fire enemy is inefficient (0.5)', () => {
            const r = blockVs(E.FIRE, E.PHYSICAL);
            expect(r.isInefficient).toBe(true);
        });

        it('ice block vs fire enemy is full efficiency', () => {
            const r = blockVs(E.FIRE, E.ICE);
            expect(r.isInefficient).toBe(false);
            expect(r.blocked).toBe(true);
        });

        it('fire/physical block vs ice enemy is inefficient (0.5) except fire is full', () => {
            expect(blockVs(E.ICE, E.PHYSICAL).isInefficient).toBe(true);
            // FIRE block is full efficiency against ICE enemy
            expect(blockVs(E.ICE, E.FIRE).isInefficient).toBe(false);
        });

        it('ice block vs ice enemy is inefficient (0.5)', () => {
            expect(blockVs(E.ICE, E.ICE).isInefficient).toBe(true);
        });

        it('cold_fire block vs cold_fire enemy is full efficiency', () => {
            const r = blockVs(E.COLD_FIRE, E.COLD_FIRE);
            expect(r.isInefficient).toBe(false);
        });

        it('fire block vs cold_fire enemy is inefficient (0.5)', () => {
            expect(blockVs(E.COLD_FIRE, E.FIRE).isInefficient).toBe(true);
        });

        it('ice block vs cold_fire enemy is inefficient (0.5)', () => {
            expect(blockVs(E.COLD_FIRE, E.ICE).isInefficient).toBe(true);
        });

        it('physical block vs cold_fire enemy is inefficient (0.5)', () => {
            expect(blockVs(E.COLD_FIRE, E.PHYSICAL).isInefficient).toBe(true);
        });
    });

    describe('cumbersome enemies', () => {
        it('reduces block requirement by movement spent', () => {
            const enemy = makeEnemy({ cumbersome: true, getBlockRequirement: () => 6 });
            const r = engine.calculateBlock(enemy, { value: 4, element: E.PHYSICAL }, 2);
            // requirement 6 - 2 = 4; block 4 >= 4 -> blocked
            expect(r.blocked).toBe(true);
        });

        it('does not reduce when no movement spent', () => {
            const enemy = makeEnemy({ cumbersome: true, getBlockRequirement: () => 6 });
            const r = engine.calculateBlock(enemy, { value: 4, element: E.PHYSICAL });
            expect(r.blocked).toBe(false);
        });
    });

    describe('inefficiency note', () => {
        it('marks inefficient result with a note when elements mismatch', () => {
            const enemy = makeEnemy({ attackType: E.FIRE, getBlockRequirement: () => 8 });
            const r = engine.calculateBlock(enemy, { value: 8, element: E.PHYSICAL }); // 8*0.5=4 < 8
            expect(r.isInefficient).toBe(true);
            expect(r.message).toContain('(');
        });

        it('no note when fully efficient', () => {
            const enemy = makeEnemy({ attackType: E.PHYSICAL, getBlockRequirement: () => 8 });
            const r = engine.calculateBlock(enemy, { value: 8, element: E.PHYSICAL });
            expect(r.isInefficient).toBe(false);
        });
    });
});
