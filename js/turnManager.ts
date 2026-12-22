import { GAME_EVENTS } from './constants';
import { eventBus } from './eventBus';
import { t } from './i18n/index';

/**
 * Manages game turns.
 */
export class TurnManager {
    private game: any;
    public turnNumber: number = 0;

    constructor(game: any) {
        this.game = game;
    }

    /**
     * Ends the current turn and prepares for the next.
     */
    async endTurn(): Promise<void> {
        if (this.game.gameState === 'combat') {
            this.game.addLog(t('game.endTurnCombatBlocked'), 'warning');
            this.game.showToast(t('game.endTurnCombatBlocked'), 'warning');
            return;
        }
        if (this.game.gameState !== 'playing') return;

        // 1. Points and mana not used are gone.
        const hero = this.game.hero;
        hero.movementPoints = 0;
        hero.healingPoints = 0;
        hero.attackPoints = 0;
        hero.blockPoints = 0;
        hero.influencePoints = 0;
        hero.clearTempMana?.();

        // 1b. A bonus armed by Concentrate only lasts for the current turn
        if (typeof this.game.hero.clearTurnBonus === 'function') {
            this.game.hero.clearTurnBonus();
        }

        // 2. Discard cards (optional in real rules, but here auto-refill)
        // For now, we just draw up to hand limit
        const cardsDrawn = this.game.hero.drawCards().length;
        if (cardsDrawn > 0) {
            this.game.addLog(t('game.cardsDrawn', { count: cardsDrawn }), 'info');
        }

        // 3. Reset Mana Source
        this.game.manaSource.recharge();
        this.game.addLog(t('game.manaRecharged'), 'info');

        // New cards and dice are on the table: no undo across turns.
        this.game.actionManager?.clearHistory?.();

        // 4. Update Game State / Turn Number
        this.turnNumber++;
        this.game.addLog(t('game.turnEnded', { number: this.turnNumber }), 'info');

        // 5. UI Updates (updatePhaseIndicator also shows the new turn number)
        this.game.updateStats();
        this.game.renderHand();
        this.game.renderMana();
        this.game.updatePhaseIndicator();

        eventBus.emit(GAME_EVENTS.TURN_ENDED, { turn: this.turnNumber });

        // Show notification
        this.game.showToast(t('game.nextTurn'), 'success');
    }

    /**
     * Resets the turn counter.
     */
    reset(): void {
        this.turnNumber = 0;
    }

    /**
     * Gets the current game state for saving.
     */
    getState(): any {
        return {
            turnNumber: this.turnNumber
        };
    }

    /**
     * Loads the turn manager state.
     */
    loadState(state: any): void {
        if (state && state.turnNumber !== undefined) {
            this.turnNumber = state.turnNumber;
        }
    }
}
