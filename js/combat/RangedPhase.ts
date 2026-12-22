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

    /** Ranged points against the enemy's armor. */
    public executeAttack(enemy: any, rangedValue: number): any {
        if (this.combat.phase !== COMBAT_PHASES.RANGED) {
            return { success: false, error: t('combat.phaseRanged') };
        }

        const armor = typeof enemy.getCurrentArmor === 'function' ? enemy.getCurrentArmor() : enemy.armor;
        logger.debug(`Ranged attack: ${rangedValue} vs armor ${armor}`);

        if (rangedValue < armor) {
            return {
                success: false,
                message: t('combat.rangedWeak', { attack: rangedValue, armor })
            };
        }

        this._handleEnemyDefeated(enemy);
        return {
            success: true,
            defeated: [enemy],
            fameGained: enemy.fame,
            consumedRanged: armor,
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
