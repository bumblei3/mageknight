
import { describe, it, expect, beforeEach } from 'vitest';
import { Terrain } from '../js/terrain.js';
import { TERRAIN_TYPES } from '../js/constants.js';

describe('Terrain Coverage Boost', () => {
    let terrain;

    beforeEach(() => {
        terrain = new Terrain();
    });

    describe('getMovementCost', () => {
        it('should return the cost from the table', () => {
            expect(terrain.getMovementCost(TERRAIN_TYPES.PLAINS)).toBe(2);
            expect(terrain.getMovementCost(TERRAIN_TYPES.FOREST)).toBe(3);
        });

        it('should return default cost for unknown terrain', () => {
            const cost = terrain.getMovementCost('nonexistent');
            expect(cost).toBe(2);
        });
    });
});
