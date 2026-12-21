
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TooltipManager } from '../js/ui/TooltipManager.js';
import { NotificationManager } from '../js/ui/NotificationManager.js';
import { setLanguage, getLanguage } from '../js/i18n/index.ts';

// Mock UI elements
const mockElements = {
    gameLog: document.createElement('div')
};

// Mock i18n global just in case, though imports should handle it if setup correctly. 
// Assuming t is working or we rely on the implementation.

describe('Interactive Tooltips', () => {
    let tooltipManager;
    let notificationManager;

    beforeEach(() => {
        tooltipManager = new TooltipManager();
        notificationManager = new NotificationManager(mockElements, tooltipManager);
        mockElements.gameLog.innerHTML = '';
    });

    // The terms below are German; the jsdom default language is English.
    let prevLang;
    beforeEach(() => { prevLang = getLanguage(); setLanguage('de'); });
    afterEach(() => setLanguage(prevLang));

    it('should use the English term names in English', () => {
        setLanguage('en');
        const result = tooltipManager.injectKeywords('A Wound and some Armor, but no Wunde.');
        expect(result).toContain('data-term="wound">Wound</span>');
        expect(result).toContain('data-term="armor">Armor</span>');
        expect(result).toContain('no Wunde.');
    });

    it('should not wrap terms inside an earlier span', () => {
        const result = tooltipManager.injectKeywords('Block und Wunde');
        expect(result.match(/glossary-term/g)).toHaveLength(2);
    });

    it('should inject keywords into text', () => {
        const text = 'Das ist eine Wunde und Rüstung.';
        const result = tooltipManager.injectKeywords(text);

        // Check for wrapper spans
        expect(result).toContain('data-term="wound"');
        expect(result).toContain('data-term="armor"');
        expect(result).toContain('>Wunde</span>');
        expect(result).toContain('>Rüstung</span>');
    });

    it('should not inject keywords inside other tags (basic check)', () => {
        // Our regex is simple \b(term)\b so it shouldn't match parts of words, but naive replace might match inside attributes if careful.
        // Current implementation uses simple replacement.
        const text = 'Wunderbar';
        const result = tooltipManager.injectKeywords(text);
        expect(result).toBe('Wunderbar'); // "Wunde" shouldn't match "Wunderbar" due to \b
    });

    it('should integrate with NotificationManager', () => {
        notificationManager.addLog('Test Wunde Log');
        const entry = mockElements.gameLog.lastElementChild;
        const msg = entry.querySelector('.log-message');

        expect(msg.innerHTML).toContain('class="glossary-term"');
        expect(msg.innerHTML).toContain('data-term="wound"');
    });
});
