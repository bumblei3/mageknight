import { describe, it, expect, beforeEach } from 'vitest';
import { MageKnightGame } from '../js/game.js';
import { UI } from '../js/ui.js';
import { TouchController } from '../js/touchController.js';
import { setupGlobalMocks, createMockElement, createSpy } from './test-mocks.js';

describe('Coverage Boost v4 - Game & UI & Touch', () => {
    let game;
    let ui;
    let touchController;

    beforeEach(() => {
        setupGlobalMocks();
        document.body.innerHTML = '';

        const hand = document.createElement('div'); hand.id = 'hand-cards'; document.body.appendChild(hand);
        const combatUnits = document.createElement('div'); combatUnits.id = 'combat-units'; document.body.appendChild(combatUnits);

        game = new MageKnightGame();
        ui = new UI();
        game.ui = ui;

        ui.elements.handCards = hand;
        ui.elements.combatUnits = combatUnits;

        ui.tooltipManager = {
            createTerrainTooltipHTML: createSpy(() => 'Terrain'),
            createEnemyTooltipHTML: createSpy(() => 'Enemy'),
            showTooltip: createSpy(),
            showEnemyTooltip: createSpy(), showTerrainTooltip: createSpy(),
            hideTooltip: createSpy(), attachToElement: createSpy()
        };

        game.addLog = createSpy('addLog');
        touchController = new TouchController(game);
    });

    describe('MageKnightGame Gaps', () => {
        it('should show terrain tooltips on mouse move', () => {
            game.hexGrid.pixelToAxial = () => ({ q: 1, r: 1 });
            game.hexGrid.axialToPixel = () => ({ x: 100, y: 100 });
            game.hexGrid.getHex = () => ({ revealed: true, terrain: 'forest' });
            game.ui.tooltipManager.showTooltip.reset();
            game.interactionController.handleCanvasMouseMove({ clientX: 100, clientY: 100 });
            expect(game.ui.tooltipManager.showTooltip.called).toBe(true);
        });
    });

    describe('UI Gaps', () => {

        it('should handle card formatting with healing', () => {
            const effect = { healing: 2 };
            const formatted = ui.formatEffect(effect);
            expect(formatted.includes('❤️')).toBe(true);
        });
    });

    describe('TouchController Gaps', () => {
        it('should handle all swipe directions', () => {
            const start = { clientX: 100, clientY: 100 };
            touchController.handleTouchStart({ touches: [start], preventDefault: () => { } });
            touchController.handleSwipe(0, -100); expect(game.addLog.calledWith('Swipe hoch', 'info')).toBe(true);
            touchController.handleSwipe(0, 100); expect(game.addLog.calledWith('Swipe runter', 'info')).toBe(true);
            touchController.handleSwipe(100, 0); expect(game.addLog.calledWith('Swipe rechts', 'info')).toBe(true);
            touchController.handleSwipe(-100, 0); expect(game.addLog.calledWith('Swipe links', 'info')).toBe(true);
        });

        it('should show tooltips for enemies and terrain on touch move', () => {
            const touch = { clientX: 100, clientY: 100 };
            game.canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
            game.hexGrid.pixelToAxial = () => ({ q: 1, r: 1 });
            game.hexGrid.hasHex = () => true;

            game.enemies = [{ position: { q: 1, r: 1 }, name: 'Orc' }];
            touchController.handleTouchMove({ touches: [touch], preventDefault: () => { } });
            expect(ui.tooltipManager.showEnemyTooltip.called).toBe(true);

            game.enemies = [];
            game.hexGrid.getHex = () => ({ terrain: 'mountain' });
            touchController.handleTouchMove({ touches: [touch], preventDefault: () => { } });
            expect(ui.tooltipManager.showTerrainTooltip.called).toBe(true);
        });

        it('should handle touch cancel', () => {
            touchController.longPressTimer = setTimeout(() => { }, 1000);
            touchController.isLongPress = true;
            touchController.handleTouchCancel({});
            expect(touchController.longPressTimer).toBeNull();
            expect(touchController.isLongPress).toBe(false);
        });
    });
});
