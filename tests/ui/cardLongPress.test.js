/**
 * Long press on a hand card opens the preview. Lifting the finger must not
 * also click: the preview's "Basis spielen" can sit right under it.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createCard } from '../../js/ui/components/Card';

function touch(type, el) {
    const ev = new Event(type, { bubbles: true, cancelable: true });
    ev.touches = [{ clientX: 10, clientY: 10 }];
    el.dispatchEvent(ev);
    return ev;
}

describe('hand card long press', () => {
    afterEach(() => vi.useRealTimers());

    const card = { id: 'rage', name: 'Rage', color: 'red', type: 'action', basicEffect: { attack: 2 } };

    it('opens the preview and cancels the click of the lift', () => {
        vi.useFakeTimers();
        const onPreview = vi.fn();
        const el = createCard({ card, onPreview, onClick: vi.fn() });
        touch('touchstart', el);
        vi.advanceTimersByTime(600);
        expect(onPreview).toHaveBeenCalledTimes(1);
        expect(touch('touchend', el).defaultPrevented).toBe(true);
    });

    it('leaves a short tap alone', () => {
        vi.useFakeTimers();
        const onPreview = vi.fn();
        const el = createCard({ card, onPreview, onClick: vi.fn() });
        touch('touchstart', el);
        vi.advanceTimersByTime(200);
        expect(touch('touchend', el).defaultPrevented).toBe(false);
        vi.advanceTimersByTime(600);
        expect(onPreview).not.toHaveBeenCalled();
    });
});
