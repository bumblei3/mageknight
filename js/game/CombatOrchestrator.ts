import { Combat } from '../combat';
import { eventBus } from '../eventBus';
import { resolveCardChoice } from './cardChoiceFlow';
import { GAME_EVENTS, COMBAT_PHASES } from '../constants';
import { t } from '../i18n/index';
import Enemy, { ENEMY_DEFINITIONS } from '../enemy';
import { Card } from '../card';
import { Unit } from '../unit';

export interface BlockSource {
    value: number;
    element: string;
    /** Ice Block (Cold Toughness): counts as cold fire, full efficiency on any element. */
    iceBlock?: boolean;
}

interface CombatResult {
    victory: boolean;
    enemy?: Enemy;
    defeat?: boolean;
}

export interface EnemyData {
    id: string;
    name: string;
    defensive?: boolean;
    position?: { q: number; r: number };
    attack?: number;
    getBlockRequirement?: () => number;
    cumbersome?: boolean;
    [key: string]: unknown;
}

const CONQUERABLE_SITE_TYPES = new Set([
    'dungeon',
    'ruin',
    'ruins',
    'tomb',
    'labyrinth',
    'spawning_grounds',
    'keep',
    'mage_tower',
    'mine',
    'den',
    'magic_glade',
]);

export class CombatOrchestrator {
    private game: any; // TODO: Replace with proper Game interface
    public combatAttackTotal: number;
    public combatBlockTotal: number;
    public activeBlocks: BlockSource[];
    public combatRangedTotal: number;
    public combatSiegeTotal: number;
    /** Attack value per element from the cards played this fight (element keys). */
    public combatAttackElements: Record<string, number>;
    /** Area attacks (`area` / `target: 'all'`): resolved against every enemy on its own. */
    public combatAreaStrikes: Array<{ value: number; element: string }>;
    /** Attack value per element from ranged/siege cards of this fight. */
    public combatRangedElements: Record<string, number>;
    /** Enemies to destroy outright at attack resolution (Disintegrate). */
    public pendingDestroyEnemies: number;
    /** Burning Shield fire attacks, resolved as their own attack pass. */
    public pendingFireAttacks: number[];
    /** Fame from enemies defeated mid-fight (ranged kills), awarded once at combat end. */
    public pendingFameGained: number = 0;
    /** Site under the hero when this fight started. Null when the hex has nothing to conquer. */
    private combatSite: any = null;
    /** True after initiateCombat looked at the hero hex, so a stale currentSite is ignored. */
    private combatSiteKnown = false;

    constructor(game: any) {
        this.game = game;
        this.combatAttackTotal = 0;
        this.combatBlockTotal = 0;
        this.activeBlocks = [];
        this.combatRangedTotal = 0;
        this.combatSiegeTotal = 0;
        this.combatAttackElements = {};
        this.combatAreaStrikes = [];
        this.combatRangedElements = {};
        this.pendingDestroyEnemies = 0;
        this.pendingFireAttacks = [];
    }

    /**
     * Element of the biggest attack contribution this fight. Cards without an
     * `element` count as physical, so a fight without elemental cards behaves
     * exactly as before.
     */
    getDominantAttackElement(): string {
        let best = 'physical';
        let bestValue = 0;
        for (const [element, value] of Object.entries(this.combatAttackElements)) {
            if (value > bestValue) {
                best = element;
                bestValue = value;
            }
        }
        return best;
    }

    /** Element of the biggest ranged/siege contribution this fight. */
    getDominantRangedElement(): string {
        let best = 'physical';
        let bestValue = 0;
        for (const [element, value] of Object.entries(this.combatRangedElements)) {
            if (value > bestValue) {
                best = element;
                bestValue = value;
            }
        }
        return best;
    }

    /**
     * Crash-recovery reset (called by errorBoundary attemptSoftReset via
     * `game.combatOrchestrator?.reset?.()`): drops the fight without
     * rewards, returns to 'playing', and hides combat UI so the game is
     * playable again. Safe to call when no combat is active.
     */
    reset(): void {
        this.resetCombatAccumulators();
        this.game.combat = null;
        if (this.game.gameState === 'combat') {
            this.game.gameState = 'playing';
        }
        this.game.ui?.hideCombatPanel?.();
        this.game.actionBarManager?.render?.();
        this.game.updateStats?.();
        this.game.updatePhaseIndicator?.();
    }

    /** Reset the per-fight attack bookkeeping. */
    private resetCombatAccumulators(): void {
        this.combatAttackTotal = 0;
        this.combatBlockTotal = 0;
        this.combatRangedTotal = 0;
        this.combatSiegeTotal = 0;
        this.combatAttackElements = {};
        this.combatAreaStrikes = [];
        this.combatRangedElements = {};
        this.pendingDestroyEnemies = 0;
        this.pendingFireAttacks = [];
        this.activeBlocks = [];
        this.pendingFameGained = 0;
    }

