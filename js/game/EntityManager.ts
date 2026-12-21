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

    setHero(hero: Hero): void {
        this.hero = hero;
        if (this.game) this.game.hero = hero; // Maintain backward compatibility for now
    }

    /**
     * Creates a fresh enemy of the given type (used by tests and tools).
     */
    makeEnemy(type: string = 'orc'): Enemy | null {
        return createEnemy(type);
    }

    getEnemyAt(q: number, r: number): Enemy | undefined {
        return this.enemies.find((e: any) => {
            const pos = e.position || e; // Handle both Enemy class and legacy objects
            return pos.q === q && pos.r === r;
        });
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
