import { describe, it, expect, beforeEach } from 'vitest';
import { MANA_GEM_SVG, inlineIcon, enemyTokenImg, applyDrawnIcons } from '../js/ui/components/drawnIcons.js';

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
});
