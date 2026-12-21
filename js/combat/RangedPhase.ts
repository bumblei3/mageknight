import { COMBAT_PHASES, ENEMY_DEFINITIONS } from '../constants';
import { logger } from '../logger';
import { t } from '../i18n/index';

export class RangedPhase {
    private combat: any;

    constructor(combatCtx: any) {
        this.combat = combatCtx;
    }

    public update(enemies: any[]): any {
        if (this.combat.phase !== COMBAT_PHASES.RANGED) {
            return { error: t('ui.phases.ranged') };
        }
        return {
            enemies: enemies,
            message: t('combat.phaseRanged')
        };
    }

    public executeAttack(enemy: any, rangedValue: number, siegeValue: number, element: string = 'physical'): any {
        if (this.combat.phase !== COMBAT_PHASES.RANGED) {
            return { success: false, error: t('combat.phaseRanged') };
        }

        if (enemy.fortified && siegeValue === 0) {
            return {
                success: false,
                message: t('combat.fortifiedImmunity', { enemy: enemy.name })
            };
        }

        const multiplier = enemy.getResistanceMultiplier(element);
        const combinedAttack = enemy.fortified ? siegeValue : rangedValue + siegeValue;

        return this._handleRegularEnemyAttack(enemy, rangedValue, siegeValue, combinedAttack, multiplier);
    }

    private _handleRegularEnemyAttack(enemy: any, rangedValue: number, siegeValue: number, combinedAttack: number, multiplier: number): any {
        const currentArmor = typeof enemy.getCurrentArmor === 'function' ? enemy.getCurrentArmor() : enemy.armor;
        const effectiveArmor = currentArmor / multiplier;

        logger.debug(`Ranged attack: ${combinedAttack} vs ${effectiveArmor} (Armor: ${enemy.armor}, Multiplier: ${multiplier})`);

        if (combinedAttack >= effectiveArmor) {
            this._handleEnemyDefeated(enemy);

            let consumedRanged = 0;
            let consumedSiege = 0;

            if (enemy.fortified) {
                consumedSiege = Math.max(0, effectiveArmor);
            } else {
                let remaining = effectiveArmor;

                if (remaining > 0) {
                    const siegeUsed = Math.min(siegeValue, remaining);
                    consumedSiege = siegeUsed;
                    remaining -= siegeUsed;
                }
                if (remaining > 0) {
                    consumedRanged = Math.min(rangedValue, remaining);
                }
            }

            const nameWithFortified = enemy.fortified ? `${enemy.name} (${t('mana.fortified')})` : enemy.name;
            return {
                success: true,
                defeated: [enemy],
                fameGained: enemy.fame,
                consumedRanged,
                consumedSiege,
                message: t('combat.defeatedInCombat', { enemy: nameWithFortified, type: t('ui.phases.ranged') })
            };
        }

        return {
            success: false,
            message: t('combat.rangedWeak', { attack: combinedAttack, armor: effectiveArmor })
        };
    }

    private _handleEnemyDefeated(enemy: any): void {
        if (this.combat.defeatedEnemies) {
            this.combat.defeatedEnemies.push(enemy);
        }
        // Fame is reported via result.fameGained and awarded once by
        // CombatOrchestrator.onCombatEnd - not granted here.
        if (this.combat.enemies) {
            this.combat.enemies = this.combat.enemies.filter((e: any) => e.id !== enemy.id);
        }
    }

    public handleSummoning(enemies: any[], defeatedEnemies: any[]): void {
        const summoners = enemies.filter(e => e.summoner && !defeatedEnemies.includes(e));

        if (summoners.length === 0) return;

        summoners.forEach(summoner => {
            const brownTokens = Object.keys(ENEMY_DEFINITIONS).filter(key =>
                key === 'orc' || key === 'weakling' || key === 'robber'
            );

            const randomType = brownTokens[Math.floor(Math.random() * brownTokens.length)];
            const definition = (ENEMY_DEFINITIONS as any)[randomType];

            const summonedId = `summoned_${summoner.id}_${Date.now()}`;

            let summoned: any;
            if (summoner.constructor && typeof summoner.constructor === 'function') {
                summoned = new (summoner.constructor as any)({
                    ...definition,
                    id: summonedId,
                    summoned: true
                });
            } else {
                summoned = {
                    ...definition,
                    id: summonedId,
                    summoned: true,
                    getEffectiveAttack: () => definition.attack,
                    getBlockRequirement: () => definition.attack,
                    getResistanceMultiplier: () => 1,
                    getCurrentArmor: () => definition.armor
                };
            }

            logger.info(`${summoner.name} beschwört ${summoned.name}!`);

            if (this.combat.summonedEnemies) {
                this.combat.summonedEnemies.set(summoned.id, summoner);
            }

            if (this.combat.enemies) {
                this.combat.enemies = this.combat.enemies.map((e: any) => e.id === summoner.id ? summoned : e);
            }
        });
    }
}
