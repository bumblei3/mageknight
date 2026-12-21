import { describe, it, expect, vi } from 'vitest';
import { tutorialAllows, tutorialCardUsable, tutorialLockMessage, tutorialBlocksCard } from '../js/tutorial/cardLock.js';
import { buildGuidedSteps } from '../js/tutorial/tutorialSteps.js';

const card = (id, name = id) => ({ id, name });
const gameIn = (stepId, hand = []) => {
    const step = buildGuidedSteps().find((s) => s.id === stepId);
    return {
        hero: { hand },
        tutorial: { isRunning: () => true, currentAllow: () => step.allow ?? null },
        showToast: vi.fn(),
        sound: { error: vi.fn() },
    };
};

describe('tutorial card lock', () => {
    it('play_march lets only March be played, nothing sideways', () => {
        const g = gameIn('play_march', [card('march', 'March'), card('rage', 'Rage')]);
        expect(tutorialAllows(g, card('march'), 'play')).toBe(true);
        expect(tutorialAllows(g, card('rage'), 'play')).toBe(false);
        expect(tutorialAllows(g, card('promise'), 'sideways')).toBe(false);
        expect(tutorialLockMessage(g)).toMatch(/March/);
    });

    it('sideways allows Promise sideways only', () => {
        const g = gameIn('sideways', [card('promise', 'Promise')]);
        expect(tutorialAllows(g, card('promise'), 'sideways')).toBe(true);
        expect(tutorialAllows(g, card('promise'), 'play')).toBe(false);
        expect(tutorialAllows(g, card('rage'), 'sideways')).toBe(false);
        expect(tutorialLockMessage(g)).toMatch(/Promise/);
    });

    it('attack: Rage, and spare cards sideways', () => {
        const g = gameIn('attack');
        expect(tutorialAllows(g, card('rage'), 'play')).toBe(true);
        expect(tutorialAllows(g, card('tranquility'), 'sideways')).toBe(true);
        expect(tutorialAllows(g, card('tranquility'), 'play')).toBe(false);
    });

    it('info and walking steps lock every card', () => {
        expect(tutorialCardUsable(gameIn('welcome'), card('march'))).toBe(false);
        expect(tutorialLockMessage(gameIn('hand'))).toMatch(/Weiter|Next/);
        expect(tutorialCardUsable(gameIn('end_turn'), card('rage'))).toBe(false);
    });

    it('explore lets movement cards and anything sideways through', () => {
        const g = gameIn('explore');
        expect(tutorialAllows(g, card('swiftness'), 'play')).toBe(true);
        expect(tutorialAllows(g, card('rage'), 'sideways')).toBe(true);
    });

    it('is free in the last steps and when no tutorial runs', () => {
        expect(tutorialAllows(gameIn('strong'), card('rage'), 'play')).toBe(true);
        const free = { tutorial: { isRunning: () => false } };
        expect(tutorialAllows(free, card('rage'), 'play')).toBe(true);
        expect(tutorialAllows({}, card('rage'), 'sideways')).toBe(true);
    });

    it('a blocked play says what is due', () => {
        const g = gameIn('block', [card('determination', 'Determination')]);
        expect(tutorialBlocksCard(g, card('rage'), 'sideways')).toBe(true);
        expect(g.showToast).toHaveBeenCalledWith(expect.stringMatching(/Determination/), 'info');
        expect(tutorialBlocksCard(g, card('determination'), 'play')).toBe(false);
    });
});

describe('movement hint during the tutorial', () => {
    it('names what is due instead of "play any card"', async () => {
        const { InteractionController } = await import('../js/interactionController.js');
        const g = gameIn('end_turn');
        Object.assign(g, {
            combat: null, movementMode: false,
            hero: { position: { q: 1, r: -1 }, hand: [] },
            timeManager: { getState: () => ({ round: 1 }) },
            hexGrid: { distance: () => 1, getMovementCost: () => 2 },
        });
        const ic = Object.create(InteractionController.prototype);
        ic.game = g;
        ic.explainNoMovement(2, -2);
        const text = g.showToast.mock.calls[0][0];
        expect(text).toMatch(/2/);
        expect(text).not.toMatch(/seitlich \(\+1\)|sideways \(\+1\)/);
        expect(text).toMatch(/Kasten|box/);
    });
});
