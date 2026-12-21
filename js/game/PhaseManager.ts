
/**
 * Manages game phases and the turn display.
 */
export class PhaseManager {
    private game: any;

    constructor(game: any) {
        this.game = game;
    }

    /** Ends the turn; TurnManager logs it and emits TURN_ENDED. */
    endTurn(): void {
        if (this.game.gameState !== 'playing' && this.game.gameState !== 'combat') return;
        this.game.turnManager?.endTurn();
    }

    /** Puts the current turn ("Zug 1" for the first) into the top bar. */
    updateTurnUI(): void {
        const el = document.getElementById('turn-number');
        if (el) el.textContent = String((this.game.turnManager?.turnNumber ?? 0) + 1);
    }
}