    playCardInCombat(index: number, card: Card, useStrong: boolean = false): void {
        if (!this.game.combat || card.isWound()) return;

        // Wrong-phase upright plays used to silently consume the card with
        // no effect (e.g. an attack card during Block). Reject pure
        // combat-pool mismatches up front and keep the card in hand;
        // utility effects (heal/draw/crystal/...) still resolve in combat.
        if (this.isWastedInPhase(card, useStrong)) {
            const message =
                t('combat.wrongPhaseCard', { card: card.name }) ||
                `${card.name} wirkt in dieser Kampfphase nicht — Karte bleibt auf der Hand.`;
            this.game.addLog(message, 'warning');
            this.game.showToast?.(message, 'warning');
            this.game.sound?.error?.();
            return;
        }

        if (this.game.actionManager) {
            this.game.actionManager.saveCheckpoint();
        }

        const result = this.game.hero.playCard(index, useStrong, this.game.timeManager.isNight());
        if (!result) return;

        if (this.game.ui && this.game.ui.elements && this.game.ui.elements.playedCards) {
            const rect = this.game.ui.elements.playedCards.getBoundingClientRect();
            if (this.game.particleSystem) {
                this.game.particleSystem.playCardEffect(rect.right - 50, rect.top + 75, result.card.color);
            }
        }

        const phase = this.game.combat.phase;
        if (phase === COMBAT_PHASES.BLOCK && result.effect.block) {
            this.combatBlockTotal += result.effect.block;
            this.activeBlocks.push({
                value: result.effect.block,
                element: result.effect.element || 'physical',
                // Cold Toughness: the block counts as cold fire (full efficiency).
                iceBlock: !!result.effect.iceBlock
            });
        } else if (phase === COMBAT_PHASES.RANGED) {
            const element = (result.effect.element as string) || 'physical';
            if (result.effect.siege) {
                this.combatSiegeTotal += (result.effect.attack || 0);
            } else if (result.card.type === 'spell' || result.effect.ranged) {
                this.combatRangedTotal += (result.effect.attack || 0);
            }
            this.combatRangedElements[element] =
                (this.combatRangedElements[element] || 0) + (result.effect.attack || 0);
        } else if ((phase === COMBAT_PHASES.ATTACK || phase === COMBAT_PHASES.DAMAGE) && result.effect.attack) {
            const element = (result.effect.element as string) || 'physical';
            if (result.effect.area || result.effect.target === 'all') {
                // Area attacks are resolved against each enemy separately instead
                // of pooling their value into one strike.
                this.combatAreaStrikes.push({ value: result.effect.attack, element });
            } else {
                this.combatAttackTotal += result.effect.attack;
            }
            this.combatAttackElements[element] = (this.combatAttackElements[element] || 0) + result.effect.attack;
        }

        // Burning Shield: a fire attack that rides along on the block, not on
        // the attack pool. Resolved in its own attack pass, after the main one.
        if (result.effect.fireAttack) {
            const fireValue = Number(result.effect.fireAttack) || 0;
            if (fireValue > 0 && (phase === COMBAT_PHASES.BLOCK || phase === COMBAT_PHASES.ATTACK)) {
                this.pendingFireAttacks.push(fireValue);
            }
        }

        if (
            (phase === COMBAT_PHASES.ATTACK || phase === COMBAT_PHASES.DAMAGE) &&
            result.effect.destroyEnemy
        ) {
            this.pendingDestroyEnemies += Number(result.effect.destroyEnemy) || 0;
        }

        this.game.addLog(t('combat.cardPlayed', { card: result.card.name }), 'combat');
        if (this.game.ui) {
            this.game.ui.addPlayedCard(result.card, result.effect);
        }

        // Wish / Improvisation ask the player before they resolve
        resolveCardChoice(this.game, result);

        eventBus.emit(GAME_EVENTS.CARD_PLAYED, { combat: true });

        if (this.game.ui) {
            this.game.ui.showPlayArea();
        }

        this.game.renderHand();
        this.game.updateStats();
        this.updateCombatTotals();
    }

    /** Effect the card would apply for the chosen variant, without playing it. */
    previewEffect(card: Card, useStrong: boolean): any {
        try {
            return (
                (typeof (card as any)?.getEffect === 'function'
                    ? (card as any).getEffect(useStrong)
                    : useStrong
                      ? (card as any)?.strongEffect
                      : (card as any)?.basicEffect) || {}
            );
        } catch {
            return (card as any)?.basicEffect || {};
        }
    }

    /**
     * True when an upright combat play would consume the card for nothing:
     * the previewed effect only feeds combat pools the current phase does
     * not count, and carries no utility effect (heal/draw/crystal/...) that
     * still resolves in combat. Unknown/empty previews are never wasted.
     */
    isWastedInPhase(card: Card, useStrong: boolean): boolean {
        const phase = this.game.combat?.phase;
        if (!phase) return false;
        const effect = this.previewEffect(card, useStrong);
        const UTILITY_KEYS = [
            'healing', 'heal', 'draw', 'mana', 'manaToken', 'mana_token', 'crystal',
            'handLimitBonus', 'hand_limit', 'enhanceNext', 'enhance_next',
            'summonUnit', 'summon_unit', 'extraTurn', 'extra_turn',
            'spellEffect', 'spell_effect', 'wish', 'copyCard', 'copy_card'
        ];
        if (UTILITY_KEYS.some((k) => effect[k])) return false;

        const applies =
            (phase === COMBAT_PHASES.BLOCK && (!!effect.block || !!effect.fireAttack)) ||
            (phase === COMBAT_PHASES.RANGED &&
                (!!effect.siege || !!effect.ranged || ((card as any)?.type === 'spell' && !!effect.attack))) ||
            ((phase === COMBAT_PHASES.ATTACK || phase === COMBAT_PHASES.DAMAGE) &&
                (!!effect.attack || !!effect.destroyEnemy));
        if (applies) return false;

        const POOL_KEYS = ['attack', 'block', 'ranged', 'siege', 'movement', 'move', 'influence'];
        return POOL_KEYS.some((k) => effect[k]);
    }

