import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createSpy, createMockUI, setupGlobalMocks } from '../test-mocks.js';
import { CombatUIManager } from '../../js/ui/CombatUIManager.js';
import { TooltipManager } from '../../js/ui/TooltipManager.js';
import { COMBAT_PHASES, ACTION_TYPES } from '../../js/constants.js';

// Mock Unit class
// Mock Enemy class
class MockEnemy {
    constructor(data = {}) {
        this.id = data.id || 'test-enemy';
        this.name = data.name || 'Test Enemy';
        this.armor = data.armor || 3;
        this.attack = data.attack || 4;
        this.fame = data.fame || 2;
        this.assassin = data.assassin || false;
        this.damageAssigned = data.damageAssigned || false;
        this.attackType = data.attackType || 'physical';
        this.abilities = data.abilities || [];
        this.vampiric = data.vampiric || false;
        this.poison = data.poison || false;
        this.fortified = data.fortified || false;
        this.swift = data.swift || false;
        this.brutal = data.brutal || false;
        this.paralyze = data.paralyze || false;
        this.cumbersome = data.cumbersome || false;
        this.summoner = data.summoner || false;
        this.elusive = data.elusive || false;
        this.isBoss = data.isBoss || false;
        this.color = data.color || '#fff';
        this.icon = data.icon || '👹';
        this.currentHealth = data.currentHealth || this.armor;
        this.maxHealth = data.maxHealth || this.armor;
        this.enraged = data.enraged || false;
    }

    getEffectiveAttack() { return this.attack; }
    getBlockRequirement() { return this.armor; }
    getCurrentArmor() { return this.armor; }
    getResistanceMultiplier() { return 1; }
    getHealthPercent() { return this.currentHealth / this.maxHealth; }
    getPhaseName() { return 'Boss'; }
}

