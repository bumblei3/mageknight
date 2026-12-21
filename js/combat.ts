import { StatusEffectManager } from './statusEffects';
import { COMBAT_PHASES } from './constants';
import { logger } from './logger';
import { t } from './i18n/index';
import { BlockingEngine } from './combat/BlockingEngine';
import { DamageSystem } from './combat/DamageSystem';
import { CombatCombos } from './combat/CombatCombos';
import { CombatPredictor } from './combat/CombatPredictor';
import { RangedPhase } from './combat/RangedPhase';
import { AttackPhase } from './combat/AttackPhase';
import { Hero } from './hero';
import { Enemy } from './enemy';
import { Card } from './card';

export const COMBAT_PHASE = COMBAT_PHASES;

export interface CombatState {
    phase: string;
    enemies: any[];
    defeatedEnemies: Enemy[];
    blockedEnemies: string[];
    totalDamage: number;
    woundsReceived: number;
    [key: string]: any;
}

export interface CombatStartResult {
    phase: string;
    enemies: Enemy[];
    message: string;
}

export interface PhaseResult {
    phase?: string;
    message?: string;
    totalDamage?: number;
    blockedEnemies?: string[];
    unblockedEnemies?: any[];
    woundsReceived?: number;
    paralyzeTriggered?: boolean;
    error?: string;
    nextPhase?: string;
    waitingForAssignment?: boolean;
    victory?: boolean;
    defeat?: boolean;
    defeatedEnemies?: Enemy[];
    remainingEnemies?: Enemy[];
    fameGained?: number;
    poisonWounds?: number;
}

export interface BlockResult {
    success: boolean;
    blocked?: boolean;
    message?: string;
    error?: string;
}

export class Combat {
    hero: Hero;
    enemies: Enemy[];
    enemy: Enemy;
    phase: string;
    defeatedEnemies: Enemy[];
    blockedEnemies: Set<string>;
    unblockedEnemies: Enemy[] = [];
    totalDamage: number;
    woundsReceived: number;
    paralyzeTriggered: boolean = false;

    statusEffects: any;
    blockingEngine: any;
    damageSystem: any;
    rangedPhaseController: any;
    attackPhaseController: any;

    summonedEnemies: Map<string, Enemy>;
    onComplete?: (result: PhaseResult) => void;

    constructor(hero: Hero, enemies: Enemy | Enemy[], onComplete?: (result: PhaseResult) => void) {
        this.hero = hero;
        this.enemies = Array.isArray(enemies) ? enemies : [enemies];
        this.onComplete = onComplete;
        this.enemy = this.enemies[0];
        this.phase = COMBAT_PHASES.NOT_IN_COMBAT;
        this.defeatedEnemies = [];
        this.blockedEnemies = new Set();
        this.totalDamage = 0;
        this.woundsReceived = 0;

        this.statusEffects = new StatusEffectManager();

        this.blockingEngine = new BlockingEngine();
        this.damageSystem = new DamageSystem();

        this.rangedPhaseController = new RangedPhase(this);
        this.attackPhaseController = new AttackPhase(this);

        this.summonedEnemies = new Map();
    }

    start(): CombatStartResult {
        logger.info(`Combat started against ${this.enemies.length} enemies`);
        this.damageSystem.reset();
        this.phase = COMBAT_PHASES.RANGED;
        return {
            phase: this.phase,
            enemies: this.enemies,
            message: t('combat.message', { count: this.enemies.length }) + ' ' + t('ui.phases.ranged') + '.'
        };
    }

    rangedPhase(): any {
        return this.rangedPhaseController.update(this.enemies);
    }

    rangedAttackEnemy(enemy: Enemy, rangedValue: number, siegeValue: number, element = 'physical'): any {
        return this.rangedPhaseController.executeAttack(enemy, rangedValue, siegeValue, element);
    }

    endRangedPhase(): PhaseResult {
        if (this.phase !== COMBAT_PHASES.RANGED) {
            return { error: t('ui.phases.ranged') };
        }

        if (this.enemies.length === 0) {
            return this.endCombat();
        }

        this.handleSummoning();

        this.phase = COMBAT_PHASES.BLOCK;
        return {
            phase: this.phase,
            message: t('combat.blockStarted')
        };
    }

