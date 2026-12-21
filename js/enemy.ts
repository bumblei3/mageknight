// Enemy system for Mage Knight

import { ENEMY_TYPES, ENEMY_DEFINITIONS } from './constants';
import { type EnemyType } from './constants';
import { t } from './i18n/index';

export { ENEMY_TYPES, ENEMY_DEFINITIONS };
export type { EnemyType };

export interface Position {
    q: number;
    r: number;
}

export interface EnemyData {
    id?: string;
    type: string;
    name?: string;
    position?: Position | null;
    armor?: number;
    attack?: number;
    fame?: number;
    icon?: string;
    color?: string;
}

export interface EnemyState {
    id: string;
    type: string;
    name: string;
    position: Position | null;
    armor: number;
    attack: number;
    fame: number;
    icon: string;
    color: string;
}

/**
 * A plain enemy: armor, attack, fame. The game has one, the tutorial orc;
 * the board game's abilities (swift, brutal, fortified, poison,
 * resistances, summoning ...) were never reached and are gone.
 */
export class Enemy {
    id: string;
    type: string;
    name: string;
    position: Position | null;
    armor: number;
    attack: number;
    fame: number;
    icon: string;
    color: string;

    constructor(data: EnemyData) {
        this.id = data.id || `enemy_${Date.now()}`;
        this.type = data.type;
        this.name = data.name || (data.type ? t(`enemies.${data.type}`) : 'Enemy');
        this.position = data.position || null;
        this.armor = data.armor || 0;
        this.attack = data.attack || 0;
        this.fame = data.fame || 0;
        this.icon = data.icon || '👹';
        this.color = data.color || '#ef4444';
    }

    getCurrentArmor(): number {
        return this.armor;
    }

    getEffectiveAttack(): number {
        return this.attack;
    }

    /** Block needed to stop the attack. */
    getBlockRequirement(): number {
        return this.attack;
    }

    isDefeated(attackValue?: number): boolean {
        return attackValue !== undefined && attackValue >= this.armor;
    }

    getState(): EnemyState {
        return {
            id: this.id,
            type: this.type,
            name: this.name,
            position: this.position ? { ...this.position } : null,
            armor: this.armor,
            attack: this.attack,
            fame: this.fame,
            icon: this.icon,
            color: this.color
        };
    }

    loadState(state: Partial<EnemyState>): void {
        if (!state) return;
        this.position = state.position ? { ...state.position } : null;
    }

    clone(): Enemy {
        return new Enemy({
            type: this.type,
            name: this.name,
            armor: this.armor,
            attack: this.attack,
            fame: this.fame,
            icon: this.icon,
            color: this.color
        });
    }
}

// Create an enemy from a definition
export function createEnemy(enemyKey: string, position: Position | null = null): Enemy | null {
    const def = ENEMY_DEFINITIONS[enemyKey];
    if (!def) {
        console.error(`Unknown enemy type: ${enemyKey}`);
        return null;
    }

    return new Enemy({
        ...def,
        name: t(`enemies.${enemyKey}`) !== `enemies.${enemyKey}` ? t(`enemies.${enemyKey}`) : def.name,
        type: enemyKey,
        position
    });
}

export default Enemy;
