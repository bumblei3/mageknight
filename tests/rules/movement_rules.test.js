import { describe, it, expect, beforeEach } from 'vitest';
import { HexGridLogic } from '../../js/hexgrid/HexGridLogic';
import { Terrain } from '../../js/terrain';
import { TERRAIN_TYPES } from '../../js/constants';
import { ActionManager } from '../../js/game/ActionManager';

describe('Mage Knight Rule Compliance: Movement & Exploration', () => {
    let hexGridLogic;
    let terrainSystem;
    let mockGame;
    let actionManager;

    beforeEach(() => {
        // Mock Game and dependencies
        mockGame = {
            hero: { movementPoints: 0, hasSkill: () => false, position: { q: 0, r: 0 } },
            mapManager: { explore: () => ({ success: true }) },
            hexGrid: { exploreAdjacent: () => [], getHex: () => null, distance: () => 1 },
            gameState: 'playing',
            combat: null,
            addLog: () => { },
            showToast: () => { },
            updateStats: () => { },
            render: () => { },
            entityManager: { createEnemies: () => { } }
        };

        terrainSystem = new Terrain();
        // Mock terrain system if needed, or use real one since we test rule compliance

        // Setup HexGridLogic with mocked storage
        const mockStorage = {
            getHex: (q, r) => null
        };
        hexGridLogic = new HexGridLogic(100, 100);
        hexGridLogic.setTerrainSystem(terrainSystem);

        // Overwrite internal storage access for testing isolate logic
        hexGridLogic.hexes = new Map();
        hexGridLogic.getHex = (q, r) => hexGridLogic.hexes.get(`${q},${r}`);
        hexGridLogic.setHex = (q, r, data) => hexGridLogic.hexes.set(`${q},${r}`, data);

        actionManager = new ActionManager(mockGame);
    });

    describe('Rule: Mountain Movement Cost', () => {

        it('should cost 5 to enter Mountains', () => {
            hexGridLogic.setHex(1, 0, { terrain: TERRAIN_TYPES.MOUNTAINS });
            const cost = hexGridLogic.getMovementCost(1, 0);
            expect(cost).toBe(5);
        });
    });

});
