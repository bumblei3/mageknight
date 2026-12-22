/**
 * Test helper functions for Mage Knight tests
 * Provides common setup patterns and utilities
 */

import { Hero } from '../js/hero.js';
import { createMockCanvas } from './test-mocks.js';

/**
 * Creates a mock enemy with configurable properties
 * @param {Object} overrides - Properties to override defaults
 * @returns {Object} Mock enemy object
 */
export function createMockEnemy(overrides = {}) {
    const defaults = {
        id: Math.random().toString(36).substr(2, 9),
        name: 'Mock Enemy',
        armor: 3,
        attack: 4,
        fame: 2,
        maxHealth: 3,
        currentHealth: 3,
        icon: '👹',
        color: 'red',
        swift: false,
        fortified: false,
        poison: false,
        vampiric: false,
        abilities: [],
        getEffectiveAttack: function () { return this.attack; },
        getBlockRequirement: function () { return this.swift ? this.attack * 2 : this.attack; },
        getResistanceMultiplier: function (element) { return 1; }
    };

    const enemy = { ...defaults, ...overrides };

    // Update abilities array based on boolean flags
    if (enemy.swift && !enemy.abilities.includes('swift')) {
        enemy.abilities.push('swift');
    }
    if (enemy.poison && !enemy.abilities.includes('poison')) {
        enemy.abilities.push('poison');
    }
    if (enemy.vampiric && !enemy.abilities.includes('vampiric')) {
        enemy.abilities.push('vampiric');
    }
    if (enemy.fortified && !enemy.abilities.includes('fortified')) {
        enemy.abilities.push('fortified');
    }

    return enemy;
}

/**
 * Creates a hero with specific stats
 * @param {Object} stats - Stats to set on hero
 * @returns {Hero}
 */
export function createHeroWithStats(stats = {}) {
    const hero = new Hero(stats.name || 'TestHero');

    if (stats.level !== undefined) hero.level = stats.level;
    if (stats.fame !== undefined) hero.fame = stats.fame;
    if (stats.reputation !== undefined) hero.reputation = stats.reputation;
    if (stats.armor !== undefined) hero.armor = stats.armor;
    if (stats.handLimit !== undefined) hero.handLimit = stats.handLimit;
    if (stats.movementPoints !== undefined) hero.movementPoints = stats.movementPoints;
    if (stats.attackPoints !== undefined) hero.attackPoints = stats.attackPoints;
    if (stats.blockPoints !== undefined) hero.blockPoints = stats.blockPoints;
    if (stats.influencePoints !== undefined) hero.influencePoints = stats.influencePoints;
    if (stats.healingPoints !== undefined) hero.healingPoints = stats.healingPoints;

    return hero;
}

/**
 * Batch assertions for hero state
 * @param {Hero} hero - Hero to check
 * @param {Object} expected - Expected state
 */
export function assertHeroState(hero, expected) {
    const checks = {
        level: () => hero.level === expected.level,
        fame: () => hero.fame === expected.fame,
        reputation: () => hero.reputation === expected.reputation,
        armor: () => hero.armor === expected.armor,
        handSize: () => hero.hand.length === expected.handSize,
        wounds: () => hero.wounds.length === expected.wounds,
        movementPoints: () => hero.movementPoints === expected.movementPoints,
        attackPoints: () => hero.attackPoints === expected.attackPoints,
        blockPoints: () => hero.blockPoints === expected.blockPoints,
        influencePoints: () => hero.influencePoints === expected.influencePoints
    };

    for (const [key, check] of Object.entries(checks)) {
        if (expected.hasOwnProperty(key) && !check()) {
            throw new Error(`Hero ${key} mismatch: expected ${expected[key]} but got ${hero[key]}`);
        }
    }
    return true;
}

/**
 * Builder pattern for creating Hero instances in tests
 */
export class HeroBuilder {
    constructor(name = 'TestHero') {
        this.hero = new Hero(name);
    }

    withLevel(level) {
        this.hero.level = level;
        return this;
    }

    withFame(fame) {
        this.hero.fame = fame;
        return this;
    }

    withStats(stats) {
        Object.assign(this.hero, stats);
        return this;
    }

    withHand(cards) {
        this.hero.hand = cards;
        return this;
    }

    withDeck(cards) {
        this.hero.deck = cards;
        return this;
    }

    build() {
        return this.hero;
    }
}
