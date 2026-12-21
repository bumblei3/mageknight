import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RenderController } from '../js/game/RenderController.js';

function makeGame(overrides = {}) {
    return {
        ui: {
            renderHandCards: vi.fn(),
            renderManaSource: vi.fn(),
            updateHeroStats: vi.fn(),
            updateMovementPoints: vi.fn(),
            renderUnits: vi.fn(),
            setButtonEnabled: vi.fn(),
            elements: {
                exploreBtn: { title: '', style: {} },
            },
        },
        hero: {
            hand: [{ name: 'Card1' }],
            units: [],
            wounds: 0,
            deck: [],
            discard: [],
            fame: 0,
            movementPoints: 0,
            position: { q: 0, r: 0 },
        },
        manaSource: {},
        interactionController: {
            handleCardClick: vi.fn(),
            handleCardRightClick: vi.fn(),
            handleManaClick: vi.fn(),
        },
        achievementManager: {
            getProgress: () => ({ unlocked: 2, total: 16, percentage: 12 }),
            achievements: {
                FIRST_BLOOD: { id: 'first_blood', name: 'Erster Sieg', description: 'x', category: 'combat', icon: '⚔️' },
                EXPLORER: { id: 'explorer', name: 'Forscher', description: 'y', category: 'exploration', icon: '🗺️' },
            },
            isUnlocked: (id) => id === 'first_blood',
        },
        statisticsManager: {
            getAll: () => ({
                gamesPlayed: 3, gamesWon: 1, gamesLost: 2, enemiesDefeated: 5,
                highestLevel: 4, perfectCombats: 2,
            }),
        },
        turnNumber: 7,
        combat: null,
        movementMode: false,
        mapManager: { canExplore: () => true },
        hexGrid: { getHex: () => null },
        ...overrides,
    };
}

describe('RenderController', () => {
    let game;
    let rc;

    beforeEach(() => {
        document.body.innerHTML = '';
        game = makeGame();
        rc = new RenderController(game);
    });

    afterEach(() => { vi.restoreAllMocks(); });

    describe('renderHand', () => {
        it('delegates to ui.renderHandCards with click handlers', () => {
            rc.renderHand();
            expect(game.ui.renderHandCards).toHaveBeenCalled();
            const args = game.ui.renderHandCards.mock.calls[0];
            expect(args[0]).toBe(game.hero.hand);
            expect(typeof args[1]).toBe('function');
            expect(typeof args[2]).toBe('function');
            // Exercise the click callbacks -> delegate to interactionController
            args[1](2, { name: 'C' });
            args[1](4, { name: 'E' }, true);
            args[2](3, { name: 'D' });
            expect(game.interactionController.handleCardClick).toHaveBeenCalledWith(2, { name: 'C' }, false);
            expect(game.interactionController.handleCardClick).toHaveBeenCalledWith(4, { name: 'E' }, true);
            expect(game.interactionController.handleCardRightClick).toHaveBeenCalledWith(3, { name: 'D' });
        });

        it('is a no-op without ui', () => {
            game.ui = null;
            expect(() => rc.renderHand()).not.toThrow();
        });
    });

    describe('renderMana', () => {
        it('delegates to ui.renderManaSource', () => {
            rc.renderMana();
            expect(game.ui.renderManaSource).toHaveBeenCalled();
            const args = game.ui.renderManaSource.mock.calls[0];
            expect(args[0]).toBe(game.manaSource);
            // Exercise the mana click callback -> delegate to interactionController
            expect(typeof args[1]).toBe('function');
            args[1](1, 'blue');
            expect(game.interactionController.handleManaClick).toHaveBeenCalledWith(1, 'blue');
        });

        it('is a no-op without ui', () => {
            game.ui = null;
            expect(() => rc.renderMana()).not.toThrow();
        });
    });

    describe('updatePhaseIndicator', () => {
        it('is a no-op without phase elements', () => {
            document.body.innerHTML = '';
            expect(() => rc.updatePhaseIndicator()).not.toThrow();
        });

        it('shows combat phase when in combat', () => {
            document.body.innerHTML = '<div class="phase-text"></div><div id="phase-hint"></div>';
            game.combat = { phase: 'attack' };
            rc.updatePhaseIndicator();
            expect(document.querySelector('.phase-text').textContent).toBeTruthy();
        });

        it('shows movement phase when movementMode', () => {
            document.body.innerHTML = '<div class="phase-text"></div><div id="phase-hint"></div>';
            game.movementMode = true;
            game.hero.movementPoints = 3;
            rc.updatePhaseIndicator();
            expect(document.querySelector('.phase-text').textContent).toBeTruthy();
            expect(document.getElementById('phase-hint').textContent).toBeTruthy();
        });

        it('updates the turn number in the top bar, even without phase elements', () => {
            document.body.innerHTML = '';
            game.phaseManager = { updateTurnUI: vi.fn() };
            rc.updatePhaseIndicator();
            expect(game.phaseManager.updateTurnUI).toHaveBeenCalledOnce();
        });

        it('shows exploration phase by default', () => {
            document.body.innerHTML = '<div class="phase-text"></div><div id="phase-hint"></div>';
            rc.updatePhaseIndicator();
            expect(document.querySelector('.phase-text').textContent).toBeTruthy();
        });
    });

    describe('updateStats', () => {
        it('is a no-op without ui', () => {
            game.ui = null;
            expect(() => rc.updateStats()).not.toThrow();
        });

    });
});
