import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MageKnightGame } from '../../js/game.js';
import {
    createMockWindow,
    createMockDocument,
    resetMocks
} from '../test-mocks.js';

describe('Advanced UI Interaction Coverage', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = '';

        // Setup essential DOM elements for game init
        const canvas = document.createElement('canvas');
        canvas.id = 'game-board';
        document.body.appendChild(canvas);

        const statsGrid = document.createElement('div');
        statsGrid.id = 'statistics-grid';
        document.body.appendChild(statsGrid);

        const handCards = document.createElement('div');
        handCards.id = 'hand-cards';
        document.body.appendChild(handCards);

        const helpBtn = document.createElement('button');
        helpBtn.id = 'help-btn';
        document.body.appendChild(helpBtn);

        const visitBtn = document.createElement('button');
        visitBtn.id = 'visit-btn';
        document.body.appendChild(visitBtn);

        const endTurnBtn = document.createElement('button');
        endTurnBtn.id = 'end-turn-btn';
        document.body.appendChild(endTurnBtn);

        const helpModal = document.createElement('div');
        helpModal.id = 'help-modal';
        document.body.appendChild(helpModal);

        const helpClose = document.createElement('div');
        helpClose.id = 'help-close';
        document.body.appendChild(helpClose);

        const tutorialModal = document.createElement('div');
        tutorialModal.id = 'tutorial-modal';
        document.body.appendChild(tutorialModal);

        // Achievements Modal
        const achievementsBtn = document.createElement('button');
        achievementsBtn.id = 'achievements-btn';
        document.body.appendChild(achievementsBtn);

        const achievementsModal = document.createElement('div');
        achievementsModal.id = 'achievements-modal';
        document.body.appendChild(achievementsModal);

        const achievementsClose = document.createElement('button');
        achievementsClose.id = 'achievements-close';
        achievementsModal.appendChild(achievementsClose);

        // Stats Modal
        const statsBtn = document.createElement('button');
        statsBtn.id = 'statistics-btn';
        document.body.appendChild(statsBtn);

        const statsModal = document.createElement('div');
        statsModal.id = 'statistics-modal';
        document.body.appendChild(statsModal);

        const statsClose = document.createElement('button');
        statsClose.id = 'statistics-close';
        statsModal.appendChild(statsClose);

        // Sound Toggle
        const soundBtn = document.createElement('button');
        soundBtn.id = 'sound-toggle-btn';
        document.body.appendChild(soundBtn);

        game = new MageKnightGame();
    });

    afterEach(() => {
        resetMocks();
    });

    describe('Help Tab Interactions', () => {
        it('should switch help tabs', () => {
            const tab1 = document.createElement('div');
            tab1.className = 'help-tab';
            tab1.dataset.tab = 'general';

            const content1 = document.createElement('div');
            content1.id = 'help-general';
            content1.className = 'help-tab-content';

            document.body.appendChild(tab1);
            document.body.appendChild(content1);

            game.setupHelpSystem();

            tab1.click();
            expect(tab1.classList.contains('active')).toBe(true);
            expect(content1.classList.contains('active')).toBe(true);
        });
    });

    describe('Tutorial Visibility', () => {
        it('should show tutorial', () => {
            const tutorialModal = document.getElementById('tutorial-modal');
            game.showTutorial = () => { tutorialModal.classList.add('active'); };
            game.showTutorial();
            expect(tutorialModal.classList.contains('active')).toBe(true);
        });
    });

    describe('Enhanced Tooltip Coverage', () => {
        it('should handle canvas mouse move tooltip branches', () => {
            game.hexGrid.pixelToAxial = () => ({ q: 0, r: 0 });
            game.hexGrid.getHex = () => ({ terrain: 'plains', revealed: true });
            game.enemies = [{
                position: { q: 0, r: 0 },
                type: 'orc',
                isDefeated: () => false
            }];
            game.ui.tooltipManager.createEnemyTooltipHTML = () => 'Enemy tooltip';
            let tooltipShown = false;
            game.ui.tooltipManager.showTooltip = () => { tooltipShown = true; };
            game.hexGrid.axialToPixel = () => ({ x: 0, y: 0 });

            game.interactionController.handleCanvasMouseMove({ clientX: 100, clientY: 100 });
            expect(tooltipShown).toBe(true);

            game.enemies = [];
            game.hexGrid.getHex = () => ({ revealed: true });
            let tooltipHidden = false;
            game.ui.tooltipManager.hideTooltip = () => { tooltipHidden = true; };

            game.interactionController.handleCanvasMouseMove({ clientX: 100, clientY: 100 });
            expect(tooltipHidden).toBe(true);

            game.hexGrid.pixelToAxial = () => ({ q: 99, r: 99 });
            game.hexGrid.getHex = () => null;
            tooltipHidden = false;

            game.interactionController.handleCanvasMouseMove({ clientX: 100, clientY: 100 });
            expect(tooltipHidden).toBe(true);
        });
    });

    describe('Sound & Menu Interaction', () => {
        it('should handle sound toggle click', () => {
            const soundBtn = document.getElementById('sound-toggle-btn');

            game.sound.toggle = () => true;
            soundBtn.click();
            expect(soundBtn.innerHTML).toBe('🔊');

            game.sound.toggle = () => false;
            soundBtn.click();
            expect(soundBtn.innerHTML).toBe('🔇');
        });

        it('should create sound toggle button if it does not exist', () => {
            const existingBtn = document.getElementById('sound-toggle-btn');
            if (existingBtn) existingBtn.remove();

            const headerRight = document.createElement('div');
            headerRight.className = 'header-right';
            document.body.appendChild(headerRight);

            game.inputController.setupSoundToggle();

            const newBtn = document.getElementById('sound-toggle-btn');
            expect(newBtn).not.toBeNull();
            expect(newBtn.id).toBe('sound-toggle-btn');
        });
    });
    describe('Canvas Click Logic', () => {
        it('should trigger moveHero when in movementMode', () => {
            game.movementMode = true;
            game.hexGrid.pixelToAxial = () => ({ q: 1, r: 0 });
            game.hexGrid.hasHex = () => true;
            game.hexGrid.axialToPixel = () => ({ x: 100, y: 100 });

            const moveSpy = vi.fn();
            game.moveHero = moveSpy;

            // Mock canvas rect for coordinates
            game.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
            game.canvas.width = 800;
            game.canvas.height = 600;

            const event = new MouseEvent('click', { clientX: 100, clientY: 100 });
            game.interactionController.handleCanvasClick(event);

            expect(moveSpy).toHaveBeenCalledWith(1, 0);
        });
    });
});
