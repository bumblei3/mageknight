import { logger } from '../logger';
import { t } from '../i18n/index';
import { ATTACK_ELEMENTS } from '../constants';

export interface DamageResult {
    totalDamage: number;
    woundsReceived: number;
    paralyzeTriggered: boolean;
    message: string;
}

export class DamageSystem {
    private paralyzeTriggered: boolean = false;

    constructor() {
        this.paralyzeTriggered = false;
    }

    public reset(): void {
        this.paralyzeTriggered = false;
    }

    /**
     * Calculates wounds received from unblocked enemies and applies effects.
     * Poison: All wounds go to Discard pile (not Hand). Double wounds to Units.
     */
    public calculateDamage(hero: any, unblockedEnemies: any[]): DamageResult {
        let totalDamage = 0;

        unblockedEnemies.forEach(enemy => {
            totalDamage += enemy.getEffectiveAttack();
        });

        // Bulwark (Tovak): +1 armor against ranged/siege attackers. The engine
        // has no ranged attack *against* the hero, so the rule reads as armor
        // against non-physical attackers.
        const worstAttackType = unblockedEnemies.reduce(
            (worst: string, enemy: any) => {
                const type = enemy.attackType || 'physical';
                if (worst === 'physical' && type !== 'physical') return type;
                return worst;
            },
            'physical'
        );
        const effectiveArmor = Math.max(1, hero.armor || 1);
        let baseWounds = Math.ceil(totalDamage / effectiveArmor);
        if (isNaN(baseWounds)) baseWounds = 0;

        logger.info(`Damage phase: Total damage ${totalDamage} vs Armor ${effectiveArmor} (${worstAttackType}) = ${baseWounds} wounds`);

        // Check for poison enemies
        const isPoison = unblockedEnemies.some(e => e.poison || (e.abilities && e.abilities.includes('poison')));
        const isPetrify = unblockedEnemies.some(e => e.petrify || (e.abilities && e.abilities.includes('petrify')));

        let woundsReceived = baseWounds;

        if (isPoison) {
            // Poison: per base wound, one wound to HAND and one to DISCARD
            // (the documented 2-wounds rule). Previously every poison wound
            // went to discard only, so the hand-blocking half never landed
            // and the wounds[] total undercounted poison lethality.
            for (let i = 0; i < baseWounds; i++) {
                hero.takeWound();
                hero.takeWoundToDiscard();
            }
            // Double the wound count for tracking/stats
            woundsReceived = baseWounds * 2;
        } else {
            // Normal: wounds go to Hand
            for (let i = 0; i < baseWounds; i++) {
                hero.takeWound();
            }
        }

        if (isPetrify && woundsReceived > 0) {
            logger.info(t('combat.paralyzeEffect'));
            this.paralyzeTriggered = true;
        }

        unblockedEnemies.forEach(enemy => {
            const isVampiric = enemy.vampiric || (enemy.abilities && enemy.abilities.includes('vampiric'));
            if (isVampiric && woundsReceived > 0) {
                enemy.armorBonus = (enemy.armorBonus || 0) + woundsReceived;
                logger.info(`${enemy.name} gains +${woundsReceived} Armor from Vampirism!`);
            }
        });

        return {
            totalDamage,
            woundsReceived,
            paralyzeTriggered: this.paralyzeTriggered,
            message: t('combat.woundsReceived', { amount: woundsReceived })
        };
    }

}