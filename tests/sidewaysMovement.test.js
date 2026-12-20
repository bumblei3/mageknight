import { describe, it, expect, vi } from 'vitest';
import { ActionManager } from '../js/game/ActionManager.js';

describe('sideways for movement', () => {
    function setup(effect) {
        const am = Object.create(ActionManager.prototype);
        am.history = [];
        am.saveCheckpoint = vi.fn();
        am.updateUndoUI = vi.fn();
        am.enterMovementMode = vi.fn();
        am.game = { combat: null, hero: { playCardSideways: vi.fn(() => ({ card: { name: 'Promise' }, effect })) } };
        return am;
    }

    it('starts movement mode, so the next hex click walks', () => {
        const am = setup({ movement: 1 });
        expect(am.playCardSideways(0, 'movement')).toBeTruthy();
        expect(am.enterMovementMode).toHaveBeenCalled();
    });

    it('does not for other sideways effects', () => {
        const am = setup({ influence: 1 });
        am.playCardSideways(0, 'influence');
        expect(am.enterMovementMode).not.toHaveBeenCalled();
    });
});
