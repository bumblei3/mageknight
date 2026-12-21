import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PhaseManager } from '../js/game/PhaseManager.js';

function makeGame(overrides = {}) {
    return {
        gameState: 'playing',
        turnNumber: 1,
        turnManager: { endTurn: vi.fn() },
        statisticsManager: { increment: vi.fn() },
        checkAndShowAchievements: vi.fn(),
        addLog: vi.fn(),
        saveGame: vi.fn(),
        combat: null,
        movementMode: false,
        timeManager: null,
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

        it('updates exploration phase with day icon', () => {
            game.timeManager = { getState: () => ({ round: 1 }) };
            document.body.innerHTML = '<div class="phase-text"></div><div id="phase-hint"></div>';
            pm.updatePhaseIndicator();
            expect(document.querySelector('.phase-text').textContent).toMatch(/Dein Zug|Your turn/);
            expect(document.querySelector('.phase-text').textContent).toContain('☀️');
        });

        it('returns early when phase elements missing (no throw)', () => {
            document.body.innerHTML = '';
            expect(() => pm.updatePhaseIndicator()).not.toThrow();
        });
    });

    describe('setupTimeListener', () => {
        it('returns early without timeManager', () => {
            pm.setupTimeListener();
            expect(game.timeManager).toBeNull();
        });

        it('shows the new round and logs it once', () => {
            let listener;
            let round = 3;
            game.addLog = vi.fn();
            game.timeManager = {
                addListener: (cb) => { listener = cb; },
                getState: () => ({ round }),
            };
            document.body.innerHTML = '<div id="round-number"></div>';
            pm.setupTimeListener();

            round = 4;
            listener({ round: 4 });
            expect(document.getElementById('round-number').textContent).toBe('4');
            expect(game.addLog).toHaveBeenCalledTimes(1);
            expect(game.addLog.mock.calls[0][0]).toMatch(/4$/);

            // loadState() notifies with an unchanged round: no second log line
            listener({ round: 4 });
            expect(game.addLog).toHaveBeenCalledTimes(1);
        });
    });

    describe('updateTimeUI', () => {
        it('returns early without timeManager', () => {
            pm.updateTimeUI();
            expect(game.timeManager).toBeNull();
        });

        it('shows the round number', () => {
            game.timeManager = { getState: () => ({ round: 2 }) };
            document.body.innerHTML = '<div id="round-number"></div>';
            pm.updateTimeUI();
            expect(document.getElementById('round-number').textContent).toBe('2');
        });

    });
});
