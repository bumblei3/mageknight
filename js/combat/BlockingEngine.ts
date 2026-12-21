import { ATTACK_ELEMENTS } from '../constants';
import { logger } from '../logger';
import { t } from '../i18n/index';

export interface BlockSource {
    value: number;
    element: string;
    /** Ice Block (Cold Toughness): counts as cold fire, full efficiency on any element. */
    iceBlock?: boolean;
}

export interface BlockResult {
    success: boolean;
    blocked: boolean;
    totalBlock: number;
    consumedPoints: number;
    isInefficient: boolean;
    /** True when an elemental block acted as cold fire (full efficiency, any element). */
    elementalWildcard?: boolean;
    message: string;
}

export class BlockingEngine {
    constructor() {
    }

    public calculateBlock(enemy: any, blockInput: BlockSource | BlockSource[] | any, movementSpent: number = 0): BlockResult {
        let cardBlocks: BlockSource[] = [];
        let internalMovementSpent = movementSpent;

        if (Array.isArray(blockInput)) {
            cardBlocks = blockInput;
        } else if (typeof blockInput === 'object' && blockInput !== null) {
            if (blockInput.blocks) {
                cardBlocks = blockInput.blocks;
                if (blockInput.movementPoints && !movementSpent) {
                    internalMovementSpent = blockInput.movementPoints;
                }
            } else if (blockInput.value !== undefined) {
                cardBlocks = [blockInput];
                if (blockInput.movementPoints && !movementSpent) {
                    internalMovementSpent = blockInput.movementPoints;
                }
            } else {
                cardBlocks = [blockInput];
            }
        } else {
            cardBlocks = [{ value: Number(blockInput) || 0, element: ATTACK_ELEMENTS.PHYSICAL }];
        }

        let blockRequired = enemy.getBlockRequirement();

        if (enemy.cumbersome && internalMovementSpent > 0) {
            blockRequired = Math.max(0, blockRequired - internalMovementSpent);
            logger.debug(`Cumbersome: Reduced block requirement by ${internalMovementSpent} to ${blockRequired}`);
        }
        const enemyElement = enemy.attackType || ATTACK_ELEMENTS.PHYSICAL;

        let totalEffectiveBlock = 0;
        let totalInputBlock = 0;
        let isInefficient = false;
        let elementalWildcard = false;
        const inefficiencyReasons = new Set<string>();

        cardBlocks.forEach(block => {
            const val = block.value || 0;
            const el = block.element || ATTACK_ELEMENTS.PHYSICAL;
            totalInputBlock += val;
            let efficiency = 1.0;
            let blockInefficient = false;

            // Cold Fire blocks act as WILDCARD - full efficiency against ANY attack element
            if (el === ATTACK_ELEMENTS.COLD_FIRE) {
                efficiency = 1.0;
            } else if (enemyElement === ATTACK_ELEMENTS.FIRE) {
                if (el !== ATTACK_ELEMENTS.ICE && el !== ATTACK_ELEMENTS.COLD_FIRE) {
                    efficiency = 0.5;
                    blockInefficient = true;
                    if (el === ATTACK_ELEMENTS.FIRE) inefficiencyReasons.add('fire_vs_fire');
                    else inefficiencyReasons.add('physical_vs_fire');
                }
            } else if (enemyElement === ATTACK_ELEMENTS.ICE) {
                if (el !== ATTACK_ELEMENTS.FIRE && el !== ATTACK_ELEMENTS.COLD_FIRE) {
                    efficiency = 0.5;
                    blockInefficient = true;
                    if (el === ATTACK_ELEMENTS.ICE) inefficiencyReasons.add('ice_vs_ice');
                    else inefficiencyReasons.add('physical_vs_ice');
                }
            } else if (enemyElement === ATTACK_ELEMENTS.COLD_FIRE) {
                // Only Cold Fire blocks are full efficiency against Cold Fire
                // (Handled above by the el === COLD_FIRE check)
                if (el !== ATTACK_ELEMENTS.COLD_FIRE) {
                    efficiency = 0.5;
                    blockInefficient = true;
                    if (el === ATTACK_ELEMENTS.FIRE) inefficiencyReasons.add('fire_vs_cold_fire');
                    else if (el === ATTACK_ELEMENTS.ICE) inefficiencyReasons.add('ice_vs_cold_fire');
                    else inefficiencyReasons.add('physical_vs_cold_fire');
                }
            }

            // Ice Block (Cold Toughness): the block acts as cold fire, i.e. it
            // keeps full efficiency whatever element the enemy attacks with.
            if (block.iceBlock) {
                efficiency = 1.0;
                blockInefficient = false;
                elementalWildcard = true;
            }

            if (blockInefficient) isInefficient = true;

            totalEffectiveBlock += Math.floor(val * efficiency);
        });

        logger.debug(`Block vs ${enemy.name} (${enemyElement}): Card input ${totalInputBlock} -> Effective total ${totalEffectiveBlock}. Required: ${blockRequired}`);

        let limitNote = '';
        if (inefficiencyReasons.size > 0) {
            const reasons = Array.from(inefficiencyReasons).map(r => t(`combat.efficiency.${r}`));
            limitNote = ` (${reasons.join(', ')})`;
        }

        if (totalEffectiveBlock >= blockRequired) {
            return {
                success: true,
                blocked: true,
                totalBlock: totalEffectiveBlock,
                consumedPoints: totalInputBlock,
                isInefficient: isInefficient,
                elementalWildcard,
                message: t('combat.blockSuccess', { enemy: enemy.name, note: limitNote })
            };
        }

        return {
            success: true,
            blocked: false,
            totalBlock: totalEffectiveBlock,
            consumedPoints: totalInputBlock,
            isInefficient: isInefficient,
            elementalWildcard,
            message: t('combat.blockWeak', { attack: totalEffectiveBlock, armor: blockRequired, note: limitNote })
        };
    }
}
