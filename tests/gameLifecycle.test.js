import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MageKnightGame } from '../js/game.js';
import { eventBus } from '../js/eventBus.js';
import { GAME_EVENTS } from '../js/constants.js';
import { store } from '../js/store.js';
import { createSpy } from './test-mocks.js';

function makeGame() {
    document.body.innerHTML = `
        <canvas id="game-board"></canvas>
        <div id="game-log"></div>
        <div id="hand-cards"></div>
        <div id="mana-source"></div>
        <div id="fame-value">0</div>
        <div id="reputation-value">0</div>
        <div id="hero-armor">0</div>
        <div id="hero-handlimit">0</div>
        <div id="hero-wounds">0</div>
        <div id="hero-name">Hero</div>
        <div id="movement-points">0</div>
        <div id="skill-list"></div>
        <div id="healing-points">0</div>
        <div id="mana-bank"></div>
        <div id="particle-layer" class="canvas-layer"></div>
        <div id="game-container" style="position: relative;"></div>
    `;
    const game = new MageKnightGame();
    // Mock UI to avoid DOM side effects
    game.ui = {
        addLog: createSpy(),
        showCombatPanel: createSpy(),
        hideCombatPanel: createSpy(),
        updateCombatInfo: createSpy(),
        updatePhaseIndicator: createSpy(),
        updateStats: createSpy(),
        renderHand: createSpy(),
        renderManaSource: vi.fn(),
        renderHandCards: createSpy(),
        updateHeroStats: createSpy(),
        updateMovementPoints: createSpy(),
        renderUnits: createSpy(),
        setButtonEnabled: createSpy(),
        showScenarioSelection: createSpy(() => Promise.resolve()),
        showHeroSelection: createSpy(() => Promise.resolve()),
        showSaveLoad: createSpy(() => Promise.resolve(null)),
        showSettings: createSpy(() => Promise.resolve()),
        showShortcuts: createSpy(() => Promise.resolve()),
        refreshTranslations: createSpy(),
        setupHelpSystem: createSpy(),
        setupParticleSystem: createSpy(() => null),
        destroy: createSpy(),
        elements: {
            playedCards: { getBoundingClientRect: () => ({ top: 0, right: 0 }) },
            handCards: { getBoundingClientRect: () => ({ top: 0, left: 0, right: 100, bottom: 100 }) },
            exploreBtn: { style: {} },
            visitBtn: { style: {} },
            gameContainer: { style: { position: 'relative' } },
        },
    };
    return game;
}

