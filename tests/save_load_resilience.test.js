import { runner, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MageKnightGame } from '../js/game.js';
import { Combat } from '../js/combat.js';
import { setupGlobalMocks, createMockUI, createMockElement, createSpy } from './test-mocks.js';
import { COMBAT_PHASES } from '../js/constants.js';

describe('MageKnightGame Coverage Boost v3', () => {
    let game;
    let mockUI;

    beforeEach(() => {
        setupGlobalMocks();
        document.body.innerHTML = '';

        // Setup DOM
        const canvas = document.createElement('canvas');
        canvas.id = 'game-board';
        document.body.appendChild(canvas);

        const resetModal = document.createElement('div');
        resetModal.id = 'reset-modal';
        document.body.appendChild(resetModal);

        const confirmBtn = document.createElement('button');
        confirmBtn.id = 'confirm-reset-btn';
        resetModal.appendChild(confirmBtn);

        const cancelBtn = document.createElement('button');
        cancelBtn.id = 'cancel-reset-btn';
        resetModal.appendChild(cancelBtn);

        const closeBtn = document.createElement('button');
        closeBtn.id = 'close-reset-modal';
        resetModal.appendChild(closeBtn);

        const visitBtn = document.createElement('button');
        visitBtn.id = 'visit-btn';
        document.body.appendChild(visitBtn);

        mockUI = createMockUI();
        mockUI.tooltipManager.createEnemyTooltipHTML = createSpy(() => 'Enemy');
        mockUI.tooltipManager.createSiteTooltipHTML = createSpy(() => 'Site');
        mockUI.tooltipManager.createTerrainTooltipHTML = createSpy(() => 'Terrain');
        mockUI.tooltipManager.showTooltip = createSpy();

        mockUI.updateCombatTotals = createSpy();
        mockUI.updateCombatInfo = createSpy();
        mockUI.renderUnitsInCombat = createSpy();
        mockUI.setButtonEnabled = createSpy();

        mockUI.elements.exploreBtn = document.createElement('button');
        mockUI.elements.playedCards = document.createElement('div');
        mockUI.elements.playArea = document.createElement('div');

        game = new MageKnightGame();
        game.ui = mockUI;
        // Initialize combat totals to avoid NaN
        game.combatRangedTotal = 0;
        game.combatAttackTotal = 0;
        game.combatBlockTotal = 0;
        game.combatSiegeTotal = 0;
    });

    it('should handle card play with various effects in combat', () => {
        game.combat = new Combat(game.hero, [{
            id: 'enemy1',
            position: { q: 1, r: 0 },
            isDefeated: () => false,
            getState: () => ({ id: 'enemy1' }) // Added getState
        }]);
        game.combat.phase = 'ranged';

        const card1 = { name: 'Fireball', type: 'spell', isWound: () => false, color: 'red' };
        game.hero.hand = [card1];
        game.hero.playCard = () => ({ card: card1, effect: { attack: 4, ranged: true } });

        game.playCardInCombat(0, card1);
        expect(game.combatRangedTotal).toBe(4);

        game.combatRangedTotal = 0;
        const card2 = { name: 'Catapult', isWound: () => false, color: 'white' };
        game.hero.playCard = () => ({ card: card2, effect: { attack: 5, siege: true } });
        game.playCardInCombat(0, card2);
        expect(game.combatSiegeTotal).toBe(5);
    });

    it('should handle endBlockPhase with wounds', () => {
        const enemy = {
            id: 'orc1', name: 'Orc', attack: 4, position: { q: 1, r: 0 },
            isDefeated: () => false, getEffectiveAttack: () => 4, getBlockRequirement: () => 4,
            getState: () => ({ id: 'orc1' }) // Added getState
        };
        game.combat = new Combat(game.hero, [enemy]);
        game.combat.phase = 'block';
        game.combatBlockTotal = 2;
        game.endBlockPhase();
        expect(game.combatBlockTotal).toBe(0);
    });

    it('should handle canvas mouse move exhaustively', () => {
        game.hexGrid.pixelToAxial = () => ({ q: 1, r: 0 });
        game.hexGrid.axialToPixel = () => ({ x: 100, y: 100 });

        game.hexGrid.getHex = () => ({ revealed: true });
        game.enemies = [{ position: { q: 1, r: 0 }, isDefeated: () => false, name: 'Orc' }];
        game.interactionController.handleCanvasMouseMove({ clientX: 100, clientY: 100 });
        expect(mockUI.tooltipManager.showTooltip.called).toBe(true);
    });
});
