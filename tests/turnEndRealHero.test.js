import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MageKnightGame } from '../js/game.js';
import { getEndTurnWarnings } from '../js/ui/endTurnGuard.js';

/** With the real hero: wounds and drawn cards are lists, not numbers. */
describe('ending the turn with the real hero', () => {
    let game;

    beforeEach(() => {
        vi.useFakeTimers();
        document.body.innerHTML = '<canvas id="game-board"></canvas><div id="hand-cards"></div><div id="mana-source"></div>';
        game = new MageKnightGame();
        game.startNewGame(1);
        game.hero.movementPoints = 0;
    });

    afterEach(() => {
        game.tutorial.stop();
        game.destroy();
        vi.useRealTimers();
    });

    const warned = () => getEndTurnWarnings(game).some((w) => w.id === 'heal');

    it('warns about unused healing only with a wound', () => {
        game.hero.healingPoints = 1;
        expect(warned()).toBe(false);
        game.hero.takeWound();
        expect(warned()).toBe(true);
        game.hero.healingPoints = 0;
        expect(warned()).toBe(false);
    });

    it('logs how many cards were drawn', () => {
        const log = vi.spyOn(game, 'addLog');
        game.hero.hand.splice(0, 2);
        game.turnManager.endTurn();
        expect(log).toHaveBeenCalledWith('Drew 2 card(s)', 'info');
    });
});