    handleSummoning(): void {
        this.rangedPhaseController.handleSummoning(this.enemies, this.defeatedEnemies);
    }

    blockPhase(): PhaseResult {
        if (this.phase !== COMBAT_PHASES.BLOCK) {
            return { error: t('ui.phases.block') };
        }

        this.totalDamage = 0;
        this.enemies.forEach(enemy => {
            if (!this.blockedEnemies.has(enemy.id)) {
                this.totalDamage += enemy.getEffectiveAttack();
            }
        });

        return {
            totalDamage: this.totalDamage,
            blockedEnemies: Array.from(this.blockedEnemies),
            message: t('combat.totalDamage', { amount: this.totalDamage })
        };
    }

    blockEnemy(enemy: Enemy, blockInput: any, movementPoints = 0): BlockResult {
        if (this.phase !== COMBAT_PHASES.BLOCK) {
            return { success: false, error: t('ui.phases.block') };
        }

        if (this.blockedEnemies.has(enemy.id)) {
            return { success: false, message: t('combat.alreadyBlocked') };
        }

        const result = this.blockingEngine.calculateBlock(enemy, blockInput, movementPoints);

        if (result.success && result.blocked) {
            this.blockedEnemies.add(enemy.id);
        }

        return result;
    }

    endBlockPhase(): PhaseResult {
        if (this.phase !== COMBAT_PHASES.BLOCK) {
            return { error: t('ui.phases.block') };
        }

        this.phase = COMBAT_PHASES.DAMAGE;
        return this.damagePhase();
    }

    damagePhase(): PhaseResult {
        if (this.phase !== COMBAT_PHASES.DAMAGE) {
            return { error: t('ui.phases.combat') };
        }

        this.unblockedEnemies = this.enemies.filter(e => !this.blockedEnemies.has(e.id));

        if (this.unblockedEnemies.length === 0) {
            this.phase = COMBAT_PHASES.ATTACK;
            return {
                totalDamage: 0,
                woundsReceived: 0,
                unblockedEnemies: [],
                message: t('combat.damageSkipped'),
                nextPhase: COMBAT_PHASES.ATTACK
            };
        }

        this.totalDamage = this.unblockedEnemies.reduce((sum, e) => sum + e.getEffectiveAttack(), 0);

        return {
            totalDamage: this.totalDamage,
            unblockedEnemies: this.unblockedEnemies as any,
            message: t('combat.assignDamage'),
            nextPhase: COMBAT_PHASES.DAMAGE,
            waitingForAssignment: true
        };
    }

    resolveDamagePhase(): PhaseResult | undefined {
        if (this.phase !== COMBAT_PHASES.DAMAGE) return;

        const activeUnblocked = this.unblockedEnemies.filter(e => !(e as any).damageAssigned);

        const result = this.damageSystem.calculateDamage(this.hero, activeUnblocked);

        this.totalDamage = result.totalDamage;
        this.woundsReceived = result.woundsReceived;
        this.paralyzeTriggered = result.paralyzeTriggered;

        this.phase = COMBAT_PHASES.ATTACK;

        return {
            totalDamage: this.totalDamage,
            woundsReceived: this.woundsReceived,
            paralyzeTriggered: this.paralyzeTriggered,
            message: result.message,
            nextPhase: COMBAT_PHASES.ATTACK
        };
    }

    handleParalyzeEffect(): number {
        if (!this.paralyzeTriggered) return 0;

        const discarded = this.hero.discardNonWoundCards(this.woundsReceived);
        this.paralyzeTriggered = false;
        return discarded;
    }

    attackPhase(): any {
        return this.attackPhaseController.update(this.enemies);
    }

    attackEnemies(attackValue: number, attackElement = 'physical', targetEnemies: Enemy[] | null = null): any {
        return this.attackPhaseController.executeAttack(attackValue, attackElement, targetEnemies);
    }

    /** Destroy enemies outright, ignoring armor (Disintegrate). */
    destroyEnemies(count: number): any {
        return this.attackPhaseController.destroyEnemies(count);
    }

    detectCombo(playedCards: Card[]): any {
        return (CombatCombos as any).detectCombo(playedCards);
    }

