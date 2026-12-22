import { describe, it, expect } from 'vitest';
import { Terrain } from '../js/terrain.js';
import { TERRAIN_TYPES } from '../js/constants.js';

describe('Terrain', () => {
    it('should return correct day movement costs', () => {
        const terrain = new Terrain();

        expect(terrain.getMovementCost(TERRAIN_TYPES.PLAINS)).toBe(2);
        expect(terrain.getMovementCost(TERRAIN_TYPES.FOREST)).toBe(3);
        expect(terrain.getMovementCost(TERRAIN_TYPES.HILLS)).toBe(3);
    });

});
