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
import { StatisticsManager } from '../../js/statistics.js';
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
        timeManager: { isNight: () => false },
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

    it('victory overlay stats come from StatisticsManager.get (not the nonexistent getStat)', async () => {
        const { game, hero } = makeOrchestratorGame();
        // Real StatisticsManager API: get(key), no getStat. The old
        // `getStat?.(...)` call silently yielded 0/0 on the victory screen.
        const values = { enemiesDefeated: 4, sitesConquered: 3 };
        game.statisticsManager = {
            increment: vi.fn(),
            get: vi.fn((k) => values[k]),
        };
        game.scenarioManager = {
            checkVictory: vi.fn().mockReturnValue({ victory: true, message: 'Gewonnen' }),
        };
        game.siteManager.currentSite = {
            type: 'mine',
            conquered: false,
            getName: () => 'Kristallmine',
        };
        const orchestrator = new CombatOrchestrator(game);
        const enemy = createMockEnemy({ fame: 2, name: 'Orc' });
        game.combat = { enemies: [enemy], enemy, phase: COMBAT_PHASES.ATTACK };

        vi.useFakeTimers();
        try {
            orchestrator.onCombatEnd({ victory: true, enemy, fameGained: 2 });
            await vi.advanceTimersByTimeAsync(1100);
        } finally {
            vi.useRealTimers();
        }

        expect(hero.gainFame).toHaveBeenCalledWith(2);
        expect(game.ui.showGameOverVictory).toHaveBeenCalledWith('Gewonnen', { totalEnemies: 4, totalSites: 3 });
    });

    it('counts a defeated enemy exactly once (event tracking is the single authority)', () => {
        // StatisticsManager increments enemiesDefeated from COMBAT_ENDED;
        // onCombatEnd used to increment directly as well -> +2 per kill.
        eventBus.clear();
        localStorage.removeItem('mageKnight_statistics');
        const { game } = makeOrchestratorGame();
        const statisticsManager = new StatisticsManager();
        game.statisticsManager = statisticsManager;
        game.siteManager.currentSite = {
            type: 'mine',
            conquered: false,
            getName: () => 'Kristallmine',
        };
        game.scenarioManager = { checkVictory: vi.fn().mockReturnValue(false) };
        const orchestrator = new CombatOrchestrator(game);
        const enemy = createMockEnemy({ fame: 2, name: 'Orc' });
        game.combat = { enemies: [enemy], enemy, phase: COMBAT_PHASES.ATTACK };

        orchestrator.onCombatEnd({ victory: true, enemy, fameGained: 2 });

        expect(statisticsManager.get('enemiesDefeated')).toBe(1);
        expect(statisticsManager.get('sitesConquered')).toBe(1);
    });

    it('hero defeated when wounds reach the hand limit — defeat overlay, no fame, no victory branch', () => {
        const { game, hero } = makeOrchestratorGame();
        game.hero.wounds = Array.from({ length: 5 }, () => ({}));
        game.hero.handLimit = 5;
        game.siteManager.currentSite = {
            type: 'mine',
            conquered: false,
            getName: () => 'Kristallmine',
        };
        const orchestrator = new CombatOrchestrator(game);
        const enemy = createMockEnemy({ fame: 2, name: 'Orc' });
        game.combat = { enemies: [enemy], enemy, phase: COMBAT_PHASES.ATTACK };

        // Even a killing blow does not save a hero whose hand is full of wounds.
        orchestrator.onCombatEnd({ victory: true, enemy, fameGained: 2 });

        expect(game.ui.showGameOverDefeat).toHaveBeenCalledTimes(1);
        expect(game.ui.showGameOverVictory).not.toHaveBeenCalled();
        expect(hero.gainFame).not.toHaveBeenCalled();
        expect(game.siteManager.currentSite.conquered).toBe(false);
    });
});