    calculateCriticalHit(baseAttack: number, critChance = 0.15): number {
        return (CombatCombos as any).calculateCriticalHit(baseAttack, critChance);
    }

    applyComboBonus(baseValue: number, combo: any): number {
        return (CombatCombos as any).applyComboBonus(baseValue, combo);
    }

    applyEffectToHero(effectType: string, source: any = null): any {
        return this.statusEffects.applyToHero(this.hero, effectType, source);
    }

    applyEffectToEnemy(enemy: Enemy, effectType: string, source: any = null): any {
        return this.statusEffects.applyToEnemy(enemy, effectType, source);
    }

    getHeroEffects(): any {
        return this.statusEffects.getHeroEffects();
    }

    getEnemyEffects(enemy: Enemy): any {
        return this.statusEffects.getEnemyEffects(enemy);
    }

    processPhaseEffects(): any {
        const results: any = {
            heroDamage: 0,
            enemyDamage: [],
            messages: []
        };

        const heroResult = this.statusEffects.processHeroPhaseStart(this.hero);
        if (heroResult && heroResult.damage) {
            results.heroDamage = heroResult.damage;
            results.messages.push(t('combat.heroStatusDamage', { amount: heroResult.damage }));
        }

        const enemyResults = this.statusEffects.processEnemyPhaseStart(this.enemies);
        for (const result of enemyResults) {
            if (result.damage) {
                results.enemyDamage.push({ enemy: result.enemy, damage: result.damage });
                results.messages.push(t('combat.enemyStatusDamage', { enemy: result.enemy.name, amount: result.damage }));
            }
        }

        return results;
    }

    endCombat(): PhaseResult {
        const endResult = this.statusEffects.processCombatEnd(this.hero);
        if (endResult.wounds > 0) {
            for (let i = 0; i < endResult.wounds; i++) {
                this.hero.takeWound();
            }
            this.woundsReceived += endResult.wounds;
        }

        this.statusEffects.clear();
        this.phase = COMBAT_PHASES.COMPLETE;
        const allDefeated = this.enemies.length === 0;
        // Mage Knight core rule: a hero whose wounds fill the hand limit is
        // defeated — even on a killing blow in the same combat.
        const heroDefeated = this.hero.handLimit > 0 && this.hero.wounds.length >= this.hero.handLimit;
        const result: PhaseResult = {
            victory: allDefeated && !heroDefeated,
            defeat: heroDefeated,
            defeatedEnemies: this.defeatedEnemies,
            remainingEnemies: this.enemies,
            woundsReceived: this.woundsReceived,
            fameGained: this.defeatedEnemies.reduce((sum, e) => sum + e.fame, 0),
            poisonWounds: endResult.wounds,
            message: allDefeated ? t('game.victory') : t('combat.combatEnded')
        };

        if (this.onComplete) {
            this.onComplete(result);
        }

        return result;
    }

    getPredictedOutcome(currentAttack = 0, currentBlock = 0): any {
        return (CombatPredictor as any).getPredictedOutcome(this, currentAttack, currentBlock);
    }

    isComplete(): boolean {
        return this.phase === COMBAT_PHASES.COMPLETE;
    }

    getState(): CombatState {
        return {
            phase: this.phase,
            enemies: this.enemies.filter(Boolean).map(e => typeof e.getState === 'function' ? e.getState() : { ...e }),
            defeatedEnemies: this.defeatedEnemies,
            blockedEnemies: Array.from(this.blockedEnemies),
            totalDamage: this.totalDamage,
            woundsReceived: this.woundsReceived
        };
    }

    loadState(state: any): void {
        if (!state) return;
        this.phase = state.phase;

        this.enemies = state.enemies.map((eState: any) => {
            const existing = this.enemies.find(e => e.id === eState.id);
            if (existing) {
                (existing as any).loadState(eState);
                return existing;
            }
            return eState;
        });

        this.defeatedEnemies = state.defeatedEnemies;
        this.blockedEnemies = new Set(state.blockedEnemies);
        this.totalDamage = state.totalDamage;
        this.woundsReceived = state.woundsReceived;
    }
}

export default Combat;
