
import { HexGrid } from '../hexgrid';
import { eventBus } from '../eventBus';
import { GAME_EVENTS } from '../constants';

export class VolkareController {
    private game: any; // Reference to main game
    public position: { q: number; r: number } | null = null;
    public target: { q: number; r: number } | null = null;
    public level: number = 1;
    public army: any[] = []; // Placeholder for Enemy units
    public isActive: boolean = false;

    constructor(game: any) {
        this.game = game;
    }

    spawn(startHex: { q: number, r: number }, targetHex: { q: number, r: number }) {
        this.position = startHex;
        this.target = targetHex;
        this.isActive = true;
        this.level = 10; // Boss level

        console.log(`💀 Volkare spawned at [${startHex.q},${startHex.r}] targeting Portal at [${targetHex.q},${targetHex.r}]`);

        eventBus.emit(GAME_EVENTS.LOG_ADDED, {
            message: "General Volkare has entered the realm!",
            type: 'warning'
        });

        // Trigger visual update
        this.notifyUpdate();
    }

    move() {
        if (!this.isActive || !this.position || !this.target || !this.game.hexGrid) return;

        console.log('💀 Volkare is thinking...');

        const path = this.game.hexGrid.findPath(this.position, this.target, false);

        // path[0] is start (usually, verifying logic), path[1] is next step
        // My implementation of findPath returns [start, next, ..., end] ? No, reconstruct was target -> prev -> start, then reversed.
        // So [0] is start (current pos), [1] is next step.

        if (path && path.length > 1) {
            const nextStep = path[1]; // Move 1 hex
            this.position = nextStep;

            console.log(`💀 Volkare moves to [${this.position!.q},${this.position!.r}]`);

            eventBus.emit(GAME_EVENTS.LOG_ADDED, {
                message: `Volkare marches to [${this.position!.q},${this.position!.r}]!`,
                type: 'bad'
            });

            this.notifyUpdate();
            this.checkWinCondition();
        } else {
            // Fallback: greedy step toward target if a path exists through neighbors.
            if (typeof this.game.hexGrid.getNeighbors !== 'function' ||
                typeof this.game.hexGrid.hasHex !== 'function' ||
                typeof this.game.hexGrid.distance !== 'function') {
                console.log('💀 Volkare is stuck or has arrived!');
                this.checkWinCondition();
                return;
            }
            const nbrs = this.game.hexGrid.getNeighbors(this.position.q, this.position.r);
            const candidates = nbrs
                .filter((n: any) => this.game.hexGrid.hasHex(n.q, n.r))
                .sort((a: any, b: any) =>
                    this.game.hexGrid.distance(a.q, a.r, this.target!.q, this.target!.r) -
                    this.game.hexGrid.distance(b.q, b.r, this.target!.q, this.target!.r)
                );
            if (candidates.length > 0 && this.game.hexGrid.distance(candidates[0].q, candidates[0].r, this.target!.q, this.target!.r) <
                this.game.hexGrid.distance(this.position.q, this.position.r, this.target!.q, this.target!.r)) {
                this.position = candidates[0];
                console.log(`💀 Volkare moves (greedy) to [${this.position!.q},${this.position!.r}]`);
                eventBus.emit(GAME_EVENTS.LOG_ADDED, {
                    message: `Volkare marches to [${this.position!.q},${this.position!.r}]!`,
                    type: 'bad'
                });
                this.notifyUpdate();
                this.checkWinCondition();
            } else {
                console.log('💀 Volkare is stuck or has arrived!');
                this.checkWinCondition();
            }
        }
    }

    checkWinCondition() {
        if (!this.position || !this.target) return;

        // Check if reached Portal
        if (this.position.q === this.target.q && this.position.r === this.target.r) {
            // Once only: arrival ends the game (defeat overlay below), so
            // stop marching instead of re-logging on every later check.
            if (!this.isActive) return;
            this.isActive = false;
            console.log('💀 Volkare reached the Portal! GAME OVER!');
            eventBus.emit(GAME_EVENTS.LOG_ADDED, {
                message: "Volkare has conquered the Portal! All is lost.",
                type: 'critical'
            });
            this.game.ui?.showGameOverDefeat?.(
                'General Volkare',
                'Volkare hat das Portal erreicht — alles ist verloren.'
            );
            return;
        }

        // Check if Hero is on same hex -> Combat
        if (this.game.hero && this.game.hero.position) {
            if (this.position.q === this.game.hero.position.q && this.position.r === this.game.hero.position.r) {
                console.log('💀 Volkare has caught the Hero! TO BATTLE!');
                eventBus.emit(GAME_EVENTS.LOG_ADDED, {
                    message: "Volkare has intercepted the Hero! Prepare for combat.",
                    type: 'bad'
                });
                eventBus.emit('HERO_VOLKARE_COMBAT', { volkare: this });
            }
        }
    }

    notifyUpdate() {
        // Emit event for 3D view to render Volkare
        eventBus.emit('VOLKARE_UPDATED', { position: this.position });
    }
}
