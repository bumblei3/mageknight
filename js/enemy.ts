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
    fortified?: boolean;
    swift?: boolean;
    brutal?: boolean;
    poison?: boolean;
    petrify?: boolean;
    elusive?: boolean;
    defensive?: boolean;
    vampiric?: boolean;
    assassin?: boolean;
    cumbersome?: boolean;
    summoner?: boolean;
    summoned?: boolean;
    lowerArmor?: number;
    fireResist?: boolean;
    iceResist?: boolean;
    physicalResist?: boolean;
    arcaneImmune?: boolean;
    paralyze?: boolean;
    icon?: string;
    color?: string;
    attackType?: string;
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

export type AttackElement = 'physical' | 'fire' | 'ice' | 'cold_fire' | 'holy';

export class Enemy {
    id: string;
    type: string;
    name: string;
    position: Position | null;
    armor: number;
    attack: number;
    fame: number;
    fortified: boolean;
    swift: boolean;
    brutal: boolean;
    poison: boolean;
    petrify: boolean;
    elusive: boolean;
    defensive: boolean = false;
    vampiric: boolean;
    assassin: boolean;
    cumbersome: boolean;
    summoner: boolean;
    summoned: boolean;
    lowerArmor: number;
    armorBonus: number;
    fireResist: boolean;
    iceResist: boolean;
    physicalResist: boolean;
    arcaneImmune: boolean = false;
    paralyze: boolean;
    icon: string;
    color: string;
    attackType: string;
    level?: number;
    abilities?: string[];

    constructor(data: EnemyData) {
        this.id = data.id || `enemy_${Date.now()}`;
        this.type = data.type;
        this.name = data.name || (data.type ? t(`enemies.${data.type}`) : 'Enemy');
        this.position = data.position || null;

        // Combat stats
        this.armor = data.armor || 0;
        this.attack = data.attack || 0;
        this.fame = data.fame || 0;

        // Abilities
        this.fortified = data.fortified || false;
        this.swift = data.swift || false;
        this.brutal = data.brutal || false;
        this.poison = data.poison || false;
        this.petrify = data.petrify || false;
        this.elusive = data.elusive || false;
        this.defensive = data.defensive || false;
        this.vampiric = data.vampiric || false;
        this.assassin = data.assassin || false;
        this.cumbersome = data.cumbersome || false;
        this.summoner = data.summoner || false;
        this.summoned = data.summoned || false;

        this.lowerArmor = data.lowerArmor !== undefined ? data.lowerArmor : Math.floor((data.armor || 1) / 2);
        this.armorBonus = 0;

        // Resistances
        this.fireResist = data.fireResist || false;
        this.iceResist = data.iceResist || false;
        this.physicalResist = data.physicalResist || false;

        // Arcane Immunity
        this.arcaneImmune = data.arcaneImmune || false;
        this.paralyze = data.paralyze || false;

        // Visual
        this.icon = data.icon || '👹';
        this.color = data.color || '#ef4444';

        // Attack Type
        this.attackType = data.attackType || 'physical';
    }

    // Calculate damage multiplier based on attack element
    getResistanceMultiplier(attackElement: AttackElement): number {
        if (attackElement === 'fire' && this.fireResist) return 0.5;
        if (attackElement === 'ice' && this.iceResist) return 0.5;
        if (attackElement === 'physical' && this.physicalResist) return 0.5;
        return 1.0;
    }

    // Get effective armor (dynamic)
    getCurrentArmor(isBlocked = false, isAttackPhase = false): number {
        let base = this.armor;
        if (this.elusive && isAttackPhase && isBlocked) {
            base = this.lowerArmor;
        }
        return base + this.armorBonus;
    }

    // Get effective attack value (doubled if brutal)
    getEffectiveAttack(): number {
        return this.brutal ? this.attack * 2 : this.attack;
    }

    // Get effective block requirement (doubled if swift)
    getBlockRequirement(): number {
        let req = this.attack;
        if (this.swift) req *= 2;
        return req;
    }

    // Check if enemy is defeated
    isDefeated(attackValue?: number, isBlocked = false, isAttackPhase = false): boolean {
        if (attackValue !== undefined) {
            return attackValue >= this.getCurrentArmor(isBlocked, isAttackPhase);
        }
        return false;
    }

    // Gets state for persistence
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

    // Loads state from object
    loadState(state: Partial<EnemyState>): void {
        if (!state) return;
        this.position = state.position ? { ...state.position } : null;
    }

    // Clone enemy
    clone(): Enemy {
        return new Enemy({
            type: this.type,
            name: this.name,
            armor: this.armor,
            attack: this.attack,
            fame: this.fame,
            fortified: this.fortified,
            swift: this.swift,
            brutal: this.brutal,
            poison: this.poison,
            petrify: this.petrify,
            elusive: this.elusive,
            defensive: this.defensive,
            vampiric: this.vampiric,
            assassin: this.assassin,
            cumbersome: this.cumbersome,
            summoner: this.summoner,
            summoned: this.summoned,
            fireResist: this.fireResist,
            iceResist: this.iceResist,
            physicalResist: this.physicalResist,
            arcaneImmune: this.arcaneImmune,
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
