import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MageKnightGame } from '../js/game.js';
import { bestResult, isBetter } from '../js/game/FreeGame.js';
import { FREE_DECK, FREE_MAP } from '../js/scenarios/FreeGame.js';
import { FREE_GAME } from '../js/tutorial/chapters.js';
import { chaptersDone } from '../js/tutorial/progress.js';
import { playFreeGame } from './utils/freeGameBot.js';

const modal = () => document.getElementById('free-game-modal');
const button = (i) => modal().querySelectorAll('button')[i];

describe('free game', () => {
    let game;

    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.clear();
        // Repeatable shuffles and dice.
        let seed = 7;
        vi.spyOn(Math, 'random').mockImplementation(() => {
            seed = (seed * 16807) % 2147483647;
            return seed / 2147483647;
        });
        document.body.innerHTML = '<canvas id="game-board"></canvas><div id="hand-cards"></div><div id="mana-source"></div>';
        game = new MageKnightGame();
        game.startNewGame(FREE_GAME);
    });

    afterEach(() => {
        game.freeGame.close();
        game.tutorial.stop();
        game.destroy();
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    const beatAll = () => {
        for (const orc of [...game.enemies]) {
            game.combatOrchestrator.initiateCombat(orc);
            game.combat.phase = 'attack';
            game.combatOrchestrator.combatAttackTotal = orc.armor;
            game.combatOrchestrator.executeAttackAction();
        }
    };

    it('sets up three orcs, its own deck and no guide', () => {
        vi.advanceTimersByTime(1000);
        expect(game.enemies.map((e) => [e.attack, e.armor])).toEqual([[2, 3], [4, 4], [6, 6]]);
        expect(new Set(game.enemies.map((e) => e.id)).size).toBe(3);
        expect([...game.hero.hand, ...game.hero.deck].map((c) => c.id).sort()).toEqual([...FREE_DECK].sort());
        expect(game.hero.hand).toHaveLength(5);
        expect(game.hexGrid.hexes.size).toBe(FREE_MAP.length);
        expect(game.tutorial.isRunning()).toBe(false);
        expect(modal().textContent).toContain('three orcs');
    });

    it('leaving for a chapter takes the window and the deck away', () => {
        game.startNewGame(1);
        vi.advanceTimersByTime(1000);
        expect(modal()).toBeNull();
        expect(game.tutorial.isRunning()).toBe(true);
        expect(game.hero.hand.map((c) => c.id)).toContain('march');
        expect(game.enemies).toHaveLength(1);
    });

    it('switching to the free game at once does not start the guide later', () => {
        game.startNewGame(1);
        game.startNewGame(FREE_GAME);
        vi.advanceTimersByTime(1000);
        expect(game.tutorial.isRunning()).toBe(false);
    });

    it('a computer player can win it on the real rules', () => {
        for (let i = 0; i < 3; i++) {
            game.startNewGame(FREE_GAME);
            const result = playFreeGame(game, { maxWounds: 3 });
            expect(result.won).toBe(true);
            expect(result.turns).toBeGreaterThan(2);
            expect(modal().textContent).toContain(`Turns: ${result.turns}, wounds: ${result.wounds}`);
        }
    }, 30000);

    it('beating all three shows the result and keeps the best one', () => {
        game.turnManager.turnNumber = 8;
        beatAll();
        expect(modal().textContent).toContain('Turns: 9, wounds: 0');
        expect(bestResult()).toEqual({ turns: 9, wounds: 0 });
        expect(chaptersDone()).toContain(FREE_GAME);

        button(0).click(); // play again
        expect(game.enemies).toHaveLength(3);
        expect(modal().textContent).toContain('Your best – turns: 9');
        game.turnManager.turnNumber = 11;
        beatAll();
        expect(modal().textContent).toContain('Turns: 12');
        expect(modal().textContent).toContain('Your best – turns: 9');
        expect(bestResult().turns).toBe(9);
    });

    it('five wounds are a defeat, without a best result', () => {
        for (let i = 0; i < 4; i++) game.hero.takeWound();
        game.combatOrchestrator.initiateCombat(game.enemies[0]);
        game.combat.phase = 'block';
        game.combatOrchestrator.executeAttackAction();
        game.combatOrchestrator.executeAttackAction();
        game.combatOrchestrator.executeAttackAction();
        expect(modal().textContent).toContain('Defeat');
        expect(bestResult()).toBeNull();
    });

    it('an orc that stands sends the hero back where they came from', () => {
        const orc = game.enemies[0];
        game.hero.position = { ...orc.position };
        game.combatOrchestrator.initiateCombat(orc, { q: -1, r: 0 });
        game.combat.phase = 'attack';
        game.combatOrchestrator.executeAttackAction();
        expect(game.combat).toBeNull();
        expect(game.enemies).toHaveLength(3);
        expect(game.hero.position).toEqual({ q: -1, r: 0 });
    });

    it('one die a turn; undo gives it back, ending the turn cannot be undone', () => {
        game.manaSource.fixDice(['red', 'blue', 'green']);
        expect(game.actionManager.takeMana(0)).toBe('red');
        expect(game.actionManager.takeMana(1)).toBeNull();
        game.actionManager.undoLastAction();
        expect(game.actionManager.takeMana(1)).toBe('blue');
        game.hero.healingPoints = 2;
        game.turnManager.endTurn();
        expect(game.hero.hasMana('blue')).toBe(false);
        expect(game.hero.healingPoints).toBe(0);
        expect(game.actionManager.canUndo()).toBe(false);
        expect(game.actionManager.takeMana(2)).toBe('green');
    });

    it('fewer turns are better, then fewer wounds; broken storage is no best', () => {
        expect(isBetter({ turns: 7, wounds: 5 }, { turns: 8, wounds: 0 })).toBe(true);
        expect(isBetter({ turns: 8, wounds: 1 }, { turns: 8, wounds: 1 })).toBe(false);
        expect(isBetter({ turns: 8, wounds: 0 }, { turns: 8, wounds: 1 })).toBe(true);
        localStorage.setItem('mk_free_best', '{oops');
        expect(bestResult()).toBeNull();
    });
});
