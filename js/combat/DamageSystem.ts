import { logger } from '../logger';
import { t } from '../i18n/index';

export interface DamageResult {
    totalDamage: number;
    woundsReceived: number;
    message: string;
}

/**
 * Damage from unblocked enemies: their attack, divided by the hero's
 * armor and rounded up, gives the wounds; they go to the hand.
 */
export class DamageSystem {
    public calculateDamage(hero: any, unblockedEnemies: any[]): DamageResult {
        const totalDamage = unblockedEnemies.reduce((sum, enemy) => sum + enemy.getEffectiveAttack(), 0);
        const armor = Math.max(1, hero.armor || 1);
        const wounds = Math.ceil(totalDamage / armor) || 0;

        logger.info(`Damage phase: ${totalDamage} vs armor ${armor} = ${wounds} wounds`);
        for (let i = 0; i < wounds; i++) hero.takeWound();

        return {
            totalDamage,
            woundsReceived: wounds,
            message: t('combat.woundsReceived', { amount: wounds })
        };
    }
}
