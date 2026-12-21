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

    describe('getElementIcon', () => {
        it('should return fire icon for fire element', () => {
            expect(combatUIManager.getElementIcon('fire')).toBe('🔥');
        });

        it('should return ice icon for ice element', () => {
            expect(combatUIManager.getElementIcon('ice')).toBe('❄️');
        });

        it('should return cold_fire icon for cold_fire element', () => {
            expect(combatUIManager.getElementIcon('cold_fire')).toBe('🔥❄️');
        });

        it('should return physical icon for physical element', () => {
            expect(combatUIManager.getElementIcon('physical')).toBe('⚔️');
        });

        it('should return holy icon for holy element', () => {
            expect(combatUIManager.getElementIcon('holy')).toBe('✨');
        });

        it('should return physical icon for unknown element', () => {
            expect(combatUIManager.getElementIcon('unknown')).toBe('⚔️');
        });

        it('should return physical icon for undefined element', () => {
            expect(combatUIManager.getElementIcon(undefined)).toBe('⚔️');
        });
    });

    describe('updateCombatTotals - Prediction Display', () => {
        const setupPredictionMock = (prediction) => {
            mockUI.game.combat.getPredictedOutcome = () => prediction;
        };

        it('should render prediction with elemental efficiency warnings in totalsDiv', () => {
            const prediction = {
                expectedWounds: 2,
                poisonWounds: 0,
                isPoisoned: false,
                enemiesDefeated: ['Orc'],
                totalEnemyAttack: 6,
                elementalEfficiencyWarnings: ['Feuer-Angriff gegen Drache nur 50% wirksam (Resistenz)'],
                blockEfficiencyWarnings: ['Eis-Block gegen Feuer-Angriff nur 50% wirksam'],
                assassinRestriction: false
            };
            setupPredictionMock(prediction);

            combatUIManager.updateCombatTotals(5, 3, COMBAT_PHASES.RANGED);

            expect(totalsDiv.innerHTML).toContain('efficiency-warning');
            expect(totalsDiv.innerHTML).toContain('Feuer-Angriff gegen Drache');
            expect(totalsDiv.innerHTML).toContain('Eis-Block gegen Feuer-Angriff');
        });

        it('should render prediction with Assassin warning in totalsDiv', () => {
            const prediction = {
                expectedWounds: 3,
                poisonWounds: 0,
                isPoisoned: false,
                enemiesDefeated: [],
                totalEnemyAttack: 8,
                elementalEfficiencyWarnings: [],
                blockEfficiencyWarnings: [],
                assassinRestriction: true
            };
            setupPredictionMock(prediction);

            combatUIManager.updateCombatTotals(4, 2, COMBAT_PHASES.ATTACK);

            expect(totalsDiv.innerHTML).toContain('prediction-warning');
            // DE Attentäter / EN Assassin
            expect(totalsDiv.innerHTML).toMatch(/Attentäter|Assassin/i);
        });

        it('should render prediction with poison warning in totalsDiv', () => {
            const prediction = {
                expectedWounds: 2,
                poisonWounds: 4,
                isPoisoned: true,
                enemiesDefeated: [],
                totalEnemyAttack: 5,
                elementalEfficiencyWarnings: [],
                blockEfficiencyWarnings: [],
                assassinRestriction: false
            };
            setupPredictionMock(prediction);

            combatUIManager.updateCombatTotals(4, 2, COMBAT_PHASES.ATTACK);

            expect(totalsDiv.innerHTML).toContain('poison-warning');
            // DE GIFT / EN POISON
            expect(totalsDiv.innerHTML).toMatch(/GIFT|POISON/i);
        });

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

            combatUIManager.updateCombatTotals(5, 5, COMBAT_PHASES.ATTACK);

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
        it('should render enemy with Assassin icon', () => {
            const enemy = new MockEnemy({ 
                id: 'e1', 
                name: 'Assassin', 
                assassin: true,
                armor: 4,
                attack: 5
            });

            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="assassin"');
            expect(el.innerHTML).toContain('🗡️');
        });

        it('should render enemy with Vampirism icon', () => {
            const enemy = new MockEnemy({ 
                id: 'e1', 
                name: 'Vampire', 
                vampiric: true,
                armor: 4
            });

            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="vampiric"');
            expect(el.innerHTML).toContain('🧛');
        });

        it('should render enemy with Poison icon', () => {
            const enemy = new MockEnemy({ 
                id: 'e1', 
                name: 'Venom', 
                poison: true,
                armor: 3
            });

            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="poison"');
            expect(el.innerHTML).toContain('🤢');
        });

        it('should render enemy with Fortified icon', () => {
            const enemy = new MockEnemy({ 
                id: 'e1', 
                name: 'Fortified', 
                fortified: true,
                armor: 5
            });

            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="fortified"');
            expect(el.innerHTML).toContain('🏰');
        });

        it('should render enemy with Swift icon', () => {
            const enemy = new MockEnemy({ 
                id: 'e1', 
                name: 'Swift', 
                swift: true,
                armor: 3
            });

            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="swift"');
            expect(el.innerHTML).toContain('💨');
        });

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

        it('should render boss enemy with health bar', () => {
            const enemy = new MockEnemy({ 
                id: 'boss1', 
                name: 'Volkare', 
                isBoss: true,
                armor: 10,
                currentHealth: 30,
                maxHealth: 50,
                color: '#ef4444'
            });

            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.classList.contains('boss-card')).toBe(true);
            expect(el.innerHTML).toContain('boss-health-bar');
            expect(el.innerHTML).toContain('30/50 HP');
        });

        it('should render enemy with Brutal icon', () => {
            const enemy = new MockEnemy({ brutal: true });
            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="brutal"');
            expect(el.innerHTML).toContain('👹');
        });

        it('should render enemy with Paralyze icon', () => {
            const enemy = new MockEnemy({ paralyze: true });
            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="paralyze"');
            expect(el.innerHTML).toContain('⚡');
        });

        it('should render enemy with Cumbersome icon', () => {
            const enemy = new MockEnemy({ cumbersome: true });
            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="cumbersome"');
            expect(el.innerHTML).toContain('🏋️');
        });

        it('should render enemy with Summoner icon', () => {
            const enemy = new MockEnemy({ summoner: true });
            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="summoner"');
            expect(el.innerHTML).toContain('🦇');
        });

        it('should render enemy with Elusive icon', () => {
            const enemy = new MockEnemy({ elusive: true });
            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="elusive"');
            expect(el.innerHTML).toContain('👤');
        });

        it('should render enemy with Boss icon', () => {
            const enemy = new MockEnemy({ isBoss: true });
            const el = combatUIManager.renderEnemy(enemy, 'attack', null);
            
            expect(el.innerHTML).toContain('data-tooltip-key="boss"');
            expect(el.innerHTML).toContain('👑');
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