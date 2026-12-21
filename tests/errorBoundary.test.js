import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { initErrorBoundary, handleError, resetErrorBoundaryForTests } from '../js/errorBoundary.ts';

describe('errorBoundary', () => {
    let game;

    beforeEach(() => {
        resetErrorBoundaryForTests();
        document.body.innerHTML = '';
        vi.spyOn(console, 'error').mockImplementation(() => {});
        game = {
            showToast: vi.fn(),
            addLog: vi.fn(),
            render: vi.fn(),
            updateStats: vi.fn(),
            combat: { phase: 'block' },
            combatOrchestrator: { reset: vi.fn() },
            movementMode: true,
            actionManager: { exitMovementMode: vi.fn() }
        };
        window.game = game;
    });

    afterEach(() => {
        delete window.game;
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    const dialog = () => document.getElementById('mk-crash-dialog');

    it('tells the player with a toast and a log line', () => {
        handleError(new Error('minor glitch'), 'uncaught');
        expect(game.showToast).toHaveBeenCalledWith(expect.any(String), 'error');
        expect(game.addLog).toHaveBeenCalledWith('Fehler: minor glitch', 'error');
        expect(dialog()).toBeNull();
    });

    it('shows the crash dialog for a critical error, only once', () => {
        handleError(new Error("Cannot read properties of null (reading 'x')"), 'uncaught');
        handleError(new Error('undefined is not a function'), 'uncaught');
        expect(document.querySelectorAll('#mk-crash-dialog')).toHaveLength(1);
        expect(dialog().querySelector('#crash-message').textContent).toContain('Cannot read properties of null');
    });

    it('shows the crash dialog after more than three minor errors', () => {
        for (let i = 0; i < 3; i++) handleError(new Error(`minor ${i}`), 'uncaught');
        expect(dialog()).toBeNull();
        handleError(new Error('minor 4'), 'uncaught');
        expect(dialog()).not.toBeNull();
    });

    it('escapes the error message', () => {
        handleError(new Error('undefined is not a function <img src=x onerror=alert(1)>'), 'uncaught');
        expect(dialog().querySelector('img')).toBeNull();
    });

    it('never shows the dialog for a network error in a promise', () => {
        for (let i = 0; i < 5; i++) handleError(new Error('NetworkError when fetching'), 'unhandledrejection');
        expect(dialog()).toBeNull();
    });

    it('goes quiet after ten errors', () => {
        for (let i = 0; i < 12; i++) handleError(new Error(`e${i}`), 'promise');
        expect(game.addLog).toHaveBeenCalledTimes(10);
    });

    it('reloads once for a stale chunk instead of a dialog', () => {
        vi.useFakeTimers();
        localStorage.removeItem('mk_last_import_reload');
        handleError(new Error('Failed to fetch dynamically imported module: /x.js'), 'unhandledrejection');
        expect(localStorage.getItem('mk_last_import_reload')).not.toBeNull();
        expect(game.addLog).not.toHaveBeenCalled();
        expect(dialog()).toBeNull();
    });

    it('"Weiterspielen" leaves combat and movement mode and closes the dialog', () => {
        handleError(new Error('undefined is not a function'), 'uncaught');
        dialog().querySelector('#crash-soft-reset').click();
        expect(dialog()).toBeNull();
        expect(game.combat).toBeNull();
        expect(game.combatOrchestrator.reset).toHaveBeenCalled();
        expect(game.actionManager.exitMovementMode).toHaveBeenCalled();
        expect(game.render).toHaveBeenCalled();

        // The dialog can come back after a reset.
        handleError(new Error('undefined is not a function'), 'uncaught');
        expect(dialog()).not.toBeNull();
    });

    it('"Fehlerbericht kopieren" puts message and stack on the clipboard', async () => {
        const writeText = vi.fn(() => Promise.resolve());
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        handleError(new Error('undefined is not a function'), 'uncaught');
        dialog().querySelector('#crash-report').click();
        await Promise.resolve();
        expect(writeText.mock.calls[0][0]).toContain('Error (uncaught): undefined is not a function');
        expect(game.showToast).toHaveBeenCalledWith('Fehlerbericht in Zwischenablage kopiert', 'success');
    });

    it('installs the window listeners only once', () => {
        const add = vi.spyOn(window, 'addEventListener');
        initErrorBoundary();
        initErrorBoundary();
        expect(add.mock.calls.filter(([t]) => t === 'error')).toHaveLength(1);
        window.dispatchEvent(new ErrorEvent('error', { error: new Error('from window') }));
        expect(game.addLog).toHaveBeenCalledWith('Fehler: from window', 'error');
    });
});
