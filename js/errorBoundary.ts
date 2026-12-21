/**
 * Global error boundary: catches uncaught errors and rejected promises,
 * tells the player (toast + game log) and, for errors the game cannot shrug
 * off, shows a crash dialog with reload / continue / copy report.
 */

interface ErrorEntry {
    message: string;
    stack?: string;
    type: string;
    timestamp: number;
}

/** After this many errors in one session only the console hears about them. */
const MAX_ERRORS_PER_SESSION = 10;
/** Errors that leave the game in a broken state: offer the crash dialog. */
const CRITICAL = [/cannot read propert/i, /undefined is not a function/i, /malformed/i, /out of memory/i];

const errorLog: ErrorEntry[] = [];
let errorCount = 0;
let dialogShown = false;
let installed = false;

const game = (): any => (window as any).game;

/** Installs the global listeners once; later calls do nothing. */
export function initErrorBoundary(): void {
    if (installed) return;
    installed = true;

    window.addEventListener('unhandledrejection', (event) => {
        const error = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
        handleError(error, 'unhandledrejection');
        event.preventDefault();
    });

    window.addEventListener('error', (event) => {
        const error = event.error instanceof Error ? event.error : new Error(event.message);
        handleError(error, 'uncaught');
    });
}

export function handleError(error: Error, type: string): void {
    if (errorCount >= MAX_ERRORS_PER_SESSION) {
        console.error('[ErrorBoundary] Too many errors, suppressing:', error);
        return;
    }
    errorCount++;

    const entry: ErrorEntry = { message: error.message, stack: error.stack, type, timestamp: Date.now() };
    errorLog.push(entry);
    console.error('[ErrorBoundary] Caught error:', entry);

    // A stale chunk after a deploy: reload once (at most every 30 s).
    if (/Failed to fetch dynamically imported module|Loading chunk/i.test(error.message)) {
        const last = Number(localStorage.getItem('mk_last_import_reload')) || 0;
        if (Date.now() - last > 30000) {
            localStorage.setItem('mk_last_import_reload', String(Date.now()));
            setTimeout(() => window.location.reload(), 1000);
        }
        return;
    }

    game()?.showToast?.('Ein Fehler ist aufgetreten. Siehe Konsole für Details.', 'error');
    game()?.addLog?.(`Fehler: ${error.message}`, 'error');

    // A network hiccup in a promise may recover on its own.
    if (type === 'unhandledrejection' && error.message.includes('NetworkError')) return;
    if (CRITICAL.some((p) => p.test(error.message)) || errorCount > 3) {
        showCrashDialog(error, entry);
    }
}

function showCrashDialog(error: Error, entry: ErrorEntry): void {
    if (dialogShown) return;
    dialogShown = true;
    document.getElementById('mk-crash-dialog')?.remove();

    const dialog = document.createElement('div');
    dialog.id = 'mk-crash-dialog';
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'crash-title');
    dialog.setAttribute('aria-describedby', 'crash-message');
    const stack = error.stack?.split('\n').slice(0, 5).join('\n') || 'Kein Stack Trace';
    dialog.innerHTML = `
        <div class="mk-crash-box">
            <div class="mk-crash-head">
                <span class="mk-crash-icon" aria-hidden="true">⚠</span>
                <div>
                    <h2 id="crash-title">Ein unerwarteter Fehler ist aufgetreten</h2>
                    <p>Das Spiel konnte nicht fortgesetzt werden.</p>
                </div>
            </div>
            <div class="mk-crash-body">
                <div id="crash-message" class="mk-crash-code">${escapeHtml(error.message || 'Unbekannter Fehler')}</div>
                <details>
                    <summary>Stack Trace anzeigen</summary>
                    <div class="mk-crash-code">${escapeHtml(stack)}</div>
                </details>
                <div class="mk-crash-actions">
                    <button id="crash-reload" class="mk-btn mk-btn--primary mk-btn--lg mk-btn--block">Seite neu laden (empfohlen)</button>
                    <button id="crash-soft-reset" class="mk-btn mk-btn--secondary mk-btn--lg mk-btn--block">Weiterspielen (Spielstand behalten)</button>
                    <button id="crash-report" class="mk-btn mk-btn--ghost mk-btn--lg mk-btn--block">Fehlerbericht kopieren</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(dialog);

    const reloadBtn = dialog.querySelector<HTMLButtonElement>('#crash-reload');
    reloadBtn?.addEventListener('click', () => window.location.reload());
    dialog.querySelector('#crash-soft-reset')?.addEventListener('click', () => softReset(dialog));
    dialog.querySelector('#crash-report')?.addEventListener('click', () => copyReport(entry));
    setTimeout(() => reloadBtn?.focus(), 100);
}

/** Leaves combat and movement mode, closes the dialog and redraws. */
function softReset(dialog: HTMLElement): void {
    const g = game();
    try {
        if (!g) throw new Error('No game instance found');
        if (g.combat) {
            g.combat = null;
            g.combatOrchestrator?.reset?.();
        }
        if (g.movementMode) g.actionManager?.exitMovementMode?.();
        dialogShown = false;
        errorCount = 0;
        dialog.remove();
        g.showToast?.('Spielstand wurde zurückgesetzt. Du kannst weiterspielen.', 'info');
        g.render?.();
        g.updateStats?.();
    } catch (e) {
        console.error('[ErrorBoundary] Soft reset failed:', e);
        window.location.reload();
    }
}

function copyReport(entry: ErrorEntry): void {
    const report = [
        '=== Mage Knight Error Report ===',
        `Time: ${new Date(entry.timestamp).toISOString()}`,
        `URL: ${window.location.href}`,
        `User Agent: ${navigator.userAgent}`,
        `Errors this session: ${errorLog.length}`,
        '',
        `Error (${entry.type}): ${entry.message}`,
        '',
        entry.stack || 'No stack trace'
    ].join('\n');
    navigator.clipboard.writeText(report)
        .then(() => game()?.showToast?.('Fehlerbericht in Zwischenablage kopiert', 'success'))
        .catch(() => prompt('Fehlerbericht (Strg+C zum Kopieren):', report));
}

function escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/** Test hook: forget all errors and the shown dialog. */
export function resetErrorBoundaryForTests(): void {
    errorLog.length = 0;
    errorCount = 0;
    dialogShown = false;
}
