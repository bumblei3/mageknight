/**
 * CombatOrchestrator.reset() — the crash-recovery entry point.
 *
 * js/errorBoundary.ts attemptSoftReset() calls
 * `game.combatOrchestrator?.reset?.()` after a crash. The method did not
 * exist, so recovery silently left gameState='combat', the stale combat
 * panel, and banked per-fight accumulators behind (soft-lock).
 */
import { describe, it, expect, vi } from 'vitest';
import { CombatOrchestrator } from '../../js/game/CombatOrchestrator.js';

function makeGame() {
    return {
        combat: { phase: 'block', enemies: [{}] },
        gameState: 'combat',
        hero: { position: { q: 0, r: 0 } },
        ui: { hideCombatPanel: vi.fn() },
        actionBarManager: { render: vi.fn() },
        updateStats: vi.fn(),
        updatePhaseIndicator: vi.fn(),
        render: vi.fn(),
        addLog: vi.fn(),
    };
}

describe('CombatOrchestrator.reset (crash recovery)', () => {
    it('clears combat, restores playing state, hides panel, resets accumulators', () => {
        const game = makeGame();
        const orchestrator = new CombatOrchestrator(game);
        orchestrator.pendingFameGained = 5;
        orchestrator.combatAttackTotal = 9;

        orchestrator.reset();

        expect(game.combat).toBeNull();
        expect(game.gameState).toBe('playing');
        expect(game.ui.hideCombatPanel).toHaveBeenCalledTimes(1);
        expect(orchestrator.pendingFameGained).toBe(0);
        expect(orchestrator.combatAttackTotal).toBe(0);
    });

    it('is safe to call when no combat is active', () => {
        const game = makeGame();
        game.combat = null;
        game.gameState = 'playing';
        const orchestrator = new CombatOrchestrator(game);

        expect(() => orchestrator.reset()).not.toThrow();
        expect(game.gameState).toBe('playing');
    });
});