    /**
     * Sideways play inside combat: +1 block in Block phase, +1 attack in
     * Attack/Damage phase, +1 ranged in Ranged phase. Other sideways types
     * (movement/influence) are rejected without consuming the card.
     */
    playCardSidewaysInCombat(index: number, effectType: string): any {
        if (!this.game.combat) return null;
        const card = this.game.hero?.hand?.[index];
        if (!card || (typeof card.isWound === 'function' ? card.isWound() : card.isWound)) return null;

        const phase = this.game.combat.phase;
        const expected =
            phase === COMBAT_PHASES.BLOCK
                ? 'block'
                : phase === COMBAT_PHASES.RANGED ||
                    phase === COMBAT_PHASES.ATTACK ||
                    phase === COMBAT_PHASES.DAMAGE
                  ? 'attack'
                  : null;
        if (!expected || effectType !== expected) {
            const message =
                t('combat.sidewaysWrongPhase', { expected: expected || '—' }) ||
                'Seitlich ist in dieser Phase nicht möglich.';
            this.game.addLog(message, 'warning');
            this.game.showToast?.(message, 'warning');
            return null;
        }

        if (this.game.actionManager) {
            this.game.actionManager.saveCheckpoint();
        }
        const result = this.game.hero.playCardSideways(index, effectType);
        if (!result) return null;

        if (phase === COMBAT_PHASES.BLOCK) {
            this.combatBlockTotal += 1;
            this.activeBlocks.push({ value: 1, element: 'physical' });
        } else if (phase === COMBAT_PHASES.RANGED) {
            this.combatRangedTotal += 1;
            this.combatRangedElements['physical'] = (this.combatRangedElements['physical'] || 0) + 1;
        } else {
            this.combatAttackTotal += 1;
            this.combatAttackElements['physical'] = (this.combatAttackElements['physical'] || 0) + 1;
        }

        this.game.addLog(
            t('combat.sidewaysPlayed', { card: result.card.name, effect: effectType }) ||
                `${result.card.name} seitlich gespielt: +1 ${effectType}`,
            'combat'
        );
        if (this.game.ui) {
            this.game.ui.addPlayedCard?.(result.card, result.effect);
            this.game.ui.showPlayArea?.();
        }
        eventBus.emit(GAME_EVENTS.CARD_PLAYED, { combat: true, sideways: true });
        this.game.renderHand();
        this.game.updateStats();
        this.updateCombatTotals();
        return result;
    }

    renderUnitsInCombat(): void {
        if (!this.game.combat || !this.game.ui) return;
        const units = this.game.hero.units;
        const onUnitClick = this.game.combat.phase === COMBAT_PHASES.DAMAGE
            ? (unit: any) => this.assignDamageToUnit(unit)
            : (unit: any) => this.activateUnitInCombat(unit);
        this.game.ui.renderUnitsInCombat(units, this.game.combat.phase, onUnitClick);
    }

    activateUnitInCombat(unit: Unit): void {
        if (!this.game.combat) return;
        const result = this.game.combat.activateUnit(unit);
        if (result.success) {
            this.game.addLog(result.message, 'combat');
            if (this.game.hexGrid && this.game.particleSystem) {
                const heroPixel = this.game.hexGrid.axialToPixel(this.game.hero.position.q, this.game.hero.position.r);
                this.game.particleSystem.buffEffect(heroPixel.x, heroPixel.y);
            }
            this.renderUnitsInCombat();
            this.game.updateStats();
        } else {
            this.game.addLog(result.message, 'info');
        }
    }

    endBlockPhase(): void {
        if (!this.game.combat) return;

        this.game.combat.blockEnemy(this.game.combat.enemy, this.combatBlockTotal);

        if (this.game.actionManager) this.game.actionManager.clearHistory();

        const result = this.game.combat.endBlockPhase();

        if (result.waitingForAssignment) {
            this.game.addLog(result.message, 'info');
            this.combatBlockTotal = 0;
            this.activeBlocks = [];

            this.game.updatePhaseIndicator();
            this.updateCombatInfo();
            this.renderUnitsInCombat();
            return;
        }

        this.handleDamageResults(result);

        this.combatBlockTotal = 0;
        this.activeBlocks = [];
        this.renderUnitsInCombat();
        this.game.updatePhaseIndicator();
        this.game.updateStats();
        this.updateCombatTotals();
    }

    assignDamageToUnit(unit: any): void {
        if (!this.game.combat) return;

        const result = this.game.combat.assignDamageToUnit(unit);

        if (result.success) {
            this.game.addLog(result.message, 'warning');

            if (result.unitDestroyed && this.game.particleSystem) {
                this.game.particleSystem.triggerShake(8, 0.4);
                this.game.particleSystem.freeze(0.1);
                if (this.game.haptics) this.game.haptics(80);
            }

            this.updateCombatInfo();
            this.renderUnitsInCombat();
            this.game.updateStats();
        } else {
            this.game.addLog(result.message, 'error');
        }
    }

    resolveDamagePhase(): void {
        if (!this.game.combat) return;

        const result = this.game.combat.resolveDamagePhase();
        if (result) {
            this.handleDamageResults(result);
            this.updateCombatInfo();
            this.game.updateStats();
            this.game.updatePhaseIndicator();
            this.renderUnitsInCombat();
        }
    }

