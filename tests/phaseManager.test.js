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
        it('delegates to turnManager and logs (no stats, no autosave)', () => {
            pm.endTurn();
            expect(game.turnManager.endTurn).toHaveBeenCalledOnce();
            expect(game.addLog).toHaveBeenCalledWith(expect.stringMatching(/^(Zug beendet\.|Turn ended\.)$/), 'info');
            expect(game.saveGame).not.toHaveBeenCalled();
        });

        it('does nothing when gameState is not playing/combat', () => {
            game.gameState = 'gameover';
            pm.endTurn();
            expect(game.turnManager.endTurn).not.toHaveBeenCalled();
            expect(game.saveGame).not.toHaveBeenCalled();
        });

        it('skips turnManager when absent', () => {
            game.turnManager = null;
            expect(() => pm.endTurn()).not.toThrow();
            expect(game.addLog).toHaveBeenCalledWith(expect.stringMatching(/^(Zug beendet\.|Turn ended\.)$/), 'info');
        });

        it('works in combat state', () => {
            game.gameState = 'combat';
            pm.endTurn();
            expect(game.turnManager.endTurn).toHaveBeenCalledOnce();
        });
    });

    describe('updatePhaseIndicator', () => {
        it('updates combat phase text and hint', () => {
            game.combat = { phase: 'block' };
            document.body.innerHTML = '<div class="phase-text"></div><div id="phase-hint"></div>';
            pm.updatePhaseIndicator();
            expect(document.querySelector('.phase-text').textContent).toMatch(/^(Blocken|Block)$/);
            expect(document.querySelector('#phase-hint').textContent).toContain('blaue');
        });

        it('updates movement phase when in movement mode', () => {
            game.movementMode = true;
            document.body.innerHTML = '<div class="phase-text"></div><div id="phase-hint"></div>';
            pm.updatePhaseIndicator();
            expect(document.querySelector('.phase-text').textContent).toBe('Bewegung');
            expect(document.querySelector('#phase-hint').textContent).toContain('5 Punkte');
        });

        it('updates exploration phase and the turn number', () => {
            game.turnManager.turnNumber = 2; // two turns ended: this is turn 3
            document.body.innerHTML = '<div class="phase-text"></div><div id="phase-hint"></div><span id="turn-number"></span>';
            pm.updatePhaseIndicator();
            expect(document.querySelector('.phase-text').textContent).toMatch(/^(Dein Zug|Your turn)$/);
            expect(document.getElementById('turn-number').textContent).toBe('3');
        });

        it('shows turn 1 before any turn has ended', () => {
            game.turnManager = undefined;
            document.body.innerHTML = '<span id="turn-number"></span>';
            pm.updateTurnUI();
            expect(document.getElementById('turn-number').textContent).toBe('1');
        });

        it('returns early when phase elements missing (no throw)', () => {
            document.body.innerHTML = '';
            expect(() => pm.updatePhaseIndicator()).not.toThrow();
        });
    });

});
