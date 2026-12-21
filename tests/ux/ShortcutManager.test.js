/**
 * Tests for ShortcutManager
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ShortcutManager } from '../../js/game/ShortcutManager.js';

describe('ShortcutManager', () => {
    let shortcutManager;

    beforeEach(() => {
        // Mock localStorage
        global.localStorage = {
            store: {},
            getItem(key) { return this.store[key] || null; },
            setItem(key, value) { this.store[key] = value.toString(); },
            clear() { this.store = {}; }
        };
        shortcutManager = new ShortcutManager();
    });

    describe('Loading & Saving', () => {
        it('should load default bindings when no storage exists', () => {
            expect(shortcutManager.bindings['END_TURN'].key).toBe(' ');
            expect(shortcutManager.bindings['MANA_PANEL'].key).toBe('m');
        });

        it('should save custom bindings to localStorage', () => {
            shortcutManager.updateBinding('END_TURN', 'Enter');

            const saved = JSON.parse(global.localStorage.getItem('mk_shortcuts'));
            expect(saved['END_TURN']).toBe('Enter');
        });

        it('should load custom bindings from localStorage', () => {
            global.localStorage.setItem('mk_shortcuts', JSON.stringify({
                'END_TURN': 'Enter'
            }));

            const newManager = new ShortcutManager();
            expect(newManager.bindings['END_TURN'].key).toBe('Enter');
            // Should still have other defaults
            expect(newManager.bindings['MANA_PANEL'].key).toBe('m');
        });

        it('should handle corrupted localStorage gracefully', () => {
            global.localStorage.setItem('mk_shortcuts', 'INVALID JSON');

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            const newManager = new ShortcutManager();

            // Should fall back to defaults
            expect(newManager.bindings['END_TURN'].key).toBe(' ');
            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });
    });

    describe('Action Resolution', () => {
        it('should resolve actions from keys case-insensitively', () => {
            expect(shortcutManager.getAction({ key: 'm' })).toBe('MANA_PANEL');
            expect(shortcutManager.getAction({ key: 'M' })).toBe('MANA_PANEL');
        });

        it('should handle Space key variations', () => {
            expect(shortcutManager.getAction({ key: ' ' })).toBe('END_TURN');
            expect(shortcutManager.getAction({ key: 'Spacebar' })).toBe('END_TURN');
        });

        it('should return null for unbound keys', () => {
            expect(shortcutManager.getAction({ key: 'z' })).toBeNull();
        });

        it('should resolve updated keys', () => {
            shortcutManager.updateBinding('MANA_PANEL', 'x');
            expect(shortcutManager.getAction({ key: 'x' })).toBe('MANA_PANEL');
            expect(shortcutManager.getAction({ key: 'm' })).toBeNull();
        });
    });

    describe('Management', () => {
        it('should reset to defaults', () => {
            shortcutManager.updateBinding('MANA_PANEL', 'z');
            expect(shortcutManager.bindings['MANA_PANEL'].key).toBe('z');

            shortcutManager.resetDefaults();
            expect(shortcutManager.bindings['MANA_PANEL'].key).toBe('m');

            // Check persistence of reset
            const saved = JSON.parse(global.localStorage.getItem('mk_shortcuts'));
            expect(saved['MANA_PANEL']).toBe('m');
        });

        it('should return true when updating valid action', () => {
            expect(shortcutManager.updateBinding('MANA_PANEL', 'x')).toBe(true);
        });

        it('should return false when updating invalid action', () => {
            expect(shortcutManager.updateBinding('INVALID_ACTION', 'x')).toBe(false);
        });
    });
});