    handleDamageResults(result: any): void {
        if (this.game.hexGrid && this.game.particleSystem) {
            const heroPixel = this.game.hexGrid.axialToPixel(this.game.hero.position.q, this.game.hero.position.r);
            this.game.particleSystem.damageSplatter(heroPixel.x, heroPixel.y, result.woundsReceived);

            const shakeIntensty = Math.min(15, result.woundsReceived * 3);
            this.game.particleSystem.triggerShake(shakeIntensty, 0.4);
            this.game.particleSystem.freeze(0.05);

            this.game.particleSystem.createDamageNumber(heroPixel.x, heroPixel.y - 20, result.woundsReceived, result.woundsReceived > 1);
        }

        eventBus.emit(GAME_EVENTS.COMBAT_DAMAGE, {
            targetPos: this.game.hero.position,
            amount: result.woundsReceived,
            targetType: 'hero'
        });

        if (result.paralyzeTriggered) {
            const discarded = this.game.combat.handleParalyzeEffect();
            if (discarded > 0) {
                this.game.addLog(t('combat.paralyzeDiscard', { count: discarded }), 'warning');
                if (this.game.hexGrid && this.game.particleSystem) {
                    const heroPixel = this.game.hexGrid.axialToPixel(this.game.hero.position.q, this.game.hero.position.r);
                    this.game.particleSystem.createFloatingText(
                        heroPixel.x,
                        heroPixel.y,
                        `-${discarded} Karten (Versteinert)`,
                        '#ef4444'
                    );
                }
            }
        }

        // Chaos Embrace (Arythea): the hero suffers one fewer wound per combat.
        // `combat.woundsReceived` is authoritative; the result object only
        // carries it on the damage-resolution path.
        const woundsThisFight = this.game.combat?.woundsReceived ?? result.woundsReceived ?? 0;
        const chaosReduction = this.game.hero.getChaosEmbraceReduction();
        if (chaosReduction > 0 && woundsThisFight > 0) {
            const healed = this.game.hero.vampiricHeal(chaosReduction);
            if (healed > 0) {
                this.game.addLog(t('combat.chaosEmbrace', { amount: healed }), 'success');
            }
        }

        this.game.addLog(result.message, 'combat');
    }

    executeAttackAction(): void {
        if (!this.game.combat) return;

        if (this.game.combat.phase === COMBAT_PHASES.RANGED) {
            // Save checkpoint before ending ranged phase
            if (this.game.actionManager) this.game.actionManager.saveCheckpoint();
            this.endRangedPhase();
            return;
        }

        if (this.game.combat.phase === COMBAT_PHASES.BLOCK) {
            // Save checkpoint before ending block phase
            if (this.game.actionManager) this.game.actionManager.saveCheckpoint();
            this.endBlockPhase();
            return;
        }

        if (this.game.combat.phase === COMBAT_PHASES.DAMAGE) {
            this.resolveDamagePhase();
            return;
        }

        if (this.game.combat.phase !== COMBAT_PHASES.ATTACK) return;

        if (this.game.actionManager) this.game.actionManager.clearHistory();

        const attackElement = this.getDominantAttackElement();

        // Pain Weave (Arythea): +1 attack per wound, read at resolution time
        // because wounds can change during the fight (blood_rage, dark_pact).
        const painWeaveBonus = this.game.hero.getPainWeaveBonus();
        if (painWeaveBonus > 0) {
            this.game.addLog(t('combat.painWeave', { amount: painWeaveBonus }), 'combat');
        }
        const totalAttack = this.combatAttackTotal + painWeaveBonus;

        if (this.game.hexGrid && this.game.particleSystem) {
            const pixelPos = this.game.hexGrid.axialToPixel(this.game.combat.enemy.position.q, this.game.combat.enemy.position.r);
            this.game.particleSystem.combatClashEffect(pixelPos.x, pixelPos.y, attackElement);

            if (totalAttack > 0) {
                this.game.particleSystem.createDamageNumber(pixelPos.x, pixelPos.y, totalAttack, totalAttack >= 5);

                if (totalAttack >= 4) {
                    this.game.particleSystem.triggerShake(Math.min(10, totalAttack), 0.3);
                    this.game.particleSystem.freeze(0.05);
                }
            }
        }

        // Disintegrate: destroy enemies outright, ignoring armor
        let fameGainedTotal = 0;
        if (this.pendingDestroyEnemies > 0) {
            const destroyResult = this.game.combat.destroyEnemies(this.pendingDestroyEnemies);
            fameGainedTotal += destroyResult?.fameGained || 0;
            if (destroyResult && destroyResult.message) {
                this.game.addLog(destroyResult.message, destroyResult.success ? 'success' : 'warning');
            }
            this.pendingDestroyEnemies = 0;
        }

        // Area attacks (area / target: 'all') hit every enemy on its own
        this.combatAreaStrikes.forEach((strike) => {
            [...this.game.combat.enemies].forEach((enemy: any) => {
                const strikeResult = this.game.combat.attackEnemies(strike.value, strike.element, [enemy]);
                fameGainedTotal += strikeResult?.fameGained || 0;
                if (strikeResult && strikeResult.message) {
                    this.game.addLog(strikeResult.message, strikeResult.success ? 'success' : 'warning');
                }
            });
        });
        this.combatAreaStrikes = [];

        const attackResult = this.game.combat.attackEnemies(totalAttack, attackElement);
        fameGainedTotal += attackResult?.fameGained || 0;

        if (totalAttack > 0) {
            eventBus.emit(GAME_EVENTS.COMBAT_DAMAGE, {
                targetPos: this.game.combat.enemy.position,
                amount: totalAttack,
                targetType: 'enemy'
            });
        }

        this.game.addLog(attackResult.message, attackResult.success ? 'success' : 'warning');

        // Burning Shield: the fire attack rides along on the block, so it hits
        // after the main attack pass and before combat ends.
        const fireAttacks = this.pendingFireAttacks;
        this.pendingFireAttacks = [];

        // Soul Stealer: a vampiric artifact heals the hero for each enemy the
        // attack pass defeated.
        if (this.game.hero.vampirism > 0 && this.game.combat) {
            const defeated = this.game.combat.defeatedEnemies.length;
            if (defeated > 0) {
                const healed = this.game.hero.vampiricHeal(defeated);
                if (healed > 0) {
                    this.game.addLog(t('combat.vampiricHeal', { amount: healed }), 'success');
                }
            }
        }

        if (fireAttacks.length > 0 && this.game.combat && this.game.combat.phase === COMBAT_PHASES.ATTACK) {
            fireAttacks.forEach((value) => {
                const fireResult = this.game.combat.attackEnemies(value, 'fire');
                fameGainedTotal += fireResult?.fameGained || 0;
                if (fireResult && fireResult.message) {
                    this.game.addLog(fireResult.message, fireResult.success ? 'success' : 'warning');
                }
            });
            // A fire attack alone can end the fight
            if (this.game.combat.enemies.length === 0) {
                this.onCombatEnd({ victory: true, enemy: this.game.combat.enemy, fameGained: fameGainedTotal });
                return;
            }
        }

        this.onCombatEnd({ victory: attackResult.success, enemy: this.game.combat.enemy, fameGained: fameGainedTotal });
    }

