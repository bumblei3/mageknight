/**
 * Game constants and configuration for Mage Knight
 */

export const MANA_COLORS = {
    RED: 'red',
    BLUE: 'blue',
    GREEN: 'green',
    WHITE: 'white',
    GOLD: 'gold',
    BLACK: 'black'
} as const;

export type ManaColor = typeof MANA_COLORS[keyof typeof MANA_COLORS];

export const TERRAIN_TYPES = {
    PLAINS: 'plains',
    FOREST: 'forest',
    HILLS: 'hills'
} as const;

export type TerrainType = typeof TERRAIN_TYPES[keyof typeof TERRAIN_TYPES];

export const TERRAIN_COSTS: Record<TerrainType, number> = {
    [TERRAIN_TYPES.PLAINS]: 2,
    [TERRAIN_TYPES.FOREST]: 3,
    [TERRAIN_TYPES.HILLS]: 3
};

export const COMBAT_PHASES = {
    NOT_IN_COMBAT: 'not_in_combat',
    RANGED: 'ranged',
    BLOCK: 'block',
    DAMAGE: 'damage',
    ATTACK: 'attack',
    COMPLETE: 'complete',
    REWARD: 'reward'
} as const;

export type CombatPhase = typeof COMBAT_PHASES[keyof typeof COMBAT_PHASES];

export const GAME_EVENTS = {
    LOG_ADDED: 'log_added',
    TOAST_SHOW: 'toast_show',
    STAMP_STATS_UPDATED: 'hero_stats_updated',
    MANA_SOURCE_UPDATED: 'mana_source_updated',
    COMBAT_STARTED: 'combat_started',
    COMBAT_ENDED: 'combat_ended',
    PHASE_CHANGED: 'phase_changed',
    TURN_ENDED: 'turn_ended',
    HERO_MOVED: 'hero_moved',
    NOTIFICATION_SHOW: 'notification_show',
    HAND_UPDATED: 'hand_updated',
    UNIT_UPDATED: 'unit_updated',
    TURN_STARTED: 'turn_started',
    CARD_PLAYED: 'card_played',
    // Visual Polish Events
    COMBAT_DAMAGE: 'combat_damage',
    COMBAT_BLOCK: 'combat_block',
    HERO_MOVE_STEP: 'hero_move_step'
} as const;

export type GameEvent = typeof GAME_EVENTS[keyof typeof GAME_EVENTS];

export const ENEMY_TYPES = {
    ORC: 'orc'
} as const;

export type EnemyType = typeof ENEMY_TYPES[keyof typeof ENEMY_TYPES];

export interface TerrainVisual {
    name: string;
    icon: string;
    color: string;
    description: string;
}

export const TERRAIN_VISUALS: Record<TerrainType, TerrainVisual> = {
    [TERRAIN_TYPES.PLAINS]: { name: 'Ebenen', icon: '🌾', color: '#4ade80', description: 'Offenes Grasland' },
    [TERRAIN_TYPES.FOREST]: { name: 'Wald', icon: '🌲', color: '#166534', description: 'Dichter Wald' },
    [TERRAIN_TYPES.HILLS]: { name: 'Hügel', icon: '⛰️', color: '#b45309', description: 'Hügeliges Gelände' }
};

export interface EnemyDefinition {
    name?: string;
    armor: number;
    attack: number;
    fame: number;
    icon: string;
    color: string;
}

export const ENEMY_DEFINITIONS: Record<string, EnemyDefinition> = {
    [ENEMY_TYPES.ORC]: { name: 'Ork', armor: 3, attack: 2, fame: 2, icon: '👹', color: '#16a34a' }
};

export const CARD_TYPES = {
    ACTION: 'action',
    WOUND: 'wound'
} as const;

export type CardType = typeof CARD_TYPES[keyof typeof CARD_TYPES];

export const CARD_COLORS = {
    RED: 'red',
    BLUE: 'blue',
    GREEN: 'green',
    WHITE: 'white',
    GOLD: 'gold',
    BLACK: 'black',
    GREY: 'grey'
} as const;

export type CardColor = typeof CARD_COLORS[keyof typeof CARD_COLORS];
