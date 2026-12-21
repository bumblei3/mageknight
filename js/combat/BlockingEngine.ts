import { logger } from '../logger';
import { t } from '../i18n/index';

export interface BlockSource {
    value: number;
    element?: string;
}

export interface BlockResult {
    success: boolean;
    blocked: boolean;
    totalBlock: number;
    consumedPoints: number;
    message: string;
}

/** Block: the points played against one enemy must reach its attack. */
export class BlockingEngine {
    public calculateBlock(enemy: any, blockInput: BlockSource | BlockSource[] | any): BlockResult {
        let blocks: BlockSource[];
        if (Array.isArray(blockInput)) {
            blocks = blockInput;
        } else if (typeof blockInput === 'object' && blockInput !== null) {
            blocks = blockInput.blocks || [blockInput];
        } else {
            blocks = [{ value: Number(blockInput) || 0 }];
        }

        const required = enemy.getBlockRequirement();
        const total = blocks.reduce((sum, b) => sum + (b.value || 0), 0);
        logger.debug(`Block vs ${enemy.name}: ${total}, required ${required}`);

        const blocked = total >= required;
        return {
            success: true,
            blocked,
            totalBlock: total,
            consumedPoints: total,
            message: blocked
                ? t('combat.blockSuccess', { enemy: enemy.name })
                : t('combat.blockWeak', { attack: total, armor: required })
        };
    }
}