    endRangedPhase(): void {
        if (!this.game.combat) return;
        const result = this.game.combat.endRangedPhase();
        this.game.addLog(result.message, 'combat');

        if (result.phase === COMBAT_PHASES.BLOCK) {
            this.renderUnitsInCombat();
            this.game.updatePhaseIndicator();
            this.game.updateStats();
            this.updateCombatTotals();
        } else if (result.victory) {
            this.onCombatEnd({ victory: true, enemy: this.game.combat.enemy, fameGained: result.fameGained });
        }
    }

    initiateCombat(enemyOrEnemies: any, onEndCallback?: () => void): void {
        if (this.game.combat) return;
        if (!enemyOrEnemies) return;

        let enemies: any[] = Array.isArray(enemyOrEnemies) ? enemyOrEnemies : [enemyOrEnemies];
        enemies = enemies.filter((e: any) => !!e);
        if (enemies.length === 0) return;

        if (this.game.gameState !== 'playing' && !this.game.isTestEnvironment) return;

        this.rememberSiteUnderHero();

        const processedEnemies = enemies.map((raw: any) => {
            const enemy = this.asCombatEnemy(raw);
            if (enemy.summoner) {
                let summonKey = 'orc';
                const candidates = Object.keys(ENEMY_DEFINITIONS).filter((k: string) => {
                    const def = ENEMY_DEFINITIONS[k];
                    return !def.summoner && !def.fortified && k !== 'weakling';
                });

                if (candidates.length > 0) {
                    summonKey = candidates[Math.floor(Math.random() * candidates.length)];
                }

                const summonDef = ENEMY_DEFINITIONS[summonKey] || ENEMY_DEFINITIONS['orc'];
                const summonedEnemy = new (Enemy as any)({
                    ...summonDef,
                    id: 'summoned_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
                });

                this.game.addLog(t('combat.summoning', { summoner: enemy.name, summoned: summonedEnemy.name }), 'warning');
                return summonedEnemy;
            }
            return enemy;
        });

        enemies = processedEnemies;

        // Defensive trait: If any enemy is defensive and at a city/keep site, 
        // nearby defensive enemies join the fight
        const defensiveEnemies = enemies.filter((e: any) => e.defensive);
        if (defensiveEnemies.length > 0 && this.game.hexGrid) {
            const additionalEnemies = this.findDefensiveAllies(defensiveEnemies, enemies);
            if (additionalEnemies.length > 0) {
                enemies.push(...additionalEnemies.map((ally: any) => this.asCombatEnemy(ally)));
                this.game.addLog(t('combat.defensiveJoin', { count: additionalEnemies.length }), 'warning');
            }
        }

        const names = enemies.map((e: any) => e.name).join(' & ');

        this.game.addLog(t('combat.fightAgainst', { enemy: names }), 'combat');

        // Tactical Read (Tovak): the hero sees the enemy values at combat start.
        if (typeof this.game.hero.hasSkill === 'function' && this.game.hero.hasSkill('tactical_read')) {
            const info = enemies
                .map((e: any) => {
                    const armor = typeof e.getCurrentArmor === 'function' ? e.getCurrentArmor() : e.armor;
                    const attack = typeof e.getEffectiveAttack === 'function' ? e.getEffectiveAttack() : e.attack;
                    return `${e.name} (Rüstung ${armor}, Angriff ${attack}, Ruhm ${e.fame ?? 0})`;
                })
                .join(' · ');
            this.game.addLog(
                t('combat.tacticalRead', { info }) || `Taktische Lesart: ${info}`,
                'info'
            );
        }

        this.game.combat = new Combat(this.game.hero, enemies, (result: any) => this.onCombatEnd(result, onEndCallback));
        this.game.combat.start();
        this.game.gameState = 'combat';

        this.resetCombatAccumulators();

        // Skip empty ranged phase when player has no ranged/siege options
        if (this.shouldAutoSkipRangedPhase()) {
            const skipMsg = t('combat.autoSkipRanged') || 'Keine Fernkampf-Karten — Phase übersprungen';
            this.game.addLog(skipMsg, 'info');
            if (typeof this.game.showToast === 'function') {
                this.game.showToast(skipMsg, 'info');
            }
            const skipResult = this.game.combat.endRangedPhase();
            if (skipResult?.victory) {
                if (this.game.ui) {
                    this.game.ui.showCombatPanel(enemies, this.game.combat.phase, (e: Enemy) => this.handleEnemyClick(e));
                }
                this.onCombatEnd({ victory: true, enemy: this.game.combat.enemy });
                return;
            }
        }

        if (this.game.ui) {
            this.game.ui.showCombatPanel(enemies, this.game.combat.phase, (e: Enemy) => this.handleEnemyClick(e));
        }
        this.updateCombatTotals();
        this.game.updatePhaseIndicator();

        // Combat supersedes movement: clear movement mode before the
        // COMBAT_STARTED re-render so no stale movement controls remain.
        if (this.game.movementMode) {
            this.game.exitMovementMode?.();
        }

        eventBus.emit(GAME_EVENTS.COMBAT_STARTED, { enemies: enemies });
    }

