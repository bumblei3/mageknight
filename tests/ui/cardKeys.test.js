/**
 * Keys on a focused hand card: Enter plays, Shift+Enter plays strong,
 * Shift+Space opens the card window. Any other key must leave the card
 * alone: a catch-all branch played it on Escape, M, H and the like.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createCard, showCardPreview, hideCardPreview } from '../../js/ui/components/Card';

const card = { id: 'march', name: 'March', color: 'green', type: 'action', basicEffect: { movement: 2 }, strongEffect: { movement: 4 } };
const key = (el, k, opts = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...opts }));

describe('hand card keys', () => {
    afterEach(() => { hideCardPreview(); document.body.innerHTML = ''; });

    it('Enter plays basic, Shift+Enter plays strong, Shift+Space opens the window', () => {
        const onClick = vi.fn();
        const onPreview = vi.fn();
        const el = createCard({ card, onClick, onPreview });
        key(el, 'Enter');
        key(el, 'Enter', { shiftKey: true });
        key(el, ' ', { shiftKey: true });
        expect(onClick.mock.calls.map((c) => c[1])).toEqual([false, true]);
        expect(onPreview).toHaveBeenCalledTimes(1);
    });

    it('other keys do not play the card', () => {
        const onClick = vi.fn();
        const el = createCard({ card, onClick, onPreview: vi.fn() });
        for (const k of ['Escape', 'm', 'h', 't', '1', 'ArrowLeft']) key(el, k);
        expect(onClick).not.toHaveBeenCalled();
    });

    it('Tab neither plays the card nor is blocked (focus moves on)', () => {
        const onClick = vi.fn();
        const el = createCard({ card, onClick, onPreview: vi.fn() });
        const ev = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
        expect(onClick).not.toHaveBeenCalled();
    });

    it('Escape in the card window closes only the window', () => {
        const other = vi.fn();
        document.addEventListener('keydown', other);
        showCardPreview({ card, onPlay: vi.fn() });
        expect(document.querySelector('.mk-card-preview')).not.toBeNull();
        key(document.body, 'Escape');
        expect(document.querySelector('.mk-card-preview')).toBeNull();
        expect(other).not.toHaveBeenCalled();
        document.removeEventListener('keydown', other);
    });
});
