import { eventBus } from '../eventBus';
import { GAME_EVENTS, TimeOfDay } from '../constants';
import { store, ACTIONS } from '../store';

/**
 * Manages game phases, turns, and the Day/Night cycle.
 */
export class PhaseManager {
    private game: any;

    constructor(game: any) {
        this.game = game;
    }

    /**
     * Ends the current player turn.
     */
    endTurn(): void {
        if (this.game.gameState !== 'playing' && this.game.gameState !== 'combat') return;

        // Delegate to game's turnManager
        if (this.game.turnManager) {
            this.game.turnManager.endTurn();
        }

        // Update statistics
        if (this.game.statisticsManager) {
            this.game.statisticsManager.increment('turns');
        }

        // Check achievements
        if (typeof this.game.checkAndShowAchievements === 'function') {
            this.game.checkAndShowAchievements();
        }

        this.game.addLog('Zug beendet.', 'info');

        eventBus.emit(GAME_EVENTS.TURN_ENDED, { turn: this.game.turnNumber });

        // Auto-save
        if (typeof this.game.saveGame === 'function') {
            this.game.saveGame('auto');
        }
    }

    /**
     * Executes the rest action: opens the rest modal so the player can
     * pick cards to discard (then draws back up to the hand limit and
     * ends the turn). Falls back to a direct rest with no selection when
     * the modal DOM is unavailable (headless/unit contexts).
     */
    rest(): void {
        if (this.game.gameState !== 'playing') return;

        const modal = document.getElementById('rest-modal');
        if (!modal) {
            this.finishRest([]);
            return;
        }
        this.showRestModal(modal);
    }

    private showRestModal(modal: HTMLElement): void {
        const cardsEl = modal.querySelector('#rest-cards');
        if (!cardsEl) {
            this.finishRest([]);
            return;
        }
        cardsEl.innerHTML = '';

        (this.game.hero?.hand || []).forEach((card: any, index: number) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'rest-card-item';
            item.setAttribute('aria-pressed', 'false');
            item.textContent = card.name || card.id || '?';
            item.addEventListener('click', () => {
                const selected = item.classList.toggle('selected');
                item.setAttribute('aria-pressed', selected ? 'true' : 'false');
            });
            cardsEl.appendChild(item);
        });

        const close = () => {
            modal.classList.remove('active');
            modal.classList.remove('show');
        };
        const selectedIndices = () =>
            Array.from(cardsEl.querySelectorAll('.rest-card-item.selected')).map((el) =>
                Array.from(cardsEl.querySelectorAll('.rest-card-item')).indexOf(el as HTMLElement)
            );

