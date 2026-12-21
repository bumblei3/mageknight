/**
 * Fame is awarded exactly once per combat, at combat end.
 *
 * AttackPhase/RangedPhase used to call hero.gainFame per defeated enemy
 * during resolution AND CombatOrchestrator.onCombatEnd awarded the first
 * enemy's fame again - a kill worth 2 fame granted 2 + 2 (+1 achievement).
 * Phases now only report result.fameGained; onCombatEnd awards that total
 * once (falling back to enemy.fame for direct legacy calls without it).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AttackPhase } from '../../js/combat/AttackPhase.js';
import { CombatOrchestrator } from '../../js/game/CombatOrchestrator.js';
import { COMBAT_PHASES } from '../../js/constants.js';
import { createMockEnemy } from '../test-helpers.js';
import { setLanguage } from '../../js/i18n/index.js';
import { eventBus } from '../../js/eventBus.js';

function makeAttackCtx(enemies) {
    return {
        phase: COMBAT_PHASES.ATTACK,
        enemies,
        defeatedEnemies: [],
        unitManager: { totalAttackPoints: 0 },
        blockedEnemies: new Set(),
        hero: { gainFame: vi.fn() }
    };
}

function makeOrchestratorGame() {
    const hero = {
        position: { q: 0, r: 0 },
        gainFame: vi.fn().mockReturnValue({ leveledUp: false }),
        healWound: vi.fn()
    };
    const game = {
        combat: null,
        gameState: 'combat',
        hero,
        enemies: [],
        entityManager: { removeEnemy: vi.fn() },
        statisticsManager: { increment: vi.fn() },
        siteManager: { currentSite: null },
        scenarioManager: null,
        rewardManager: undefined,
        levelUpManager: { handleLevelUp: vi.fn() },
        particleSystem: null,
        hexGrid: { getHex: () => null },
        ui: { hideCombatPanel: vi.fn(), showGameOverVictory: vi.fn(), showGameOverDefeat: vi.fn() },
        timeManager: { getState: () => ({ round: 1 }) },
        addLog: vi.fn(),
        showNotification: vi.fn(),
        updateStats: vi.fn(),
        updatePhaseIndicator: vi.fn(),
        render: vi.fn(),
        checkAndShowAchievements: vi.fn()
    };
    return { game, hero };
}

describe('combat fame awarded once at combat end', () => {
    beforeEach(() => setLanguage('de'));

    it('AttackPhase reports fameGained without granting fame itself', () => {
        const enemy = {
            id: 'e1', name: 'Orc', fame: 2, armor: 3, isBoss: false,
            getResistanceMultiplier: vi.fn(() => 1),
            getCurrentArmor: vi.fn(function () { return this.armor; })
        };
        const ctx = makeAttackCtx([enemy]);
        const phase = new AttackPhase(ctx);

        const res = phase.executeAttack(5);

        expect(res.success).toBe(true);
        expect(res.fameGained).toBe(2);
        expect(ctx.hero.gainFame).not.toHaveBeenCalled();
    });

    it('onCombatEnd grants the reported fameGained total exactly once', () => {
        const { game, hero } = makeOrchestratorGame();
        const orchestrator = new CombatOrchestrator(game);
        const enemy = createMockEnemy({ fame: 2, name: 'Orc' });
        game.combat = { enemies: [enemy], enemy, phase: COMBAT_PHASES.ATTACK };

        orchestrator.onCombatEnd({ victory: true, enemy, fameGained: 7 });

        expect(hero.gainFame).toHaveBeenCalledTimes(1);
        expect(hero.gainFame).toHaveBeenCalledWith(7);
    });

    it('onCombatEnd falls back to enemy.fame for legacy calls without fameGained', () => {
        const { game, hero } = makeOrchestratorGame();
        const orchestrator = new CombatOrchestrator(game);
        const enemy = createMockEnemy({ fame: 5, name: 'Orc' });
        game.combat = { enemies: [enemy], enemy, phase: COMBAT_PHASES.ATTACK };

        orchestrator.onCombatEnd({ victory: true, enemy });

        expect(hero.gainFame).toHaveBeenCalledTimes(1);
        expect(hero.gainFame).toHaveBeenCalledWith(5);
    });

    it('hero defeated when wounds reach the hand limit — no fame, enemy stays', () => {
        const { game, hero } = makeOrchestratorGame();
        game.hero.wounds = Array.from({ length: 5 }, () => ({}));
        game.hero.handLimit = 5;
        const orchestrator = new CombatOrchestrator(game);
        const enemy = createMockEnemy({ fame: 2, name: 'Orc' });
        game.combat = { enemies: [enemy], enemy, phase: COMBAT_PHASES.ATTACK };

        // Even a killing blow does not save a hero whose hand is full of wounds.
        orchestrator.onCombatEnd({ victory: true, enemy, fameGained: 2 });

        expect(hero.gainFame).not.toHaveBeenCalled();
        expect(game.entityManager.removeEnemy).not.toHaveBeenCalled();
    });
});
