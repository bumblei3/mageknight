/**
 * ActionManager redo: undo must preserve the pre-undo state on a redo stack
 * so the undone action can be replayed. Previously undo popped and lost
 * the checkpoint, the redo button stayed permanently disabled, and
 * Ctrl+Y / Ctrl+Shift+Z did nothing anywhere in the live game.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ActionManager } from '../../js/game/ActionManager.js';
import { setLanguage } from '../../js/i18n/index.js';

function makeGame() {
    const hero = {
        position: { q: 0, r: 0 },
        displayPosition: { q: 0, r: 0 },
        movementPoints: 4,
        hasSkill: vi.fn().mockReturnValue(false),
        getState: function () {
            return { position: { ...this.position }, movementPoints: this.movementPoints };
        },
        loadState: function (state) {
            this.position = { ...state.position };
            this.displayPosition = { ...state.position };
            this.movementPoints = state.movementPoints;
        }
    };
    return {
        movementMode: false,
        gameState: 'playing',
        combat: null,
        enemies: [],
        hero,
        manaSource: { getState: () => ({}), loadState: vi.fn() },
        hexGrid: {
            distance: () => 1,
            getMovementCost: () => 2,
            getHex: () => ({ terrain: 'plains', revealed: true }),
            getNeighbors: () => [],
            getReachableHexes: () => [],
            highlightHexes: vi.fn(),
            clearSelection: vi.fn()
        },
        timeManager: { getState: () => ({ round: 1 }) },
        animator: null,
        statisticsManager: null,
        particleSystem: null,
        addLog: vi.fn(),
        showToast: vi.fn(),
        updateStats: vi.fn(),
        updatePhaseIndicator: vi.fn(),
        render: vi.fn(),
        renderHand: vi.fn(),
        renderMana: vi.fn(),
        checkAndShowAchievements: vi.fn()
    };
}

describe('ActionManager redo', () => {
    beforeEach(() => {
        setLanguage('de');
        document.body.innerHTML =
            '<button id="undo-btn"></button><button id="redo-btn"></button>';
    });

    it('redo replays an undone action', () => {
        const game = makeGame();
        const am = new ActionManager(game);

        am.saveCheckpoint();
        game.hero.position = { q: 1, r: 0 };
        game.hero.movementPoints = 2;

        am.undoLastAction();
        expect(game.hero.position).toEqual({ q: 0, r: 0 });
        expect(game.hero.movementPoints).toBe(4);

        am.redoLastAction();
        expect(game.hero.position).toEqual({ q: 1, r: 0 });
        expect(game.hero.movementPoints).toBe(2);
    });

    it('a new checkpoint after undo clears the redo stack', () => {
        const game = makeGame();
        const am = new ActionManager(game);

        am.saveCheckpoint();
        game.hero.position = { q: 1, r: 0 };
        am.undoLastAction();
        expect(game.hero.position).toEqual({ q: 0, r: 0 });

        // Diverge: new action from the restored state.
        am.saveCheckpoint();
        game.hero.position = { q: 0, r: 1 };
        am.redoLastAction();

        expect(game.hero.position).toEqual({ q: 0, r: 1 });
    });

    it('redo with empty stack is a no-op', () => {
        const game = makeGame();
        const am = new ActionManager(game);

        am.redoLastAction();

        expect(game.hero.position).toEqual({ q: 0, r: 0 });
        expect(game.hero.movementPoints).toBe(4);
    });

    it('updateUndoUI enables redo only when the redo stack is filled', () => {
        const game = makeGame();
        const am = new ActionManager(game);
        const redoBtn = document.getElementById('redo-btn');

        am.saveCheckpoint();
        am.updateUndoUI();
        expect(redoBtn.disabled).toBe(true);

        game.hero.position = { q: 1, r: 0 };
        am.undoLastAction();
        expect(redoBtn.disabled).toBe(false);

        am.redoLastAction();
        expect(redoBtn.disabled).toBe(true);
    });
});