    /**
     * True when the player has no ranged/siege card in hand and no unit ranged source.
     * Used to auto-skip the ranged phase so combat starts where action is possible.
     */
    shouldAutoSkipRangedPhase(): boolean {
        const hand = this.game.hero?.hand || [];
        const hasRangedCard = hand.some((c: any) => {
            if (!c || (typeof c.isWound === 'function' ? c.isWound() : c.isWound)) return false;
            const b = c.basicEffect || {};
            const s = c.strongEffect || {};
            return !!(b.ranged || s.ranged || b.siege || s.siege);
        });
        if (hasRangedCard) return false;

        const units = this.game.hero?.units || [];
        const hasUnitRanged = units.some((u: any) => {
            if (!u || u.isWounded?.() || u.exhausted) return false;
            const abilities = typeof u.getAbilities === 'function' ? u.getAbilities() : u.abilities || [];
            return (abilities as any[]).some(
                (a: any) => a && (a.type === 'ranged' || a.type === 'siege' || a.ranged || a.siege)
            );
        });
        return !hasUnitRanged;
    }

    handleEnemyClick(enemy: Enemy): void {
        if (!this.game.combat) return;

        // Save checkpoint before enemy interaction
        if (this.game.actionManager) this.game.actionManager.saveCheckpoint();

        if (this.game.combat.phase === COMBAT_PHASES.RANGED) {
            this.executeRangedAttack(enemy);
        } else if (this.game.combat.phase === COMBAT_PHASES.BLOCK) {
            // Save checkpoint before block assignment
            if (this.game.actionManager) this.game.actionManager.saveCheckpoint();
            const movementPoints = this.game.hero.movementPoints;
            let movementToSpend = movementPoints;

            const result = this.game.combat.blockEnemy(enemy, this.activeBlocks, movementToSpend);

            if (result.success && result.blocked) {
                if (enemy.cumbersome && movementPoints > 0) {
                    const rawReq = typeof enemy.getBlockRequirement === 'function' ? enemy.getBlockRequirement() : enemy.attack;
                    const effectiveFromCardsAndUnits = result.totalBlock;
                    const neededMove = Math.max(0, rawReq - effectiveFromCardsAndUnits);
                    const actualSpent = Math.min(movementPoints, neededMove);

                    if (actualSpent > 0) {
                        this.game.hero.movementPoints = Math.max(0, this.game.hero.movementPoints - actualSpent);
                        this.game.addLog(t('combat.cumbersomeUsed', { enemy: enemy.name, amount: actualSpent }), 'info');
                    }
                }

                eventBus.emit(GAME_EVENTS.COMBAT_BLOCK, {
                    enemyPos: enemy.position,
                    blocked: true
                });

            }

            this.activeBlocks = [];
            this.combatBlockTotal = 0;

            this.updateCombatInfo();
            this.game.updateStats();
        }
    }

    updateCombatInfo(): void {
        if (!this.game.combat || !this.game.ui) return;
        this.game.ui.updateCombatInfo(this.game.combat.enemies, this.game.combat.phase, (e: any) => this.handleEnemyClick(e));
        this.updateCombatTotals();
    }

    updateCombatTotals(): void {
        if (!this.game.combat || !this.game.ui) return;
        this.game.ui.updateCombatTotals(this.combatAttackTotal, this.combatBlockTotal, this.game.combat.phase);
    }

