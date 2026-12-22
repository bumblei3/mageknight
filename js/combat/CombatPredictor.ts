import { COMBAT_PHASES } from '../constants';

export interface CombatPrediction {
    /** Wounds if the block phase ended now. */
    expectedWounds: number;
    /** Names of the enemies the current attack points would defeat. */
    enemiesDefeated: string[];
    /** Attack of the enemies not blocked. */
    totalEnemyAttack: number;
}

/** "What happens if I end this phase?" for the combat panel and the coach line. */
export class CombatPredictor {
    public static getPredictedOutcome(combat: any, currentAttack: number = 0, currentBlock: number = 0): CombatPrediction | null {
        if (combat.phase === COMBAT_PHASES.COMPLETE) return null;

        const prediction: CombatPrediction = { expectedWounds: 0, enemiesDefeated: [], totalEnemyAttack: 0 };

        if (combat.phase === COMBAT_PHASES.BLOCK || combat.phase === COMBAT_PHASES.RANGED) {
            // Block points played but not assigned yet go to combat.enemy when
            // the block phase ends (CombatOrchestrator.endBlockPhase): count
            // that enemy as blocked if they are enough, as blockEnemy would.
            const target = combat.enemy;
            const pendingBlocked = combat.phase === COMBAT_PHASES.BLOCK && currentBlock > 0 && target
                && !combat.blockedEnemies.has(target.id) && currentBlock >= target.getBlockRequirement()
                ? target.id : null;

            const damage = combat.enemies
                .filter((e: any) => !combat.blockedEnemies.has(e.id) && e.id !== pendingBlocked)
                // Shot in the ranged phase: it never strikes.
                .filter((e: any) => !(combat.phase === COMBAT_PHASES.RANGED && currentAttack > 0
                    && currentAttack >= (e.getCurrentArmor ? e.getCurrentArmor() : e.armor)))
                .reduce((sum: number, e: any) => sum + e.getEffectiveAttack(), 0);
            prediction.totalEnemyAttack = damage;
            prediction.expectedWounds = Math.ceil(damage / Math.max(1, combat.hero.armor || 1));
        }

        const attackPhases: string[] = [COMBAT_PHASES.ATTACK, COMBAT_PHASES.BLOCK, COMBAT_PHASES.RANGED];
        if (currentAttack > 0 && attackPhases.includes(combat.phase)) {
            // Blocked enemies stay targets: a block only stops their damage.
            prediction.enemiesDefeated = combat.enemies
                .filter((e: any) => !combat.defeatedEnemies.includes(e))
                .filter((e: any) => currentAttack >= (e.getCurrentArmor ? e.getCurrentArmor() : e.armor))
                .map((e: any) => e.name);
        }

        return prediction;
    }
}