describe('MageKnightGame - visual effects, lifecycle', () => {
    let game;

    beforeEach(() => {
        store.clearListeners();
        store.reset();
        eventBus.clear();
        game = makeGame();
    });

    afterEach(() => {
        eventBus.clear();
        store.clearListeners();
        vi.restoreAllMocks();
    });

    describe('haptics', () => {
        it('vibrates when navigator.vibrate is available', () => {
            const vib = vi.fn();
            navigator.vibrate = vib;
            game.haptics(50);
            expect(vib).toHaveBeenCalledWith(50);
            delete navigator.vibrate;
        });

        it('does nothing when navigator.vibrate is missing', () => {
            const orig = navigator.vibrate;
            delete navigator.vibrate;
            expect(() => game.haptics(50)).not.toThrow();
            if (orig !== undefined) navigator.vibrate = orig;
        });
    });

    describe('addLog', () => {
        it('emits LOG_ADDED for a non-empty message', () => {
            let captured = null;
            eventBus.on(GAME_EVENTS.LOG_ADDED, (d) => { captured = d; });
            game.addLog('Hallo Welt', 'info');
            expect(captured).not.toBeNull();
            expect(captured.message).toBe('Hallo Welt');
            expect(captured.type).toBe('info');
        });

        it('does not emit for an empty message', () => {
            let count = 0;
            eventBus.on(GAME_EVENTS.LOG_ADDED, () => { count++; });
            game.addLog('', 'info');
            expect(count).toBe(0);
        });
    });

    describe('setupVisualEffectsListeners', () => {
        beforeEach(() => {
            game.particleSystem = {
                triggerShake: vi.fn(),
                dustCloudEffect: vi.fn(),
                trailEffect: vi.fn(),
                shieldBlockEffect: vi.fn(),
                createFloatingText: vi.fn(),
                damageSplatter: vi.fn(),
                createDamageNumber: vi.fn(),
            };
            game.haptics = vi.fn();
            game.hexGrid = {
                axialToPixel: (q, r) => ({ x: q * 10, y: r * 10 }),
            };
        });

        it('HERO_MOVE_STEP triggers dust + trail', () => {
            eventBus.emit(GAME_EVENTS.HERO_MOVE_STEP, { from: { q: 0, r: 0 }, to: { q: 1, r: 0 } });
            expect(game.particleSystem.dustCloudEffect).toHaveBeenCalled();
            expect(game.particleSystem.trailEffect).toHaveBeenCalled();
        });

        it('COMBAT_BLOCK triggers shield + floating text', () => {
            eventBus.emit(GAME_EVENTS.COMBAT_BLOCK, { enemyPos: { q: 2, r: 1 } });
            expect(game.particleSystem.shieldBlockEffect).toHaveBeenCalled();
            expect(game.particleSystem.createFloatingText).toHaveBeenCalled();
        });

        it('the phone buzzes when the hero is hit, already for one wound', () => {
            eventBus.emit(GAME_EVENTS.COMBAT_DAMAGE, { targetPos: { q: 1, r: 1 }, amount: 1, targetType: 'hero' });
            expect(game.haptics).toHaveBeenCalledWith(40);
            // CombatOrchestrator draws the number; a second one lay on top of it.
            expect(game.particleSystem.createDamageNumber).not.toHaveBeenCalled();
        });

        it('no buzz without a wound or for a hit on the enemy', () => {
            eventBus.emit(GAME_EVENTS.COMBAT_DAMAGE, { targetPos: { q: 1, r: 1 }, amount: 0, targetType: 'hero' });
            eventBus.emit(GAME_EVENTS.COMBAT_DAMAGE, { targetPos: { q: 1, r: 1 }, amount: 5, targetType: 'enemy' });
            expect(game.haptics).not.toHaveBeenCalled();
        });

    });

    describe('handleResize', () => {
        it('resizes canvas when present', () => {
            const canvas = document.getElementById('game-board');
            game.handleResize();
            expect(canvas.width).toBe(window.innerWidth);
            expect(canvas.height).toBe(window.innerHeight);
        });

        it('does not crash when canvas is missing', () => {
            document.body.innerHTML = '';
            expect(() => game.handleResize()).not.toThrow();
        });
    });

    describe('destroy', () => {
        it('cleans up subsystems that exist', () => {
            const uiDestroy = vi.fn();
            const touchDestroy = vi.fn();
            const interactionDestroy = vi.fn();
            const debugDestroy = vi.fn();
            game.ui = { destroy: uiDestroy };
            game.touchController = { destroy: touchDestroy };
            game.interactionController = { destroy: interactionDestroy };
            game.debug = { destroy: debugDestroy };
            expect(() => game.destroy()).not.toThrow();
            expect(uiDestroy).toHaveBeenCalled();
            expect(touchDestroy).toHaveBeenCalled();
        });

        it('skips missing subsystems safely', () => {
            game.ui = null;
            game.touchController = null;
            game.interactionController = null;
            game.debug = null;
            expect(() => game.destroy()).not.toThrow();
        });
    });

    describe('startNewGame', () => {

        it('resets turn number and game state', () => {
            game.startNewGame(null, 'goldyx');
            expect(game.turnNumber).toBe(0);
            expect(game.gameState).toBe('playing');
        });

        it('starts the guided steps with every new game (the game is the tutorial)', () => {
            const startSpy = vi.fn();
            game.tutorial = { start: startSpy, stop: vi.fn() };
            vi.useFakeTimers();
            game.startNewGame();
            vi.advanceTimersByTime(2000);
            vi.useRealTimers();
            expect(startSpy).toHaveBeenCalledOnce();
        });
    });

    describe('helper delegators', () => {
        it('getter/setter combat totals proxy to orchestrator', () => {
            expect(game.combatAttackTotal).toBe(0);
            game.combatAttackTotal = 7;
            expect(game.combatAttackTotal).toBe(7);
            expect(game.combatBlockTotal).toBe(0);
            game.combatBlockTotal = 3;
            expect(game.combatBlockTotal).toBe(3);
            expect(game.combatRangedTotal).toBe(0);
        });

        it('turnNumber getter/setter proxy to turnManager', () => {
            game.turnNumber = 5;
            expect(game.turnNumber).toBe(5);
        });

        it('sound getter lazily initializes SoundManager', () => {
            // Reset lazy cache
            game.sound = null;
            const s = game.sound;
            expect(s).toBeTruthy();
            // second access returns same instance
            expect(game.sound).toBe(s);
        });

        it('tutorial getter lazily initializes', () => {
            game.tutorial = null;
            expect(game.tutorial).toBeTruthy();
        });

        it('showTutorial starts the tutorial scenario (after asking, from a running game)', () => {
            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
            const newGameSpy = vi.spyOn(game, 'startNewGame').mockImplementation(() => {});
            game.showTutorial();
            expect(newGameSpy).toHaveBeenCalled();
            newGameSpy.mockRestore();
            confirmSpy.mockRestore();
        });

        it('showToast and showNotification emit events', () => {
            let toast = null, note = null;
            eventBus.on(GAME_EVENTS.TOAST_SHOW, (d) => { toast = d; });
            eventBus.on(GAME_EVENTS.NOTIFICATION_SHOW, (d) => { note = d; });
            game.showToast('hi', 'warn');
            game.showNotification('yo', 'info');
            expect(toast.message).toBe('hi');
            expect(note.message).toBe('yo');
        });

        it('getPlayableCardsCount delegates to mana source', () => {
            const result = game.getPlayableCardsCount();
            expect(result).toHaveProperty('playable');
            expect(result).toHaveProperty('total');
        });
    });
});