    onCombatEnd(result: any, siteCallback?: () => void): void {
        this.game.gameState = 'playing';
        const enemy = result.enemy || (this.game.combat ? this.game.combat.enemies[0] : null);
        this.game.combat = null;

        // Hero death (Mage Knight core rule): wounds filling the hand limit
        // defeats the hero, even on a killing blow in the same combat.
        // Computed centrally here because combat ends via several paths
        // (attack resolution, ranged kill, complete-phase endCombat) whose
        // result objects are synthesized differently — several never set
        // `defeat` at all, which made the defeat overlay unreachable.
        const heroDefeated = !!this.game.hero && (this.game.hero.handLimit ?? 0) > 0
            && (this.game.hero.wounds?.length ?? 0) >= this.game.hero.handLimit;
        const effectiveVictory = !!result.victory && !heroDefeated;

        // Fame is awarded exactly once, here at combat end: the reported
        // total (phases no longer grant it themselves) plus any mid-fight
        // ranged kills banked in pendingFameGained. Legacy direct calls
        // without fameGained fall back to the single enemy's fame (victory
        // only, and only when nothing is pending, to avoid double-counting).
        const pendingFame = this.pendingFameGained || 0;
        this.resetCombatAccumulators();
        const reportedFame = typeof result.fameGained === 'number' ? result.fameGained : null;
        const fameGained = heroDefeated ? 0 :
            pendingFame + (reportedFame ?? (effectiveVictory && pendingFame === 0 ? enemy?.fame || 0 : 0));
        const levelResult = fameGained > 0 ? this.game.hero.gainFame(fameGained) : null;
        if (levelResult && levelResult.leveledUp && this.game.levelUpManager) {
            this.game.levelUpManager.handleLevelUp(levelResult);
        }

        if (effectiveVictory && enemy) {
            this.game.addLog(t('combat.victoryOver', { enemy: enemy.name }), 'success');
            this.game.entityManager.removeEnemy(enemy);

            // enemiesDefeated is tracked solely from the COMBAT_ENDED event
            // below (StatisticsManager.trackEnemyDefeated, incl. dragon
            // subtype) — a direct increment here double-counted every kill.

            if (fameGained > 0) {
                this.game.addLog(t('combat.fameReward', { amount: fameGained }), 'info');
            }

            const currentSite = this.siteForThisFight();
            if (currentSite && !currentSite.conquered) {
                if (currentSite.type === 'dungeon' || currentSite.type === 'ruin' || currentSite.type === 'ruins') {
                    currentSite.conquered = true;
                    const logKey = currentSite.type === 'dungeon' ? 'combat.dungeonCleared' : 'combat.ruinCleared';
                    this.game.addLog(t(logKey), 'success');

                    if (this.game.rewardManager) {
                        this.game.rewardManager.showArtifactChoice();
                    }
                } else if (currentSite.type === 'tomb') {
                    currentSite.conquered = true;
                    this.game.addLog(t('combat.tombCleared'), 'success');
                    if (this.game.rewardManager) {
                        this.game.rewardManager.showSpellChoice();
                    }
                } else if (currentSite.type === 'labyrinth') {
                    currentSite.conquered = true;
                    this.game.addLog(t('combat.labyrinthCleared'), 'success');
                    if (this.game.rewardManager) {
                        this.game.rewardManager.showArtifactChoice();
                    }
                } else if (currentSite.type === 'spawning_grounds') {
                    currentSite.conquered = true;
                    this.game.addLog(t('combat.spawningCleared'), 'success');

                    const healed = this.game.hero.healWound(false);
                    if (healed && this.game.hexGrid && this.game.particleSystem) {
                        this.game.addLog('Die reinigende Energie heilt eine Wunde!', 'success');
                        const heroPixel = this.game.hexGrid.axialToPixel(this.game.hero.position.q, this.game.hero.position.r);
                        this.game.particleSystem.buffEffect(heroPixel.x, heroPixel.y, 'green');
                    }
                } else if (currentSite.type === 'den' || currentSite.type === 'magic_glade') {
                    currentSite.conquered = true;
                    const siteName = typeof currentSite.getName === 'function' ? currentSite.getName() : (currentSite.name || currentSite.type);
                    this.game.addLog(t('combat.siteConquered', { site: siteName }), 'success');
                } else if (currentSite.type === 'keep' || currentSite.type === 'mage_tower' || currentSite.type === 'mine') {
                    currentSite.conquered = true;
                    this.game.addLog(t('combat.siteConquered', { site: currentSite.getName() }), 'success');
                    if (this.game.statisticsManager) {
                        this.game.statisticsManager.increment('sitesConquered');
                    }

                    if (this.game.scenarioManager) {
                        const win = this.game.scenarioManager.checkVictory();
                        if (win && win.victory) {
                            setTimeout(() => {
                                this.game.showNotification('🎉 ' + win.message, 'success');
                                this.game.addLog(win.message, 'success');
                                const totalEnemies = this.game.statisticsManager?.get?.('enemiesDefeated') ?? 0;
                                const totalSites = this.game.statisticsManager?.get?.('sitesConquered') ?? 0;
                                this.game.ui?.showGameOverVictory(win.message, { totalEnemies, totalSites });
                            }, 1000);
                        }
                    }
                }
            }
        } else if ((result.defeat || heroDefeated) && enemy) {
            this.game.addLog(t('combat.defeatAgainst', { enemy: enemy.name }), 'error');
            // Show defeat overlay with combat summary
            const currentSite = this.siteForThisFight();
            const siteName = currentSite?.getName?.() ?? 'Unbekannt';
            const defeatMsg = `${t('combat.defeatAgainst', { enemy: enemy.name })} — Dein Held fiel auf ${siteName}.`;
            this.game.ui?.showGameOverDefeat(enemy.name, defeatMsg);
        } else if (enemy) {
            this.game.addLog(t('combat.retreatFrom', { enemy: enemy.name }), 'info');
        }

        if (this.game.ui) {
            this.game.ui.hideCombatPanel();
        }
        this.game.updateStats();
        this.game.updatePhaseIndicator();
        this.game.render();
        // Emit BEFORE the achievement check: StatisticsManager counts the
        // kill/combat from this event, and checkAndShowAchievements reads
        // those stats below (previously onCombatEnd incremented
        // enemiesDefeated directly to make the stat current in time —
        // which double-counted against the event listener).
        eventBus.emit(GAME_EVENTS.COMBAT_ENDED, { victory: effectiveVictory, enemy: enemy });

        if (this.game.checkAndShowAchievements) {
            this.game.checkAndShowAchievements();
        }

        this.combatSite = null;
        this.combatSiteKnown = false;

        // Call site-specific callback if provided
        if (siteCallback) {
            siteCallback();
        }
    }

