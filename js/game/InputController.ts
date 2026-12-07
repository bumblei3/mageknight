/**
 * Handles user input (keyboard, mouse, UI buttons)
 */
import { confirmEndTurnIfNeeded } from '../ui/endTurnGuard.js';

export class InputController {
    private game: any;
    private canvas: HTMLCanvasElement;
    private abortController: AbortController;

    constructor(game: any) {
        this.game = game;
        this.canvas = game.canvas;
        this.abortController = new AbortController();
    }

    setup(): void {
        const signal = this.abortController.signal;

        // UI Buttons
        if (this.game.ui.elements.endTurnBtn) {
            this.game.ui.elements.endTurnBtn.addEventListener('click', () => {
                if (this.isUIBlocked()) return;
                if (!confirmEndTurnIfNeeded(this.game)) return;
                this.game.turnManager.endTurn();
            }, { signal });
        }

        if (this.game.ui.elements.restBtn) {
            this.game.ui.elements.restBtn.addEventListener('click', () => {
                if (this.isUIBlocked()) return;
                this.game.rest();
            }, { signal });
        }

        if (this.game.ui.elements.healBtn) {
            this.game.ui.elements.healBtn.addEventListener('click', () => {
                if (this.isUIBlocked()) return;
                this.game.applyHealing();
            }, { signal });
        }

        if (this.game.ui.elements.exploreBtn) {
            this.game.ui.elements.exploreBtn.addEventListener('click', () => {
                if (this.isUIBlocked()) return;
                this.game.actionManager.explore();
            }, { signal });
        }

        const visitBtn = document.getElementById('visit-btn');
        if (visitBtn) visitBtn.addEventListener('click', () => this.game.actionManager.visitSite(), { signal });

        const executeAttackBtn = document.getElementById('execute-attack-btn');
        if (executeAttackBtn) executeAttackBtn.addEventListener('click', () => this.game.combatOrchestrator.executeAttackAction(), { signal });

        const saveBtn = document.getElementById('save-btn');
        const loadBtn = document.getElementById('load-btn');
        if (saveBtn) saveBtn.addEventListener('click', () => this.game.openSaveDialog(), { signal });
        if (loadBtn) loadBtn.addEventListener('click', () => this.game.openLoadDialog(), { signal });

        const undoBtn = document.getElementById('undo-btn');
        if (undoBtn) undoBtn.addEventListener('click', () => this.game.actionManager.undoLastAction(), { signal });
        // #redo-btn is created and wired by UndoManager.injectButtons (live game:
        // to ActionManager.redoLastAction) - do not wire it again here.

        if (this.game.ui.elements.newGameBtn) {
            this.game.ui.elements.newGameBtn.addEventListener('click', () => this.game.reset(), { signal });
        }

        // Canvas Events
        this.canvas.addEventListener('click', (e) => {
            if (this.isUIBlocked()) return;
            // NOTE: InteractionController handles both mouse and touch via separate listeners if needed,
            // but for simple clicks it's here.
            if (this.game.interactionController && typeof this.game.interactionController.handleCanvasClick === 'function') {
                this.game.interactionController.handleCanvasClick(e);
            }
        }, { signal });

        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isUIBlocked()) return;
            if (this.game.interactionController && typeof this.game.interactionController.handleMouseMove === 'function') {
                this.game.interactionController.handleMouseMove(e);
            }
        }, { signal });

        this.canvas.addEventListener('mouseleave', () => {
            if (this.game.ui.tooltipManager) {
                this.game.ui.tooltipManager.hideTooltip();
            }
            if (this.game.interactionController && typeof this.game.interactionController.handleMouseLeave === 'function') {
                this.game.interactionController.handleMouseLeave();
            }
        }, { signal });

        // --- Drag and Drop Over Canvas ---
        this.canvas.addEventListener('dragenter', () => {
            // Cache rect when drag starts entering the canvas
            if (this.game.interactionController && typeof this.game.interactionController.updateRect === 'function') {
                this.game.interactionController.updateRect();
            }
        }, { signal });

        this.canvas.addEventListener('dragover', (e) => {
            e.preventDefault(); // Required to allow drop
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';

            // Optional: Highlight hex under cursor during drag
            if (this.game.interactionController && typeof this.game.interactionController.handleMouseMove === 'function') {
                this.game.interactionController.handleMouseMove(e);
            }
        }, { signal });

        this.canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            const dataTransfer = e.dataTransfer;
            if (!dataTransfer) return;

            const cardIndex = parseInt(dataTransfer.getData('text/plain'));
            if (isNaN(cardIndex)) return;

            // Use cached rect from InteractionController for consistency and performance
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            // NOTE: handleCardDrop might be in InteractionController or ActionManager
            if (this.game.interactionController && typeof this.game.interactionController.handleCardDrop === 'function') {
                this.game.interactionController.handleCardDrop(cardIndex, x, y);
            }
        }, { signal });

        // Keyboard Shortcuts
        this.setupKeyboardShortcuts(signal);

        // UI Modals & Toggles
        this.setupSoundToggle();
        this.setupUIListeners();
    }

    setupSoundToggle(): void {
        const signal = this.abortController.signal;
        // Create sound toggle button if it doesn't exist
        let soundBtn = document.getElementById('sound-toggle-btn');

        if (!soundBtn) {
            // Add to header
            const headerRight = document.querySelector('.header-right');
            if (!headerRight) return; // Guard if header doesn't exist

            soundBtn = document.createElement('button');
            soundBtn.id = 'sound-toggle-btn';
            soundBtn.className = 'btn-icon';
            soundBtn.title = 'Sound ein/aus';
            soundBtn.innerHTML = this.game.sound && this.game.sound.enabled ? '🔊' : '🔇';
            headerRight.insertBefore(soundBtn, headerRight.firstChild);
        }

        // Toggle sound on click
        soundBtn.addEventListener('click', () => {
            if (this.game.sound) {
                const enabled = this.game.sound.toggle();
                if (soundBtn) soundBtn.innerHTML = enabled ? '🔊' : '🔇';
                this.game.addLog(enabled ? 'Sound aktiviert' : 'Sound deaktiviert', 'info');
            }
        }, { signal });
    }

    setupUIListeners(): void {
        const signal = this.abortController.signal;

        // Achievements Modal
        const achievementsBtn = document.getElementById('achievements-btn');
        const achievementsModal = document.getElementById('achievements-modal');
        const achievementsClose = document.getElementById('achievements-close');

        if (achievementsBtn && achievementsModal) {
            achievementsBtn.addEventListener('click', () => {
                this.game.renderController.renderAchievements('all');
                achievementsModal.classList.add('active');
            }, { signal });

            if (achievementsClose) {
                achievementsClose.addEventListener('click', () => {
                    achievementsModal.classList.remove('active');
                }, { signal });
            }

            // Tabs
            const tabs = achievementsModal.querySelectorAll('.tab-btn');
            tabs.forEach(tab => {
                tab.addEventListener('click', (e) => {
                    const target = e.target as HTMLElement;
                    tabs.forEach(t => t.classList.remove('active'));
                    target.classList.add('active');
                    this.game.renderController.renderAchievements(target.dataset.category);
                }, { signal });
            });
        }

        // Statistics Modal
        const statsBtn = document.getElementById('statistics-btn');
        const statsModal = document.getElementById('statistics-modal');
        const statsClose = document.getElementById('statistics-close');

        if (statsBtn && statsModal) {
            statsBtn.addEventListener('click', () => {
                this.game.renderController.renderStatistics('global');
                statsModal.classList.add('active');
            }, { signal });

            if (statsClose) {
                statsClose.addEventListener('click', () => {
                    statsModal.classList.remove('active');
                }, { signal });
            }

            // Tabs
            const tabs = statsModal.querySelectorAll('.tab-btn');
            tabs.forEach(tab => {
                tab.addEventListener('click', (e) => {
                    const target = e.target as HTMLElement;
                    tabs.forEach(t => t.classList.remove('active'));
                    target.classList.add('active');
                    this.game.renderController.renderStatistics(target.dataset.category);
                }, { signal });
            });
        }

        // Close modals on outside click
        window.addEventListener('click', (e) => {
            if (e.target === achievementsModal) achievementsModal?.classList.remove('active');
            if (e.target === statsModal) statsModal?.classList.remove('active');
        }, { signal });
    }

    setupKeyboardShortcuts(signal: AbortSignal): void {
        document.addEventListener('keydown', (e) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

            // Modal open: global game shortcuts stand down (1-5 card
            // plays, Space phase/turn actions, E/R/... commands,
            // Ctrl combos). Returning WITHOUT preventDefault keeps
            // native activation working - Enter/Space on a focused
            // button inside the modal must still fire.
            if (this.hasOpenModal()) return;

            // Number keys 1-5 to play cards
            if (e.key >= '1' && e.key <= '5') {
                const index = parseInt(e.key) - 1;
                if (this.game.hero && index < this.game.hero.hand.length) {
                    if (this.game.interactionController && typeof this.game.interactionController.handleCardClick === 'function') {
                        this.game.interactionController.handleCardClick(index, this.game.hero.hand[index]);
                        this.game.addLog(`Karte ${e.key} gespielt (Tastatur)`, 'info');
                    }
                }
                e.preventDefault();
            }

            // Enter confirms the movement sequence (advertised on the
            // action-bar confirm button; previously no handler existed).
            // Never swallow Enter aimed at a button/control - native
            // activation (e.g. shop buttons in a site modal) must win.
            const enterTarget = target as HTMLElement;
            const onInteractive =
                typeof enterTarget.closest === 'function' &&
                !!enterTarget.closest('button, [role="button"], a[href], input, select, textarea');
            if (
                e.key === 'Enter' &&
                this.game.movementMode &&
                !onInteractive &&
                !this.isUIBlocked()
            ) {
                this.game.actionManager.confirmMovement();
                e.preventDefault();
                return;
            }

            // Space advances the current combat phase. The combat
            // action-bar buttons advertise Space for exactly that
            // (skip ranged / done blocking / execute attack / end
            // combat), but ShortcutManager binds Space to END_TURN,
            // whose handler in combat only logs the "finish the
            // combat first" warning - the phase never advanced.
            // Route Space to the phase action (mirroring the
            // ActionBarManager onClick chains, incl. complete ->
            // combat.endCombat()). Never hijack Space aimed at a
            // focused control (native activation must win, same as
            // Enter above) or fire behind an open modal.
            const isSpaceKey = e.key === ' ' || e.key === 'Spacebar';
            if (isSpaceKey && this.game.combat && !onInteractive && !this.isUIBlocked()) {
                const phase = String(this.game.combat.phase || '').toLowerCase();
                const orch = this.game.combatOrchestrator;
                if (phase === 'ranged') {
                    orch?.endRangedPhase?.() || this.game.combat?.endRangedPhase?.();
                } else if (phase === 'block') {
                    orch?.endBlockPhase?.() || this.game.combat?.endBlockPhase?.();
                } else if (phase === 'attack') {
                    orch?.executeAttackAction?.() || orch?.executeAttack?.();
                } else if (phase === 'complete') {
                    orch?.endCombat?.() || this.game.combat?.endCombat?.();
                }
                e.preventDefault();
                return;
            }

            // Commands via ShortcutManager
            if (this.game.shortcutManager) {
                const action = this.game.shortcutManager.getAction(e);

                switch (action) {
                    case 'END_TURN':
                        // A focused button gets Space natively (activation
                        // on keyup); an open modal must not end the turn
                        // behind it.
                        if (isSpaceKey && onInteractive) break;
                        if (this.isUIBlocked()) break;
                        if (!confirmEndTurnIfNeeded(this.game)) return;
                        this.game.turnManager.endTurn();
                        e.preventDefault();
                        break;
                    case 'HELP': {
                        const helpBtn = document.getElementById('help-btn');
                        if (helpBtn) helpBtn.click();
                        e.preventDefault();
                        break;
                    }
                    case 'REST':
                        this.game.rest();
                        e.preventDefault();
                        break;
                    case 'EXPLORE':
                        this.game.actionManager.explore();
                        e.preventDefault();
                        break;
                    case 'TUTORIAL':
                        if (typeof this.game.showTutorial === 'function') this.game.showTutorial();
                        e.preventDefault();
                        break;
                    case 'CANCEL':
                        if (this.game.movementMode) {
                            this.game.actionManager.cancelMovement();
                            this.game.addLog('Bewegungsmodus abgebrochen', 'info');
                        }
                        break;
                    case 'MANA_PANEL': {
                        const manaPanel = document.querySelector('.mana-panel');
                        if (manaPanel) {
                            manaPanel.scrollIntoView({ behavior: 'smooth' });
                            manaPanel.classList.add('highlight-pulse');
                            setTimeout(() => manaPanel.classList.remove('highlight-pulse'), 1000);
                        }
                        break;
                    }
                    case 'TOGGLE_3D': {
                        const toggleBtn = document.getElementById('toggle-3d-btn');
                        if (toggleBtn) toggleBtn.click();
                        e.preventDefault();
                        break;
                    }
                }
            }

            // Ctrl combinations
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 's') {
                    e.preventDefault();
                    this.game.openSaveDialog();
                } else if (e.key === 'l') {
                    e.preventDefault();
                    this.game.openLoadDialog();
                } else if (e.key === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
                    e.preventDefault();
                    this.game.actionManager.redoLastAction();
                } else if (e.key === 'z') {
                    e.preventDefault();
                    this.game.actionManager.undoLastAction();
                }
            }
            // Shortcuts overlay is handled in UI.setupHudChrome (? key)
        }, { signal });
    }

    /** Any modal currently open, however it is shown. */
    hasOpenModal(): boolean {
        // Class-based visibility (.modal is display:none until .show/.active)
        const activeModals = document.querySelectorAll('.modal.active, .modal.show, .site-modal.active, .level-up-modal.active');
        if (activeModals.length > 0) return true;

        const helpModal = document.getElementById('help-modal');
        if (helpModal && helpModal.classList.contains('active')) return true;

        // Inline-style modals never get .show/.active: the card-play and
        // sideways modals (InteractionController sets style.display='flex')
        // and the level-up modal (ModalManager sets 'block'). Without this,
        // isUIBlocked() missed them and shortcuts/canvas clicks fired
        // behind the open modal.
        return Array.from(document.querySelectorAll('.modal')).some((el) => {
            const display = (el as HTMLElement).style?.display;
            return !!display && display !== 'none';
        });
    }

    isUIBlocked(): boolean {
        if (this.hasOpenModal()) return true;

        if (this.game.gameState !== 'playing' && this.game.gameState !== 'combat') return true;

        return false;
    }

    destroy(): void {
        this.abortController.abort();
    }
}
