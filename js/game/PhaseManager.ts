import { t } from '../i18n/index';
import { eventBus } from '../eventBus';
import { GAME_EVENTS } from '../constants';
import { store, ACTIONS } from '../store';

/**
 * Manages game phases and the turn display.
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

        this.game.addLog(t('log.turnEnded'), 'info');

        eventBus.emit(GAME_EVENTS.TURN_ENDED, { turn: this.game.turnNumber });
    }

    /**
     * Updates the UI phase indicator.
     */
    updatePhaseIndicator(): void {
        this.updateTurnUI();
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
                // Short, like "Dein Zug": what you do now.
                'ranged': t('ui.phases.ranged') || 'Fernkampf',
                'block': t('ui.phases.block') || 'Blocken',
                'damage': 'Schadens-Phase',
                'attack': t('ui.phases.attack') || 'Angreifen',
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
            phaseText.textContent = t('ui.phases.exploration') || 'Dein Zug';
            phaseHint.textContent = '🎴 Spiele Karten oder bewege dich (1-5)';
        }

        // Emit event for UI sync
        eventBus.emit(GAME_EVENTS.PHASE_CHANGED, {
            combat: !!this.game.combat,
            movementMode: !!this.game.movementMode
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

    /** Puts the current turn ("Zug 1" for the first) into the top bar. */
    updateTurnUI(): void {
        const el = document.getElementById('turn-number');
        if (el) el.textContent = String((this.game.turnManager?.turnNumber ?? 0) + 1);
    }
}
