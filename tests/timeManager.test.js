import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TimeManager } from '../js/timeManager.ts';
import { eventBus } from '../js/eventBus.ts';
import { store, ACTIONS } from '../js/store.ts';
import { GAME_EVENTS } from '../js/constants.ts';

describe('TimeManager (round counter, always day)', () => {
    let timeManager;

    beforeEach(() => {
        eventBus.clear();
        timeManager = new TimeManager();
    });

    it('starts in round 1', () => {
        expect(timeManager.getState()).toEqual({ round: 1 });
    });

    it('advanceRound counts up and returns the new round', () => {
        expect(timeManager.advanceRound()).toBe(2);
        expect(timeManager.advanceRound()).toBe(3);
        expect(timeManager.getState().round).toBe(3);
    });

    it('tells listeners, the event bus and the store about a new round', () => {
        const listener = vi.fn();
        const emit = vi.spyOn(eventBus, 'emit');
        const dispatch = vi.spyOn(store, 'dispatch');
        timeManager.addListener(listener);

        timeManager.advanceRound();

        expect(listener).toHaveBeenCalledWith({ round: 2 });
        expect(emit).toHaveBeenCalledWith(GAME_EVENTS.TIME_CHANGED, { round: 2 });
        expect(dispatch).toHaveBeenCalledWith(ACTIONS.SET_GAME_ROUND, 2);
        emit.mockRestore();
        dispatch.mockRestore();
    });

    describe('loadState', () => {
        it('keeps a valid round and notifies listeners', () => {
            const listener = vi.fn();
            timeManager.addListener(listener);
            timeManager.loadState({ round: 7 });
            expect(timeManager.getState().round).toBe(7);
            expect(listener).toHaveBeenCalledWith({ round: 7 });
        });

        it('ignores the timeOfDay of an old save', () => {
            timeManager.loadState({ round: 3, timeOfDay: 'night' });
            expect(timeManager.getState()).toEqual({ round: 3 });
        });

        it.each([
            ['a missing round', {}],
            ['a string', { round: 'abc' }],
            ['a negative round', { round: -3 }],
            ['zero', { round: 0 }],
            ['no state at all', undefined]
        ])('falls back to round 1 for %s', (_label, state) => {
            timeManager.advanceRound();
            timeManager.loadState(state);
            expect(timeManager.getState().round).toBe(1);
        });
    });
});
