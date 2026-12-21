import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PhaseManager } from '../js/game/PhaseManager.js';

function makeGame(overrides = {}) {
    return {
        gameState: 'playing',
        turnNumber: 1,
        turnManager: { endTurn: vi.fn(), turnNumber: 0 },
        statisticsManager: { increment: vi.fn() },
        checkAndShowAchievements: vi.fn(),
        addLog: vi.fn(),
        saveGame: vi.fn(),
        combat: null,
        movementMode: false,
        hero: { movementPoints: 5, rest: vi.fn() },
        render: vi.fn(),
        setGameTimeout: vi.fn((fn) => fn && fn()),
        hexGrid: null,
        enemies: [],
        ...overrides,
    };
}

describe('PhaseManager', () => {
    let game;
    let pm;

    beforeEach(() => {
        game = makeGame();
        pm = new PhaseManager(game);
    });

    describe('endTurn', () => {
        it('delegates to turnManager (which logs and emits TURN_ENDED)', () => {
            pm.endTurn();
            expect(game.turnManager.endTurn).toHaveBeenCalledOnce();
            expect(game.addLog).not.toHaveBeenCalled();
            expect(game.saveGame).not.toHaveBeenCalled();
        });

        it('does nothing when gameState is not playing/combat', () => {
            game.gameState = 'gameover';
            pm.endTurn();
            expect(game.turnManager.endTurn).not.toHaveBeenCalled();
        });

        it('skips turnManager when absent', () => {
            game.turnManager = null;
            expect(() => pm.endTurn()).not.toThrow();
        });

        it('works in combat state', () => {
            game.gameState = 'combat';
            pm.endTurn();
            expect(game.turnManager.endTurn).toHaveBeenCalledOnce();
        });
    });

    describe('updateTurnUI', () => {
        it('shows the current turn: turnNumber ended turns + 1', () => {
            game.turnManager.turnNumber = 2;
            document.body.innerHTML = '<span id="turn-number"></span>';
            pm.updateTurnUI();
            expect(document.getElementById('turn-number').textContent).toBe('3');
        });

        it('shows turn 1 before any turn has ended', () => {
            game.turnManager = undefined;
            document.body.innerHTML = '<span id="turn-number"></span>';
            pm.updateTurnUI();
            expect(document.getElementById('turn-number').textContent).toBe('1');
        });
    });

});
