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
    public units: any[];

    constructor(game: any) {
        this.game = game;
        this.hero = null;
        this.enemies = [];
        this.units = [];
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

    /**
     * Appends the guards of a newly placed map tile without rebuilding the board.
     */
    spawnTileEnemies(list: { type: string; q: number; r: number }[]): Enemy[] {
        const spawned: Enemy[] = [];
        list.forEach((entry, index) => {
            const enemy = createEnemy(entry.type, { q: entry.q, r: entry.r });
            if (!enemy) return;
            enemy.id = `tile_${entry.q}_${entry.r}_${index}_${entry.type}`;
            this.enemies.push(enemy);
            spawned.push(enemy);
        });
        if (this.game) this.game.enemies = this.enemies;
        return spawned;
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

    getUnits(): any[] {
        return this.hero ? this.hero.units : [];
    }

    /**
     * Resets the entity state
     */
    reset(): void {
        this.enemies = [];
        this.units = [];
        if (this.game) this.game.enemies = [];
    }
}
