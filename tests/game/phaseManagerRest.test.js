// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PhaseManager } from '../../js/game/PhaseManager.js';

/**
 * Rest flow: the #rest-modal in index.html existed but no JS ever opened
 * it. PhaseManager.rest() called hero.rest() with no selection (discards
 * nothing, draws nothing) and then checked `.success` on the returned
 * array - always falsy - so Rest logged an undefined error and never
 * ended the turn. Rest must open the modal, let the player pick cards to
 * discard, then rest(selected) + end turn. Cancel/close changes nothing.
 */
function restModalDom() {
    document.body.innerHTML = `
        <div class="modal" id="rest-modal">
            <div class="modal-content rest-modal-content">
                <span class="modal-close" id="rest-close">&times;</span>
                <h2>Rasten</h2>
                <div class="rest-cards" id="rest-cards"></div>
                <div class="rest-actions">
                    <button class="btn btn-secondary" id="rest-cancel">Abbrechen</button>
                    <button class="btn btn-primary" id="rest-confirm">Rasten bestätigen</button>
                </div>
            </div>
        </div>`;
}

function makeGame() {
    const hand = [
        { id: 'a', name: 'Swiftness' },
        { id: 'b', name: 'Rage' },
        { id: 'c', name: 'Promise' }
    ];
    return {
        gameState: 'playing',
        turnManager: { endTurn: vi.fn() },
        statisticsManager: { increment: vi.fn() },
        addLog: vi.fn(),
        hero: {
            hand,
            rest: vi.fn((indices) => indices.map((i) => hand[i]))
        }
    };
}

describe('PhaseManager rest modal flow', () => {
    let game;
    let pm;

    beforeEach(() => {
        document.body.innerHTML = '';
        restModalDom();
        game = makeGame();
        pm = new PhaseManager(game);
    });

    it('opens the rest modal with one selectable item per hand card', () => {
        pm.rest();

        const modal = document.getElementById('rest-modal');
        expect(modal.classList.contains('active')).toBe(true);
        const items = document.querySelectorAll('#rest-cards .rest-card-item');
        expect(items.length).toBe(3);
        expect(game.hero.rest).not.toHaveBeenCalled();
        expect(game.turnManager.endTurn).not.toHaveBeenCalled();
    });

    it('confirm rests with the selected indices, closes modal, ends turn', () => {
        pm.rest();
        const items = document.querySelectorAll('#rest-cards .rest-card-item');
        items[0].click();
        items[2].click();
        expect(items[0].classList.contains('selected')).toBe(true);
        expect(items[2].classList.contains('selected')).toBe(true);

        document.getElementById('rest-confirm').click();

        expect(game.hero.rest).toHaveBeenCalledWith([0, 2]);
        expect(document.getElementById('rest-modal').classList.contains('active')).toBe(false);
        expect(game.turnManager.endTurn).toHaveBeenCalledOnce();
    });

    it('cancel closes without resting or ending the turn', () => {
        pm.rest();
        document.querySelectorAll('#rest-cards .rest-card-item')[1].click();
        document.getElementById('rest-cancel').click();

        expect(game.hero.rest).not.toHaveBeenCalled();
        expect(game.turnManager.endTurn).not.toHaveBeenCalled();
        expect(document.getElementById('rest-modal').classList.contains('active')).toBe(false);
    });

    it('close X behaves like cancel', () => {
        pm.rest();
        document.getElementById('rest-close').click();

        expect(game.hero.rest).not.toHaveBeenCalled();
        expect(document.getElementById('rest-modal').classList.contains('active')).toBe(false);
    });

    it('confirm with no selection still ends the turn (plain rest)', () => {
        pm.rest();
        document.getElementById('rest-confirm').click();

        expect(game.hero.rest).toHaveBeenCalledWith([]);
        expect(game.turnManager.endTurn).toHaveBeenCalledOnce();
    });

    it('does nothing outside playing state', () => {
        game.gameState = 'combat';
        pm.rest();
        expect(document.getElementById('rest-modal').classList.contains('active')).toBe(false);
        expect(game.hero.rest).not.toHaveBeenCalled();
    });
});