describe('CombatUIManager - Coverage Boost', () => {
    let combatUIManager;
    let mockUI;
    let container;
    let totalsDiv;
    let predictionDiv;
    let combatInfoDiv;

    beforeEach(() => {
        setupGlobalMocks();
        
        document.body.innerHTML = `
            <div id="combat-info"></div>
            <div id="combat-units"></div>
            <div id="combat-totals"></div>
            <div id="combat-prediction"></div>
            <div id="combat-phase"></div>
            <div id="execute-attack-btn"></div>
        `;

        mockUI = createMockUI();
        mockUI.game = {
            combat: {
                blockedEnemies: new Set(),
                unblockedEnemies: [],
                getPredictedOutcome: () => null,
                phase: COMBAT_PHASES.RANGED,
                enemies: []
            },
            hero: {
                armor: 2,
                getResistances: () => ({})
            }
        };
        mockUI.elements = {
            combatInfo: document.getElementById('combat-info'),
            combatUnits: document.getElementById('combat-units'),
            combatTotals: document.getElementById('combat-totals'),
            combatPrediction: document.getElementById('combat-prediction'),
            combatPhase: document.getElementById('combat-phase'),
            executeAttackBtn: document.getElementById('execute-attack-btn'),
            playedCards: { getBoundingClientRect: () => ({ top: 0, left: 0, right: 100, bottom: 100 }) },
            handCards: { getBoundingClientRect: () => ({ top: 0, left: 0, right: 100, bottom: 100 }) }
        };

        combatUIManager = new CombatUIManager(mockUI.elements, mockUI);
        
        container = document.getElementById('combat-units');
        totalsDiv = document.getElementById('combat-totals');
        predictionDiv = document.getElementById('combat-prediction');
        combatInfoDiv = document.getElementById('combat-info');
    });

    describe('updateCombatTotals - Prediction Display', () => {
        const setupPredictionMock = (prediction) => {
            mockUI.game.combat.getPredictedOutcome = () => prediction;
        };

        it('should render safe prediction when no wounds expected', () => {
            const prediction = {
                expectedWounds: 0,
                poisonWounds: 0,
                isPoisoned: false,
                enemiesDefeated: ['Goblin'],
                totalEnemyAttack: 1,
                elementalEfficiencyWarnings: [],
                blockEfficiencyWarnings: [],
                assassinRestriction: false
            };
            setupPredictionMock(prediction);

            // After the orc has struck the line would only confuse.
            combatUIManager.updateCombatTotals(5, 5, COMBAT_PHASES.ATTACK);
            expect(totalsDiv.innerHTML).not.toContain('prediction-safe');

            combatUIManager.updateCombatTotals(5, 5, COMBAT_PHASES.BLOCK);
            expect(totalsDiv.innerHTML).toContain('prediction-safe');
            // DE / EN
            expect(totalsDiv.innerHTML).toMatch(/Kein Schaden erwartet|No damage expected/i);
        });

        it('should render defeated enemies list', () => {
            const prediction = {
                expectedWounds: 1,
                poisonWounds: 0,
                isPoisoned: false,
                enemiesDefeated: ['Orc', 'Goblin'],
                totalEnemyAttack: 4,
                elementalEfficiencyWarnings: [],
                blockEfficiencyWarnings: [],
                assassinRestriction: false
            };
            setupPredictionMock(prediction);

            combatUIManager.updateCombatTotals(6, 4, COMBAT_PHASES.ATTACK);

            expect(totalsDiv.innerHTML).toContain('prediction-success');
            expect(totalsDiv.innerHTML).toContain('Orc');
            expect(totalsDiv.innerHTML).toContain('Goblin');
        });

        it('should render block totals in BLOCK phase', () => {
            combatUIManager.updateCombatTotals(0, 5, COMBAT_PHASES.BLOCK);
            expect(totalsDiv.innerHTML).toContain('block-stat');
            expect(totalsDiv.innerHTML).toMatch(/Block|Total Block/);
            expect(totalsDiv.innerHTML).toContain('5');
        });

        it('should render attack totals in ATTACK phase', () => {
            combatUIManager.updateCombatTotals(7, 0, COMBAT_PHASES.ATTACK);
            expect(totalsDiv.innerHTML).toContain('attack-stat');
            expect(totalsDiv.innerHTML).toMatch(/Attack|Angriff|Total Attack/);
            expect(totalsDiv.innerHTML).toContain('7');
        });

        it('should render ranged and siege totals in RANGED phase', () => {
            mockUI.game.combatOrchestrator = {
                combatRangedTotal: 4,
                combatSiegeTotal: 2
            };
            combatUIManager.updateCombatTotals(3, 0, COMBAT_PHASES.RANGED);
            expect(totalsDiv.innerHTML).toContain('ranged-stat');
            expect(totalsDiv.innerHTML).toContain('siege-stat');
            expect(totalsDiv.innerHTML).toMatch(/Fernkampf|Ranged/);
            expect(totalsDiv.innerHTML).toMatch(/Belagerung|Siege/);
        });
    });

    describe('Combat Enemy Rendering', () => {

        it('should render enemy with correct armor value', () => {
            const enemy = new MockEnemy({ armor: 7 });
            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('7');
        });

        it('should render blocked enemy with blocked badge', () => {
            const enemy = new MockEnemy({ id: 'e1', name: 'Orc', armor: 3 });
            mockUI.game.combat.blockedEnemies = new Set(['e1']);
            
            const el = combatUIManager.renderEnemy(enemy, 'block', null);
            
            expect(el.classList.contains('blocked-enemy')).toBe(true);
            // i18n: DE "[GEBLOCKT]" / EN "[BLOCKED]"
            expect(el.querySelector('.blocked-label')?.textContent).toMatch(/\[(GEBLOCKT|BLOCKED)\]/);
        });

    });

    describe('getCombatPhaseName', () => {
        it('should return correct German names for all phases', () => {
            expect(combatUIManager.getCombatPhaseName(COMBAT_PHASES.NOT_IN_COMBAT)).toBe('Kein Kampf');
            expect(combatUIManager.getCombatPhaseName(COMBAT_PHASES.RANGED)).toBe('Fernkampf-Phase');
            expect(combatUIManager.getCombatPhaseName(COMBAT_PHASES.BLOCK)).toBe('Block-Phase');
            expect(combatUIManager.getCombatPhaseName(COMBAT_PHASES.DAMAGE)).toBe('Schadens-Phase');
            expect(combatUIManager.getCombatPhaseName(COMBAT_PHASES.ATTACK)).toBe('Angriffs-Phase');
            expect(combatUIManager.getCombatPhaseName(COMBAT_PHASES.COMPLETE)).toBe('Abgeschlossen');
        });

        it('should return phase key for unknown phase', () => {
            expect(combatUIManager.getCombatPhaseName('unknown')).toBe('unknown');
        });
    });

    describe('getPhaseHint', () => {
        it('should return correct hints for combat phases', () => {
            expect(combatUIManager.getPhaseHint(COMBAT_PHASES.RANGED)).toContain('Fernkampf');
            expect(combatUIManager.getPhaseHint(COMBAT_PHASES.BLOCK)).toContain('Blocke');
            expect(combatUIManager.getPhaseHint(COMBAT_PHASES.ATTACK)).toContain('Angriffs');
        });

        it('should return empty string for unknown phase', () => {
            expect(combatUIManager.getPhaseHint('unknown')).toBe('');
        });
    });
});