import { COMBAT_PHASES } from '../constants';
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

    /** Ranged and siege points together against the enemy's armor. */
    public executeAttack(enemy: any, rangedValue: number, siegeValue: number): any {
        if (this.combat.phase !== COMBAT_PHASES.RANGED) {
            return { success: false, error: t('combat.phaseRanged') };
        }

        const combinedAttack = rangedValue + siegeValue;
        const armor = typeof enemy.getCurrentArmor === 'function' ? enemy.getCurrentArmor() : enemy.armor;
        logger.debug(`Ranged attack: ${combinedAttack} vs armor ${armor}`);

        if (combinedAttack < armor) {
            return {
                success: false,
                message: t('combat.rangedWeak', { attack: combinedAttack, armor })
            };
        }

        this._handleEnemyDefeated(enemy);
        // Siege points are used first, then ranged.
        const consumedSiege = Math.min(siegeValue, armor);
        const consumedRanged = Math.min(rangedValue, armor - consumedSiege);
        return {
            success: true,
            defeated: [enemy],
            fameGained: enemy.fame,
            consumedRanged,
            consumedSiege,
            message: t('combat.defeatedInCombat', { enemy: enemy.name, type: t('ui.phases.ranged') })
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

}
