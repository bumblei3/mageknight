import { describe, it, expect, beforeEach } from 'vitest';
import { SaveManager } from '../js/persistence/SaveManager.js';
import { Unit } from '../js/unit.js';

// Helper to create minimal valid save state
const createValidSaveState = (overrides = {}) => ({
    version: 1,
    hero: {
        name: 'TestHero',
        level: 1,
        fame: 0,
        reputation: 0,
        armor: 0,
        movementPoints: 0,
        attackPoints: 0,
        blockPoints: 0,
        influencePoints: 0,
        healingPoints: 0,
        handLimit: 5,
        commandLimit: 0,
        position: { q: 0, r: 0 },
        deck: [],
        hand: [],
        discard: [],
        wounds: [],
        crystals: {},
        skills: [],
        tempMana: [],
        units: [],
    },
    enemies: [],
    combat: null,
    hexGrid: null,
    time: { round: 1, timeOfDay: 'day' },
    statistics: {},
    achievements: { unlocked: [] },
    turn: null,
    timestamp: Date.now(),
    ...overrides,
});

describe('Persistence System', () => {

    beforeEach(() => {
        localStorage.clear();
    });

    describe('SaveManager', () => {
        it('should save data to localStorage', () => {
            const data = createValidSaveState({ timestamp: 12345 });
            const success = SaveManager.saveGame('test', data);
            expect(success).toBe(true);

            const raw = localStorage.getItem('test');
            expect(raw).toBeTruthy();
            const parsed = JSON.parse(raw);
            expect(parsed.timestamp).toBe(12345);
        });

        it('should load data from localStorage', () => {
            const data = createValidSaveState({ timestamp: 12345 });
            SaveManager.saveGame('test', data);

            const loaded = SaveManager.loadGame('test');
            expect(loaded.timestamp).toBe(12345);
        });

        it('should return null if save does not exist', () => {
            const loaded = SaveManager.loadGame('nonexistent');
            expect(loaded).toBeNull();
        });

        // SaveLoadModal relies on getSaveMeta to render slot info; it must
        // exist (its absence threw in updateSlots and the dialog never opened).
        it('getSaveMeta derives hero/turn/timestamp from the stored state', () => {
            const data = createValidSaveState({
                timestamp: 12345,
                hero: { ...createValidSaveState().hero, name: 'Goldyx', level: 3 },
                // TurnStateSchema strips turn.turnNumber on save; the stored
                // round counter (time.round) is what the slot dialog shows.
                time: { round: 7, timeOfDay: 'day' }
            });
            expect(SaveManager.saveGame('meta_slot', data)).toBe(true);

            const meta = SaveManager.getSaveMeta('meta_slot');
            expect(meta).not.toBeNull();
            expect(meta.timestamp).toBe(12345);
            expect(meta.heroName).toBe('Goldyx');
            expect(meta.heroLevel).toBe(3);
            expect(meta.turn).toBe(7);
        });

        it('getSaveMeta returns null for missing or corrupt saves', () => {
            expect(SaveManager.getSaveMeta('nonexistent')).toBeNull();
            localStorage.setItem('corrupt', 'not json');
            expect(SaveManager.getSaveMeta('corrupt')).toBeNull();
        });

    });

    describe('Unit Serialization', () => {
        it('should serialize and deserialize a Unit', () => {
            const unit = new Unit('peasants');
            unit.takeWound(); // Modify state
            unit.ready = false;

            const state = unit.getState();
            expect(state.type).toBe('peasants');
            expect(state.wounds).toBe(1);
            expect(state.ready).toBe(false);

            const newUnit = Unit.fromState(state);
            expect(newUnit.type).toBe('peasants');
            expect(newUnit.wounds).toBe(1);
            expect(newUnit.ready).toBe(false);
            // Check immutable info restored
            expect(newUnit.getArmor()).toBe(3);
        });
    });
});