import { MageKnightGame } from './game';
import i18n from './i18n/index';
import { ErrorHandler } from './errorHandler';
import { initErrorBoundary } from './errorBoundary';
import { showLoadingError } from './loadingError';
import { registerServiceWorker } from './swUpdate';

/**
 * Handles dynamic import errors (common after new deployments due to hash mismatch)
 */
const handleImportError = (error: any) => {
    console.error('Dynamic import failed:', error);
    // If it's a fetch error for a chunk, it might be due to a new deployment
    if (error.message?.includes('Failed to fetch dynamically imported module') || error.message?.includes('chunk')) {
        const lastReload = localStorage.getItem('mk_last_import_reload');
        const now = Date.now();
        // Only auto-reload once every 30 seconds to avoid loops
        if (!lastReload || now - parseInt(lastReload) > 30000) {
            localStorage.setItem('mk_last_import_reload', now.toString());
            console.warn('Chunk mismatch detected, reloading page...');
            window.location.reload();
            return;
        }
    }
    throw error;
};

// Import all CSS for Vite bundling
// Design tokens (single source of truth)
import '../css/tokens.css';
// Base styles & reset
import '../css/reset.css';
import '../css/hud.css';
import '../css/cards.css';
import '../css/modals.css';
import '../css/tooltips.css';
import '../css/loading.css';
import '../css/tutorial.css';
import '../css/effects.css';
import '../css/mobile.css';
import '../css/icons.css';
import '../css/floating-text.css';
import '../css/rewards.css';
// Board-game look last: it overrides the older dark theme.
import '../css/boardgame.css';
// Layout last: positions the windows of the board-game look.
import '../css/layout.css';

// Expose i18n globally for easy access
(window as any).i18n = i18n;

// Initialize global error handler early
let errorHandler: ErrorHandler | null = null;

/**
 * Update loading screen progress
 */
const updateLoading = (progress: number, status: string): void => {
    const progressBar = document.getElementById('loading-progress');
    const statusText = document.getElementById('loading-status');
    if (progressBar) progressBar.style.width = `${progress}%`;
    if (statusText) statusText.textContent = status;
};

/**
 * Hide loading screen with smooth transition
 */
const hideLoadingScreen = (): void => {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
        loadingScreen.classList.add('hidden');
        // Remove from DOM after transition
        setTimeout(() => {
            loadingScreen.remove();
        }, 600);
    }
};

/**
 * Robust initialization for Mage Knight.
 * Uses a global guard and state check to ensure only one instance runs.
 */
const startMageKnight = async (): Promise<void> => {
    // Initialize global error boundary FIRST
    initErrorBoundary({
        enableAutoRecovery: true,
        showReportButton: true,
        maxErrorsPerSession: 10
    });

    // Global singleton guard (synchronous check)
    if ((window as any).game || (window as any).mk_initializing) {
        console.warn('Mage Knight already initialized or initializing. Skipping.');
        return;
    }
    (window as any).mk_initializing = true;

    console.log('Starting Mage Knight...');

    try {
        updateLoading(20, 'Lade Spielressourcen...');
        await new Promise((r) => setTimeout(r, 100)); // Allow UI update

        updateLoading(40, 'Initialisiere Spielwelt...');
        await new Promise((r) => setTimeout(r, 100));

        const game = new MageKnightGame();
        (window as any).game = game;
        delete (window as any).mk_initializing;

        updateLoading(70, 'Lade Karten...');
        await new Promise((r) => setTimeout(r, 150));

        updateLoading(90, 'Bereite HUD vor...');
        await new Promise((r) => setTimeout(r, 100));

        console.log('Game initialized successfully!');

        // Initialize error handler with game reference
        errorHandler = new ErrorHandler((window as any).game);
        (window as any).errorHandler = errorHandler;

        updateLoading(100, 'Fertig!');
        await new Promise((r) => setTimeout(r, 300));

        hideLoadingScreen();
    } catch (error) {
        console.error('Failed to initialize game:', error);
        updateLoading(0, 'Fehler beim Laden!');
        showLoadingError(error);
    }
};

// Handle both normal loading and deferred/module loading
if (document.readyState === 'loading') {
    window.addEventListener(
        'load',
        () => {
            if ('requestIdleCallback' in window) {
                (window as any).requestIdleCallback(() => startMageKnight(), { timeout: 2000 });
            } else {
                setTimeout(startMageKnight, 100);
            }
        },
        { once: true }
    );
} else {
    // Use requestIdleCallback to ensure DOM is fully ready and painted if readyState is already 'complete'
    if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => startMageKnight(), { timeout: 2000 });
    } else {
        requestAnimationFrame(startMageKnight); // mismatch types if proper requestAnimationFrame typing used, calling direct
    }
}

// Offline cache; after a deploy the page reloads once onto the new version.
if ((import.meta as any).env?.PROD) registerServiceWorker();
