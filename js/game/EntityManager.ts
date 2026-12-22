/**
 * Manages game entities: Hero, Units, and Enemies.
 */
import { Hero } from '../hero';
import { Enemy, createEnemy } from '../enemy';

export interface Position {
    q: number;
    r: number;
}

export class EntityManager {
    private game: any;
    public hero: Hero | null;
    public enemies: Enemy[];

    constructor(game: any) {
        this.game = game;
        this.hero = null;
        this.enemies = [];
    }

    /** A fresh enemy; the browser tests set up their fights with it. */
    makeEnemy(type: string = 'orc'): Enemy | null {
        return createEnemy(type);
    }

    removeEnemy(enemy: Enemy): void {
        const index = this.enemies.indexOf(enemy);
        if (index > -1) {
            this.enemies.splice(index, 1);
            if (this.game) this.game.enemies = this.enemies; // Compatibility
        }
    }

    /**
     * Resets the entity state
     */
    reset(): void {
        this.enemies = [];
        if (this.game) this.game.enemies = [];
    }
}