    /**
     * Remember the unconquered site on the hero's hex. Village, monastery, and city are ignored.
     * The snapshot is cleared when the fight ends.
     */
    private rememberSiteUnderHero(): void {
        this.combatSite = null;
        this.combatSiteKnown = true;
        const pos = this.game.hero?.position;
        if (!pos || typeof this.game.hexGrid?.getHex !== 'function') return;
        const site = this.game.hexGrid.getHex(pos.q, pos.r)?.site;
        if (!site || site.conquered || !CONQUERABLE_SITE_TYPES.has(site.type)) return;
        this.combatSite = site;
    }

    /**
     * Site captured at fight start. Direct onCombatEnd calls still honor siteManager.currentSite.
     */
    private siteForThisFight(): any {
        if (this.combatSiteKnown) return this.combatSite;
        return this.game.siteManager ? this.game.siteManager.currentSite : null;
    }

    executeRangedAttack(enemy: Enemy): void {
        if (!this.game.combat) return;

        // Save checkpoint before ranged attack
        if (this.game.actionManager) this.game.actionManager.saveCheckpoint();

        const attackResult = this.game.combat.rangedAttackEnemy(
            enemy,
            this.combatRangedTotal || 0,
            (this.combatSiegeTotal || 0) + (this.game.hero.hasSkill('siege_mastery') ? 2 : 0),
            this.getDominantRangedElement()
        );

        const damageDealt = (this.combatRangedTotal || 0) + (this.combatSiegeTotal || 0);
        if (this.game.hexGrid && this.game.particleSystem) {
            if (enemy.position) {
                const pixelPos = this.game.hexGrid.axialToPixel(enemy.position.q, enemy.position.r);
                this.game.particleSystem.impactEffect(pixelPos.x, pixelPos.y, 'blue');
                if (damageDealt > 0) {
                    this.game.particleSystem.createDamageNumber(pixelPos.x, pixelPos.y, damageDealt);
                }
            } else if (this.game.hero.position) {
                const heroPixel = this.game.hexGrid.axialToPixel(this.game.hero.position.q, this.game.hero.position.r);
                this.game.particleSystem.impactEffect(heroPixel.x, heroPixel.y - 50, 'blue');
                if (damageDealt > 0) {
                    this.game.particleSystem.createDamageNumber(heroPixel.x, heroPixel.y - 50, damageDealt);
                }
            }
        }

        this.game.addLog(attackResult.message, 'combat');

        if (attackResult.success) {
            this.combatRangedTotal = Math.max(0, this.combatRangedTotal - (attackResult.consumedRanged || 0));
            this.combatSiegeTotal = Math.max(0, this.combatSiegeTotal - (attackResult.consumedSiege || 0));

            if (this.game.combat.enemies.length === 0) {
                this.onCombatEnd({ victory: true, enemy: enemy, fameGained: attackResult.fameGained || 0 });
            } else {
                // Mid-fight ranged kill: bank the fame, awarded once at combat end.
                this.pendingFameGained += attackResult.fameGained || 0;
                this.updateCombatInfo();
            }
        } else {
            this.updateCombatInfo();
        }
    }

    /**
     * Site fights pass plain objects. Combat needs getEffectiveAttack and getBlockRequirement.
     * An enemy that already has both stays as it is, including test doubles.
     */
    private asCombatEnemy(enemy: any): Enemy {
        if (
            enemy &&
            typeof enemy.getEffectiveAttack === 'function' &&
            typeof enemy.getBlockRequirement === 'function'
        ) {
            return enemy;
        }
        return new Enemy({
            ...enemy,
            type: enemy?.type || 'custom',
            id: enemy?.id || `site_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        });
    }

    findDefensiveAllies(defensiveEnemies: EnemyData[], allEnemies: EnemyData[]): EnemyData[] {
        const allies: EnemyData[] = [];
        const processedPositions: Record<string, boolean> = {};

        for (let i = 0; i < defensiveEnemies.length; i++) {
            const enemy = defensiveEnemies[i];
            if (!enemy.position) continue;

            const siteHex = this.game.hexGrid.getHex(enemy.position.q, enemy.position.r);
            if (!siteHex || !siteHex.site) continue;
            
            const siteType = siteHex.site.type;
            if (siteType !== 'city' && siteType !== 'keep') continue;

            const neighbors = this.game.hexGrid.getNeighbors(enemy.position.q, enemy.position.r);
            
            for (let j = 0; j < neighbors.length; j++) {
                const neighbor = neighbors[j];
                const key = neighbor.q + ',' + neighbor.r;
                if (processedPositions[key]) continue;

                const neighborHex = this.game.hexGrid.getHex(neighbor.q, neighbor.r);
                if (!neighborHex || !neighborHex.site) continue;
                
                const neighborSiteType = neighborHex.site.type;
                if (neighborSiteType !== 'city' && neighborSiteType !== 'keep') continue;

                const allyEnemy = this.game.entityManager.getEnemyAt(neighbor.q, neighbor.r);
                if (allyEnemy && allyEnemy.defensive) {
                    let alreadyInCombat = false;
                    for (let k = 0; k < allEnemies.length; k++) {
                        if (allEnemies[k].id === allyEnemy.id) {
                            alreadyInCombat = true;
                            break;
                        }
                    }
                    if (!alreadyInCombat) {
                        allies.push(allyEnemy);
                        processedPositions[key] = true;
                    }
                }
            }
        }

        return allies;
    }
}