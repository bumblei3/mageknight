// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import AccessibilityManager from '../../js/ui/AccessibilityManager.js';

describe('AccessibilityManager (real DOM, jsdom)', () => {
    let mgr;

    beforeEach(() => {
        document.documentElement.removeAttribute('data-colorblind');
        document.documentElement.removeAttribute('data-high-contrast');
        document.documentElement.removeAttribute('data-large-text');
        document.documentElement.style.removeProperty('--animation-duration');
        localStorage.clear();
        mgr = new AccessibilityManager();
        mgr.init();
    });

    it('initializes with no colorblind mode (dataset.colorblind = "none")', () => {
        expect(document.documentElement.dataset.colorblind).toBe('none');
    });

    it('toggles reduced motion via animation-duration property', () => {
        localStorage.setItem('mk_accessibility', JSON.stringify({ reducedMotion: true }));
        const m2 = new AccessibilityManager();
        m2.init();
        expect(document.documentElement.style.getPropertyValue('--animation-duration')).toBe('0.01ms');
    });

    it('reflects high contrast in the dataset', () => {
        localStorage.setItem('mk_accessibility', JSON.stringify({ highContrast: true }));
        const m2 = new AccessibilityManager();
        m2.init();
        expect(document.documentElement.dataset.highContrast).toBe('true');
    });
});
