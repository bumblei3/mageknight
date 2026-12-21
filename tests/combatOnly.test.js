import { describe, it, expect, vi } from 'vitest';
import { isCombatOnlyEffect } from '../js/card/combatOnly.js';
import { InteractionController } from '../js/interactionController.js';
import { CombatOrchestrator } from '../js/game/CombatOrchestrator.js';

describe('isCombatOnlyEffect', () => {
    it('is true for pure attack or block effects', () => {
        expect(isCombatOnlyEffect({ type: 'attack', value: 2, attack: 2 })).toBe(true);
        expect(isCombatOnlyEffect({ block: 2 })).toBe(true);
        expect(isCombatOnlyEffect({ rangedAttack: 3, element: 'fire' })).toBe(true);
    });
    it('is false when the effect also does something outside a fight', () => {
        expect(isCombatOnlyEffect({ attack: 2, movement: 2 })).toBe(false);
        expect(isCombatOnlyEffect({ block: 3, healing: 1 })).toBe(false);
        expect(isCombatOnlyEffect({ movement: 2 })).toBe(false);
        expect(isCombatOnlyEffect({ healing: 1 })).toBe(false);
        expect(isCombatOnlyEffect({})).toBe(false);
        expect(isCombatOnlyEffect(null)).toBe(false);
    });
});

describe('outside a fight, an attack card is refused', () => {
    it('does not play the card and says why', () => {
        const playCard = vi.fn();
        const showToast = vi.fn();
        const card = { name: 'Rage', basicEffect: { attack: 2 }, strongEffect: { attack: 4 } };
        const game = {
            combat: null,
            hero: { hand: [card] },
            actionManager: { playCard },
            showToast,
            sound: { error: vi.fn() },
        };
        const ic = Object.create(InteractionController.prototype);
        ic.game = game;
        ic.finishCardPlay(0, false, false);
        expect(playCard).not.toHaveBeenCalled();
        expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/Rage/), 'warning');
    });
});

describe('tutorial: ending the fight with too little attack', () => {
    function setup(attackTotal, running = true, hand = [{ id: 'rage', basicEffect: { attack: 2 } }]) {
        const showToast = vi.fn();
        const game = {
            // isDefeated is a method on real enemies: it must not count as beaten.
            combat: { phase: 'attack', enemies: [{ armor: 3, isDefeated: () => false }], defeatedEnemies: [], enemy: { armor: 3, position: { q: 0, r: 0 } } },
            tutorial: { isRunning: () => running },
            hero: { getPainWeaveBonus: () => 0, hand },
            actionManager: { clearHistory: vi.fn() },
            showToast,
            sound: { error: vi.fn() },
        };
        const co = Object.create(CombatOrchestrator.prototype);
        co.game = game;
        co.combatAttackTotal = attackTotal;
        co.pendingDestroyEnemies = 0;
        return { co, game, showToast };
    }

    it('is refused with a hint while the tutorial runs', () => {
        const { co, game, showToast } = setup(1);
        co.executeAttackAction();
        expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/1/), 'warning');
        expect(game.actionManager.clearHistory).not.toHaveBeenCalled();
        expect(game.combat.phase).toBe('attack');
    });

    it('goes on when the attack is enough', () => {
        const { co, game, showToast } = setup(3);
        try { co.executeAttackAction(); } catch { /* the rest of the fight needs a full game */ }
        expect(showToast).not.toHaveBeenCalledWith(expect.stringMatching(/von|of/), 'warning');
        expect(game.actionManager.clearHistory).toHaveBeenCalled();
    });

    it('is not refused when the hand cannot make it any more (no dead end)', () => {
        const { co, game, showToast } = setup(1, true, []);
        try { co.executeAttackAction(); } catch { /* see above */ }
        expect(showToast).not.toHaveBeenCalledWith(expect.stringMatching(/von|of/), 'warning');
        expect(game.actionManager.clearHistory).toHaveBeenCalled();
    });

    it('is not refused outside the tutorial', () => {
        const { co, game } = setup(0, false);
        try { co.executeAttackAction(); } catch { /* see above */ }
        expect(game.actionManager.clearHistory).toHaveBeenCalled();
    });
});

describe('a neighbour clicked without movement', () => {
    function setup({ movementMode = false, combat = null, distance = 1, cost = 3 } = {}) {
        const showToast = vi.fn();
        const game = {
            movementMode, combat,
            hero: { position: { q: 0, r: 0 } },
            timeManager: { getState: () => ({ round: 1 }) },
            hexGrid: { distance: () => distance, getMovementCost: () => cost },
            showToast,
        };
        const ic = Object.create(InteractionController.prototype);
        ic.game = game;
        return { ic, showToast };
    }
    it('says how much movement is needed', () => {
        const { ic, showToast } = setup();
        ic.explainNoMovement(1, -1);
        expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/3/), 'info');
    });
    it('stays quiet for far hexes and impassable ones', () => {
        const far = setup({ distance: 2 });
        far.ic.explainNoMovement(2, -2);
        expect(far.showToast).not.toHaveBeenCalled();
        const wall = setup({ cost: 999 });
        wall.ic.explainNoMovement(1, -1);
        expect(wall.showToast).not.toHaveBeenCalled();
    });
});
