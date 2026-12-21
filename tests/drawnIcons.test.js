import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MANA_GEM_SVG, inlineIcon, enemyTokenImg, heroTokenUrl, applyDrawnIcons } from '../js/ui/components/drawnIcons.js';

describe('drawn HUD icons', () => {
    beforeEach(() => { document.body.innerHTML = ''; });

    it('has a mana crystal and inline card symbols', () => {
        expect(MANA_GEM_SVG).toMatch(/^<svg class="mana-gem"/);
        expect(inlineIcon('block')).toMatch(/mk-inline-icon.*<svg/);
        expect(inlineIcon('nope')).toBe('');
    });

    it('gives no token image where the browser cannot draw (caller keeps the emoji)', () => {
        expect(enemyTokenImg({ type: 'orc', name: 'Ork' })).toBe('');
    });

    it('fills [data-icon] placeholders once', () => {
        document.body.innerHTML = '<span data-icon="movement">👣</span><span data-icon="unknown">x</span>';
        applyDrawnIcons();
        const [boot, other] = document.querySelectorAll('[data-icon]');
        expect(boot.querySelector('svg')).not.toBeNull();
        expect(boot.textContent).not.toContain('👣');
        expect(other.textContent).toBe('x');
        applyDrawnIcons();
        expect(boot.querySelectorAll('svg').length).toBe(1);
    });

    it('draws the hero portrait as the map token, cached per size', () => {
        const calls = [];
        const ctx = new Proxy({}, {
            get: (_t, k) => (typeof k === 'string' && k !== 'then'
                ? (...a) => { calls.push(k); return ctx; }
                : undefined),
            set: () => true
        });
        const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
        const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,HERO');
        expect(heroTokenUrl(40)).toBe('data:image/png;base64,HERO');
        expect(calls).toContain('arc');
        expect(heroTokenUrl(40)).toBe('data:image/png;base64,HERO');
        expect(toDataURL).toHaveBeenCalledTimes(1);
        getContext.mockRestore();
        toDataURL.mockRestore();
    });

    it('gives no hero token where the browser cannot draw (caller keeps the portrait)', () => {
        expect(heroTokenUrl(30)).toBe('');
    });
});
