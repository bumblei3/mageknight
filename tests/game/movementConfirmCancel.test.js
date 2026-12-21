/**
 * Movement confirm/cancel semantics.
 *
 * The action bar shows "Bewegung bestätigen" (Enter) and "Abbrechen" (Esc)
 * during movement mode, but game.confirmMovement / game.cancelMovement did
 * not exist - both buttons were silent no-ops and movement mode could never
 * be ended via the button (only by spending all MP, combat, or Esc in the
 * keyboard handler). Confirm finalizes the steps taken this movement
 * sequence; Cancel restores position/MP from the snapshot taken when
 * movement mode was entered.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ActionManager } from '../../js/game/ActionManager.js';
import { setLanguage } from '../../js/i18n/index.js';

function axialDistance(a, b) {
    const dq = b.q - a.q;
    const dr = b.r - a.r;
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

function makeGame() {
    const game = {
        movementMode: false,
        gameState: 'playing',
        combat: null,
        enemies: [],
        hero: {
            position: { q: 0, r: 0 },
            displayPosition: { q: 0, r: 0 },
            movementPoints: 4,
            hasSkill: vi.fn().mockReturnValue(false),
            getState: function () {
                return { position: { ...this.position }, movementPoints: this.movementPoints };
            }
        },
        manaSource: { getState: () => ({}) },
        hexGrid: {
            distance: (q1, r1, q2, r2) => axialDistance({ q: q1, r: r1 }, { q: q2, r: r2 }),
            getMovementCost: vi.fn().mockReturnValue(2),
            getHex: vi.fn().mockReturnValue({ terrain: 'plains', revealed: true }),
            getNeighbors: vi.fn().mockReturnValue([]),
            getReachableHexes: vi.fn().mockReturnValue([]),
            highlightHexes: vi.fn(),
            clearHighlights: vi.fn(),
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
        checkAndShowAchievements: vi.fn()
    };
    return game;
}

describe('movement confirm/cancel', () => {
    beforeEach(() => setLanguage('de'));

    it('confirmMovement exits movement mode and keeps the moved position', async () => {
        const game = makeGame();
        const am = new ActionManager(game);
        game.actionManager = am;
        game.confirmMovement = () => am.confirmMovement();
        game.cancelMovement = () => am.cancelMovement();

        am.enterMovementMode();
        expect(game.movementMode).toBe(true);
        await am.moveHero(1, 0);
        expect(game.hero.position).toEqual({ q: 1, r: 0 });
        expect(game.hero.movementPoints).toBe(2);

        am.confirmMovement();

        expect(game.movementMode).toBe(false);
        expect(game.hero.position).toEqual({ q: 1, r: 0 });
        expect(game.hero.movementPoints).toBe(2);
    });

    it('cancelMovement restores position and movement points from movement start', async () => {
        const game = makeGame();
        game.hero.movementPoints = 6;
        const am = new ActionManager(game);

        am.enterMovementMode();
        await am.moveHero(1, 0);
        await am.moveHero(1, -1);
        expect(game.hero.position).toEqual({ q: 1, r: -1 });
        expect(game.hero.movementPoints).toBe(2);

        am.cancelMovement();

        expect(game.movementMode).toBe(false);
        expect(game.hero.position).toEqual({ q: 0, r: 0 });
        expect(game.hero.displayPosition).toEqual({ q: 0, r: 0 });
        expect(game.hero.movementPoints).toBe(6);
    });

    it('snapshot is taken once per movement sequence, not per re-entry', async () => {
        const game = makeGame();
        game.hero.movementPoints = 6;
        const am = new ActionManager(game);

        am.enterMovementMode();
        await am.moveHero(1, 0);
        // Playing another movement card re-enters movement mode mid-sequence.
        am.enterMovementMode();
        await am.moveHero(1, -1);

        am.cancelMovement();
        expect(game.hero.position).toEqual({ q: 0, r: 0 });
        expect(game.hero.movementPoints).toBe(6);
    });

    it('confirmMovement is a no-op when not in movement mode', () => {
        const game = makeGame();
        const am = new ActionManager(game);

        am.confirmMovement();

        expect(game.movementMode).toBe(false);
        expect(game.hero.position).toEqual({ q: 0, r: 0 });
        expect(game.hero.movementPoints).toBe(4);
    });
});