        const confirmBtn = modal.querySelector('#rest-confirm') as HTMLElement | null;
        const cancelBtn = modal.querySelector('#rest-cancel') as HTMLElement | null;
        const closeBtn = modal.querySelector('#rest-close') as HTMLElement | null;
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                const indices = selectedIndices();
                close();
                this.finishRest(indices);
            };
        }
        if (cancelBtn) cancelBtn.onclick = close;
        if (closeBtn) closeBtn.onclick = close;

        // .show makes .modal visible (display:flex); .active is what
        // isUIBlocked() recognizes - both are required.
        modal.classList.add('show');
        modal.classList.add('active');
    }

    private finishRest(cardIndices: number[]): void {
        const result = this.game.hero.rest(cardIndices);
        // Legacy shape (mocks/older heroes): { success, message }
        if (result && !Array.isArray(result) && typeof result === 'object' && 'success' in result) {
            if (result.success) {
                this.game.addLog(result.message, 'success');
                this.endTurn();
            } else {
                this.game.addLog(result.message, 'error');
            }
            return;
        }
        const discarded = Array.isArray(result) ? result.length : 0;
        this.game.addLog(
            discarded > 0
                ? `Rasten: ${discarded} Karte(n) abgelegt und Hand aufgefüllt.`
                : 'Rasten: Hand aufgefüllt.',
            'success'
        );
        this.endTurn();
    }

    /**
     * Updates the UI phase indicator.
     */
    updatePhaseIndicator(): void {
        const phaseText = document.querySelector('.phase-text') as HTMLElement;
        const phaseHint = document.getElementById('phase-hint') as HTMLElement;

        if (!phaseText || !phaseHint) return;

        // Clear existing highlights
        const panels = document.querySelectorAll('.panel');
        panels.forEach(p => {
            p.classList.remove('phase-highlight-movement', 'phase-highlight-combat');
        });

        if (this.game.combat) {
            const phaseNames: Record<string, string> = {
                'ranged': 'Fernkampf-Phase',
                'block': 'Block-Phase',
                'damage': 'Schadens-Phase',
                'attack': 'Angriffs-Phase',
                'complete': 'Kampf Ende'
            };

            const hints: Record<string, string> = {
                'ranged': '🏹 Nutze Fernkampf- oder Belagerungsangriffe (Töten sofort!)',
                'block': '🛡️ Spiele blaue Karten zum Blocken',
                'damage': '💔 Schaden wird verrechnet...',
                'attack': '⚔️ Spiele rote Karten zum Angreifen',
                'complete': '✅ Kampf abgeschlossen!'
            };

            phaseText.textContent = phaseNames[this.game.combat.phase] || 'Kampf';
            phaseHint.textContent = hints[this.game.combat.phase] || 'Kämpfe!';

            // Apply combat highlight to action and combat panels
            document.querySelector('.action-panel')?.classList.add('phase-highlight-combat');
            document.getElementById('combat-panel')?.classList.add('phase-highlight-combat');
        } else if (this.game.movementMode) {
            phaseText.textContent = 'Bewegung';
            phaseHint.textContent = `👣 ${this.game.hero.movementPoints} Punkte - Klicke auf ein Feld`;

            // Apply movement highlight
            document.querySelector('.movement-panel')?.classList.add('phase-highlight-movement');
            document.querySelector('.action-panel')?.classList.add('phase-highlight-movement');
        } else {
            const isDay = this.game.timeManager && this.game.timeManager.isDay();
            const timeIcon = isDay ? '☀️' : '🌙';
            phaseText.textContent = `Erkundung(${timeIcon})`;
            phaseHint.textContent = '🎴 Spiele Karten oder bewege dich (1-5)';
        }

        // Emit event for UI sync
        eventBus.emit(GAME_EVENTS.PHASE_CHANGED, {
            combat: !!this.game.combat,
            movementMode: !!this.game.movementMode,
            isDay: this.game.timeManager && this.game.timeManager.isDay()
        });

        if (store) {
            let phase = 'EXPLORATION';
            if (this.game.combat) phase = 'COMBAT';
            else if (this.game.movementMode) phase = 'MOVEMENT';
            store.dispatch(ACTIONS.SET_GAME_PHASE, phase);

            if (this.game.combat) {
                store.dispatch(ACTIONS.SET_COMBAT_STATE, {
                    active: true,
                    phase: this.game.combat.phase
                });
            } else {
                store.dispatch(ACTIONS.SET_COMBAT_STATE, { active: false });
            }
        }
    }

    /**
     * Sets up the listener for day/night cycle changes.
     */
    setupTimeListener(): void {
        if (!this.game.timeManager) return;

        let prevTimeOfDay: TimeOfDay | null =
            (this.game.timeManager.getState().timeOfDay as TimeOfDay) ?? null;

        this.game.timeManager.addListener((state: any) => {
            const isNight = state.timeOfDay === 'night' || state.timeOfDay === 1; // Assuming 1 is night if numeric

            // Only run the full curtain transition when the time of day actually
            // flips (day <-> night). loadState() fires notifyListeners() on a fresh
            // game (day -> day), which would otherwise flash the overlay for ~2.5s
            // and block all pointer events on every startup. Seed prevTimeOfDay
            // from current state so the initial loadState does not count as a flip.
            const changed = prevTimeOfDay === null || prevTimeOfDay !== state.timeOfDay;
            prevTimeOfDay = state.timeOfDay;

            if (!changed) {
                this.game.addLog(`Runde ${state.round}: ${isNight ? 'Nacht' : 'Tag'}`, 'info');
                return;
            }

            // Visual Transition
            const overlay = document.getElementById('day-night-overlay');
            const message = document.getElementById('day-night-message');

            if (overlay && message) {
                const nightText = 'Die Nacht bricht herein...';
                const dayText = 'Der Tag bricht an...';

                message.textContent = isNight ? nightText : dayText;
                overlay.classList.add('active');

                this.game.setGameTimeout(() => {
                    // Update Game State visuals behind curtain
                    if (this.game.hexGrid) {
                        this.game.hexGrid.setTimeOfDay(isNight);
                    }
                    if (typeof document !== 'undefined' && document.body) {
                        document.body.classList.toggle('night-mode', isNight);
                    }

                    // Update UI Icons
                    const timeIcon = document.getElementById('time-icon');
                    const roundNum = document.getElementById('round-number');
                    if (timeIcon) {
                        timeIcon.textContent = isNight ? '🌙' : '☀️';
                        timeIcon.className = `time-icon ${isNight ? 'night' : ''}`;
                    }
                    if (roundNum) roundNum.textContent = state.round;

                    this.game.render();

                    this.game.setGameTimeout(() => {
                        if (overlay) overlay.classList.remove('active');
                    }, 1500);
                }, 1000);
            } else {
                // Fallback if no overlay
                if (this.game.hexGrid) {
                    this.game.hexGrid.setTimeOfDay(isNight);
                }
                this.game.render();
            }

            this.game.addLog(`Runde ${state.round}: ${isNight ? 'Nacht' : 'Tag'}`, 'info');

            // Enemy Turn / World Update
            if (this.game.enemyAI) {
                this.game.enemyAI.updateEnemies(this.game.enemies, this.game.hero).then((enemyLogs: string[]) => {
                    if (enemyLogs && enemyLogs.length > 0) {
                        enemyLogs.forEach(log => this.game.addLog(log, 'warning'));
                        this.game.showToast('Feinde haben sich bewegt!', 'warning');
                    }
                });
            }

        });
    }

    /**
     * Updates the Round and Time icons in the UI based on TimeManager state.
     */
    updateTimeUI(): void {
        if (!this.game.timeManager) return;

        const state = this.game.timeManager.getState();
        const isNight = state.timeOfDay === 'night' || state.timeOfDay === 1;

        const timeIcon = document.getElementById('time-icon');
        const roundNum = document.getElementById('round-number');

        if (timeIcon) {
            timeIcon.textContent = isNight ? '🌙' : '☀️';
            timeIcon.className = `time-icon ${isNight ? 'night' : ''}`;
        }
        if (roundNum) {
            roundNum.textContent = state.round;
        }

        if (typeof document !== 'undefined' && document.body) {
            document.body.classList.toggle('night-mode', isNight);
        }
        if (this.game.hexGrid) {
            this.game.hexGrid.setTimeOfDay(isNight);
        }
    }
}
