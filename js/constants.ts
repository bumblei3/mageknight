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

export const ATTACK_ELEMENTS = {
    PHYSICAL: 'physical',
    FIRE: 'fire',
    ICE: 'ice',
    COLD_FIRE: 'cold_fire',
    HOLY: 'holy'
} as const;

export type AttackElement = typeof ATTACK_ELEMENTS[keyof typeof ATTACK_ELEMENTS];

export const ACTION_TYPES = {
    MOVEMENT: 'movement',
    ATTACK: 'attack',
    BLOCK: 'block',
    INFLUENCE: 'influence',
    RANGED: 'ranged',
    SIEGE: 'siege',
    HEAL: 'healing'
} as const;

export type ActionType = typeof ACTION_TYPES[keyof typeof ACTION_TYPES];

export const TERRAIN_TYPES = {
    PLAINS: 'plains',
    FOREST: 'forest',
    HILLS: 'hills',
    MOUNTAINS: 'mountains',
    DESERT: 'desert',
    WASTELAND: 'wasteland',
    WATER: 'water'
} as const;

export type TerrainType = typeof TERRAIN_TYPES[keyof typeof TERRAIN_TYPES];

export interface TerrainCost {
    day: number;
    night: number;
}

export const TERRAIN_COSTS: Record<TerrainType, TerrainCost> = {
    [TERRAIN_TYPES.PLAINS]: { day: 2, night: 2 },
    [TERRAIN_TYPES.FOREST]: { day: 3, night: 5 },
    [TERRAIN_TYPES.HILLS]: { day: 3, night: 3 },
    [TERRAIN_TYPES.MOUNTAINS]: { day: 5, night: 5 },
    [TERRAIN_TYPES.DESERT]: { day: 5, night: 3 },
    [TERRAIN_TYPES.WASTELAND]: { day: 4, night: 4 },
    [TERRAIN_TYPES.WATER]: { day: 999, night: 999 }
};

export const GAME_STATES = {
    PLAYING: 'playing',
    COMBAT: 'combat',
    VICTORY: 'victory',
    DEFEAT: 'defeat'
} as const;

export type GameState = typeof GAME_STATES[keyof typeof GAME_STATES];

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
    ACHIEVEMENT_UNLOCKED: 'achievement_unlocked',
    NOTIFICATION_SHOW: 'notification_show',
    HAND_UPDATED: 'hand_updated',
    UNIT_UPDATED: 'unit_updated',
    TURN_STARTED: 'turn_started',
    TIME_CHANGED: 'time_changed',
    CARD_PLAYED: 'card_played',
    // Visual Polish Events
    COMBAT_DAMAGE: 'combat_damage',
    COMBAT_BLOCK: 'combat_block',
    HERO_MOVE_STEP: 'hero_move_step'
} as const;

export type GameEvent = typeof GAME_EVENTS[keyof typeof GAME_EVENTS];

export const TIME_OF_DAY = {
    DAY: 'day',
    NIGHT: 'night'
} as const;

export type TimeOfDay = typeof TIME_OF_DAY[keyof typeof TIME_OF_DAY];

export const UI_COLORS = {
    SUCCESS: '#10b981',
    ERROR: '#ef4444',
    WARNING: '#f59e0b',
    INFO: '#3b82f6',
    COMBAT: '#8b5cf6',
    MANA: {
        red: '#ef4444',
        blue: '#3b82f6',
        green: '#10b981',
        white: '#f9fafb',
        gold: '#fbbf24',
        black: '#374151'
    }
} as const;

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
    [TERRAIN_TYPES.HILLS]: { name: 'Hügel', icon: '⛰️', color: '#b45309', description: 'Hügeliges Gelände' },
    [TERRAIN_TYPES.MOUNTAINS]: { name: 'Berge', icon: '🏔️', color: '#4b5563', description: 'Hohe Berge' },
    [TERRAIN_TYPES.DESERT]: { name: 'Wüste', icon: '🏜️', color: '#fbbf24', description: 'Trockene Wüste' },
    [TERRAIN_TYPES.WASTELAND]: { name: 'Ödland', icon: '☠️', color: '#7c2d12', description: 'Verfluchtes Ödland' },
    [TERRAIN_TYPES.WATER]: { name: 'Wasser', icon: '💧', color: '#2563eb', description: 'Wasser (unpassierbar)' }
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
