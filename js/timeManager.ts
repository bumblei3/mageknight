import { TIME_OF_DAY, GAME_EVENTS, TimeOfDay } from './constants';
import { eventBus } from './eventBus';
import { store, ACTIONS } from './store';

export { TIME_OF_DAY };

export class TimeManager {
    private round: number = 1;
    private timeOfDay: TimeOfDay = TIME_OF_DAY.DAY;
    private listeners: ((state: { round: number, timeOfDay: TimeOfDay }) => void)[] = [];

    constructor() {
        this.round = 1;
        this.timeOfDay = TIME_OF_DAY.DAY;
        this.listeners = [];
    }

    // Get current movement cost modifier for a terrain type
    public getMovementCostModifier(_terrainType: string): boolean {
        return this.isNight();
    }

    public isDay(): boolean {
        return this.timeOfDay === TIME_OF_DAY.DAY;
    }

    public isNight(): boolean {
        return this.timeOfDay === TIME_OF_DAY.NIGHT;
    }

    public endRound(): { round: number, timeOfDay: TimeOfDay } {
        this.round++;
        this.toggleTime();
        // notifyListeners is called by toggleTime
        return {
            round: this.round,
            timeOfDay: this.timeOfDay
        };
    }

    /**
     * Advances to the next round (day <-> night). TurnManager calls this
     * every 6 turns; it previously did not exist, so endTurn threw and
     * round/time (and everything driven by TIME_CHANGED, e.g. Volkare)
     * froze at round 1 day for the whole game.
     */
    public advanceTime(): { round: number, timeOfDay: TimeOfDay } {
        return this.endRound();
    }

    /** Current time of day ('day' | 'night'); TurnManager logs this on round advance. */
    public getTimeOfDay(): TimeOfDay {
        return this.timeOfDay;
    }

    public toggleTime(): void {
        this.timeOfDay = this.timeOfDay === TIME_OF_DAY.DAY ? TIME_OF_DAY.NIGHT : TIME_OF_DAY.DAY;
        this.notifyListeners();
    }

    public addListener(callback: (state: { round: number, timeOfDay: TimeOfDay }) => void): void {
        this.listeners.push(callback);
    }

    public notifyListeners(): void {
        const state = {
            round: this.round,
            timeOfDay: this.timeOfDay
        };
        this.listeners.forEach(callback => callback(state));
        (eventBus as any).emit(GAME_EVENTS.TIME_CHANGED, state);

        if (store) {
            (store as any).dispatch((ACTIONS as any).SET_GAME_ROUND, this.round);
            (store as any).dispatch((ACTIONS as any).SET_DAY_NIGHT, this.isNight());
        }
    }

    public getState(): { round: number, timeOfDay: TimeOfDay } {
        return {
            round: this.round,
            timeOfDay: this.timeOfDay
        };
    }

    public loadState(state: { round: number, timeOfDay: TimeOfDay }): void {
        this.round = (() => {
            const r = Number(state.round);
            // Rounds are 1-based; a missing/non-finite/corrupt value (e.g. a
            // string from a bad save) must not leak as NaN into round++ math,
            // so fall back to the 1 default instead of clamping to 0.
            return Number.isFinite(r) && r >= 1 ? r : 1;
        })();
        this.timeOfDay = state.timeOfDay || TIME_OF_DAY.DAY;
        this.notifyListeners();
    }
}
