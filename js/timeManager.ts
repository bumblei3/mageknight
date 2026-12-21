import { GAME_EVENTS } from './constants';
import { eventBus } from './eventBus';
import { store, ACTIONS } from './store';

/**
 * The round counter: TurnManager starts a new round every 6 turns. It is
 * always day: the board game's night (forest 5, gold mana gone, black
 * mana usable) was never explained by the tutorial and is not played.
 */
export class TimeManager {
    private round: number = 1;
    private listeners: ((state: { round: number }) => void)[] = [];

    public advanceRound(): number {
        this.round++;
        this.notifyListeners();
        return this.round;
    }

    public addListener(callback: (state: { round: number }) => void): void {
        this.listeners.push(callback);
    }

    public notifyListeners(): void {
        const state = this.getState();
        this.listeners.forEach((callback) => callback(state));
        (eventBus as any).emit(GAME_EVENTS.TIME_CHANGED, state);
        if (store) (store as any).dispatch((ACTIONS as any).SET_GAME_ROUND, this.round);
    }

    public getState(): { round: number } {
        return { round: this.round };
    }

    public loadState(state: { round?: number }): void {
        const r = Number(state?.round);
        // Rounds are 1-based; a missing or corrupt value falls back to 1.
        this.round = Number.isFinite(r) && r >= 1 ? r : 1;
        this.notifyListeners();
    }
}
