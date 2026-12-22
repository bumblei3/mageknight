import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import TutorialManager from '../js/tutorialManager.js';
import { buildGuidedSteps } from '../js/tutorial/tutorialSteps.js';
import { setupTutorialGame } from '../js/tutorial/tutorialSetup.js';
import { TUTORIAL_HAND, TUTORIAL_NEXT_DRAWS, TUTORIAL_DICE } from '../js/tutorial/chapters.js';
import { TUTORIAL_HILLS, TUTORIAL_ORC, TUTORIAL_UNKNOWN } from '../js/scenarios/Tutorial.js';
import { MageKnightGame } from '../js/game.js';
import { eventBus } from '../js/eventBus.js';
import { store } from '../js/store.js';
import { createSpy } from './test-mocks.js';

const ids = buildGuidedSteps().map((s) => s.id);

/** A stand-in game: just the state the steps read. */
function fakeGame(overrides = {}) {
    return {
        hero: { position: { q: 0, r: 0 }, movementPoints: 0, hand: TUTORIAL_HAND.map((id) => ({ id })) },
        turnManager: { turnNumber: 0 },
        enemies: [{ type: 'orc', position: { ...TUTORIAL_ORC } }],
        combat: null,
        combatOrchestrator: { combatBlockTotal: 0, combatAttackTotal: 0 },
        hexGrid: { setTutorialHexes: vi.fn(), clearTutorialHexes: vi.fn(), render: vi.fn() },
        particleSystem: { victoryRainEffect: vi.fn() },
        stopGame: vi.fn(),
        showToast: vi.fn(),
        ...overrides,
    };
}

function clearStorage() {
    localStorage.removeItem('mk_tutorial_completed');
    localStorage.removeItem('mk_chapters_done');
    localStorage.removeItem('mk_tutorial_hidden');
}

const shown = () => document.getElementById('tutorial-title')?.textContent;
const nextBtn = () => document.getElementById('tutorial-next-btn');

describe('TutorialManager (guided tutorial)', () => {
    let game;
    let tm;

    beforeEach(() => {
        vi.useFakeTimers();
        clearStorage();
        eventBus.clear();
        document.body.innerHTML = '<div id="hand-cards"></div><div id="mana-source"></div>';
        game = fakeGame();
        tm = new TutorialManager(game);
    });

    afterEach(() => {
        tm.stop();
        vi.useRealTimers();
    });

    const stepId = () => tm.steps[tm.currentStep].id;
    const tick = () => vi.advanceTimersByTime(350);

    it('has the guided steps in order', () => {
        expect(ids).toEqual(['welcome', 'hand', 'play_march', 'sideways', 'move', 'end_turn',
            'play_stamina', 'enter_fight', 'block', 'attack', 'won', 'explore', 'strong', 'complete']);
    });

    it('start shows the welcome step; start twice keeps one box', () => {
        tm.start();
        tm.start();
        expect(tm.isRunning()).toBe(true);
        expect(stepId()).toBe('welcome');
        expect(document.querySelectorAll('#tutorial-box').length).toBe(1);
        expect(shown()).toBeTruthy();
        expect(game.hexGrid.setTutorialHexes).toHaveBeenCalledWith([TUTORIAL_ORC]);
        // Drawn at once, not only on the next unrelated redraw.
        expect(game.hexGrid.render).toHaveBeenCalled();
    });

    it('info steps page with Weiter / Enter / arrows', () => {
        tm.start();
        expect(nextBtn().style.display).not.toBe('none');
        nextBtn().click();
        expect(stepId()).toBe('hand');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(stepId()).toBe('welcome');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(stepId()).toBe('hand');
    });

    it('an action step has no Weiter, ignores Enter and moves on once done', () => {
        tm.start();
        tm.showStep(ids.indexOf('play_march'));
        expect(nextBtn().style.display).toBe('none');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        tick();
        expect(stepId()).toBe('play_march');
        // The March card is lit up.
        expect(document.querySelector('[data-tutorial-highlight="true"]')).toBeNull(); // no hand DOM here
        game.hero.movementPoints = 2;
        game.hero.hand = game.hero.hand.filter((c) => c.id !== 'march');
        tick();
        expect(stepId()).toBe('sideways');
    });

    it('lights up the card the step names, found by its place in the hand', () => {
        const hand = document.getElementById('hand-cards');
        TUTORIAL_HAND.forEach((id, i) => {
            const el = document.createElement('div');
            el.className = 'mk-card';
            el.dataset.index = String(i);
            el.textContent = id;
            hand.appendChild(el);
        });
        tm.start();
        tm.showStep(ids.indexOf('play_march'));
        const lit = document.querySelector('[data-tutorial-highlight="true"]');
        expect(lit?.textContent).toBe('march');
    });

    it('skips steps the player already did', () => {
        game.hero.position = { ...TUTORIAL_HILLS };
        game.hero.movementPoints = 0;
        tm.start();
        tm.showStep(ids.indexOf('play_march'));
        // play_march, sideways and move are done: the hero stands on the hills.
        expect(stepId()).toBe('end_turn');
    });

    it('goes through the fight steps with the game state', () => {
        tm.start();
        game.turnManager.turnNumber = 1;
        game.hero.position = { ...TUTORIAL_HILLS };
        game.hero.hand = ['determination', 'rage', 'tranquility', 'stamina', 'swiftness'].map((id) => ({ id }));
        tm.showStep(ids.indexOf('play_stamina'));
        expect(stepId()).toBe('play_stamina');
        game.hero.movementPoints = 2;
        tick();
        expect(stepId()).toBe('enter_fight');
        game.combat = { phase: 'block', enemies: game.enemies };
        tick();
        expect(stepId()).toBe('block');
        game.combat.phase = 'attack';
        tick();
        expect(stepId()).toBe('attack');
        game.enemies = [];
        game.combat = null;
        tick();
        expect(stepId()).toBe('won');
        expect(nextBtn().style.display).not.toBe('none');
    });

    it('a broken check never throws out of the poll', () => {
        tm.start();
        tm.showStep(ids.indexOf('move'));
        game.hero = null;
        expect(() => tick()).not.toThrow();
        expect(tm.isRunning()).toBe(true);
    });

    it('the last step completes: flag set, box gone, the game stays', () => {
        tm.start();
        tm.showStep(ids.length - 1);
        expect(game.particleSystem.victoryRainEffect).toHaveBeenCalled();
        nextBtn().click();
        expect(tm.isRunning()).toBe(false);
        expect(localStorage.getItem('mk_tutorial_completed')).toBe('true');
        expect(document.getElementById('tutorial-box')).toBeNull();
        expect(game.stopGame).not.toHaveBeenCalled();
        expect(game.showToast).toHaveBeenCalled();
    });

    it('Überspringen / Escape close the guide only: the game stays, T starts over', () => {
        tm.start();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(tm.isRunning()).toBe(false);
        expect(game.stopGame).not.toHaveBeenCalled();
        expect(document.getElementById('tutorial-never-btn')).toBeNull();

        tm.start();
        document.getElementById('tutorial-skip-btn').click();
        expect(tm.isRunning()).toBe(false);
        expect(localStorage.getItem('mk_tutorial_completed')).toBeNull();
    });

    it('marks the page while the box is open (other hints hide), unmarks on close', () => {
        expect(document.body.classList.contains('tutorial-running')).toBe(false);
        tm.start();
        expect(document.body.classList.contains('tutorial-running')).toBe(true);
        tm.skip();
        expect(document.body.classList.contains('tutorial-running')).toBe(false);
        tm.start();
        tm.stop();
        expect(document.body.classList.contains('tutorial-running')).toBe(false);
    });

    it('says "do it in the game" once, at the first action step', () => {
        tm.start();
        const hint = () => document.getElementById('tutorial-shortcut-hint').textContent;
        const at = (id) => { tm.showStep(tm.steps.findIndex((s) => s.id === id)); return hint(); };
        expect(at('welcome')).toBe('');
        expect(at('play_march')).not.toBe('');
        expect(at('sideways')).toBe('');
        expect(at('block')).toBe('');
    });

    it('knows when the player is off the planned path', () => {
        const step = (id) => tm.steps.find((s) => s.id === id);
        const g = (hand, extra = {}) => ({ hero: { hand: hand.map((id) => ({ id })), movementPoints: 0, position: { q: 0, r: 0 }, ...extra } });
        const entry = { hand: ['march', 'promise', 'determination', 'rage', 'tranquility'] };
        // March step: March played is on track, Rage is not, Promise only sideways.
        expect(step('play_march').offTrack(g(['promise', 'determination', 'rage', 'tranquility'], { movementPoints: 2 }), entry)).toBe(false);
        expect(step('play_march').offTrack(g(['march', 'promise', 'determination', 'tranquility']), entry)).toBe(true);
        expect(step('play_march').offTrack(g(['march', 'determination', 'rage', 'tranquility'], { movementPoints: 1 }), entry)).toBe(false);
        expect(step('play_march').offTrack(g(['march', 'determination', 'rage', 'tranquility'], { movementPoints: 0 }), entry)).toBe(true);
        // Move step: a hex other than start or hills.
        expect(step('move').offTrack(g([], { position: { q: 0, r: 1 } }), entry)).toBe(true);
        expect(step('move').offTrack(g([], { position: { q: 0, r: 0 } }), entry)).toBe(false);
        // Fight step: on the orc hex the fight only waits for the move
        // animation; that is the goal, not a different move.
        const fight = { ...g([], { position: { ...TUTORIAL_ORC } }), enemies: [{ type: 'orc' }], combat: null };
        expect(step('enter_fight').offTrack(fight, entry)).toBe(false);
        expect(step('enter_fight').offTrack({ ...fight, hero: { ...fight.hero, position: { q: 0, r: 1 } } }, entry)).toBe(true);
        expect(step('enter_fight').offTrack({ ...fight, hero: { ...fight.hero, position: { ...TUTORIAL_HILLS } } }, entry)).toBe(false);
    });

    it('shows the hand in colour in the card step, locked for clicks elsewhere', () => {
        const hand = document.getElementById('hand-cards');
        game.hero.hand = TUTORIAL_HAND.map((id) => ({ id }));
        TUTORIAL_HAND.forEach((id, i) => {
            const el = document.createElement('div');
            el.className = 'mk-card';
            el.dataset.index = String(i);
            hand.appendChild(el);
        });
        game.tutorial = tm; // cardLock asks the game's tutorial what is allowed
        tm.start();
        tm.showStep(ids.indexOf('hand'));
        expect(document.querySelectorAll('.mk-card--locked').length).toBe(0);
        expect(tm.currentAllow()).toMatchObject({ cards: [], readFirst: true });
        tm.showStep(ids.indexOf('welcome'));
        expect(document.querySelectorAll('.mk-card--locked').length).toBe(TUTORIAL_HAND.length);
    });

    it('shows the off-track note while off the path, hides it when back', () => {
        tm.start();
        const i = tm.steps.findIndex((s) => s.id === 'play_march');
        game.hero.hand = ['march', 'promise', 'determination', 'rage', 'tranquility'].map((id) => ({ id }));
        tm.showStep(i);
        const note = () => document.getElementById('tutorial-offtrack').style.display;
        expect(note()).toBe('none');
        game.hero.hand = game.hero.hand.filter((c) => c.id !== 'rage');
        tick();
        expect(note()).toBe('block');
        game.actionManager = { undoLastAction: vi.fn(() => { game.hero.hand.push({ id: 'rage' }); }) };
        document.getElementById('tutorial-undo-btn').click();
        expect(game.actionManager.undoLastAction).toHaveBeenCalled();
        expect(note()).toBe('none');
    });

    it('offers to start over when the fight ended and the orc still stands', () => {
        tm.start();
        game.showTutorial = vi.fn();
        game.enemies = [{ type: 'orc' }];
        game.combat = { phase: 'attack', enemy: { attack: 2, armor: 3 } };
        game.combatOrchestrator = { combatBlockTotal: 0, combatAttackTotal: 0 };
        tm.showStep(tm.steps.findIndex((s) => s.id === 'attack'));
        const box = () => document.getElementById('tutorial-offtrack');
        const restart = () => document.getElementById('tutorial-restart-btn');
        expect(box().style.display).toBe('none');
        game.combat = null; // retreat: the orc got away
        tick();
        expect(box().style.display).toBe('block');
        expect(restart().style.display).toBe('inline-block');
        expect(document.getElementById('tutorial-undo-btn').style.display).toBe('none');
        expect(document.getElementById('tutorial-offtrack-text').textContent).toMatch(/neu|again/i);
        restart().click();
        expect(game.showTutorial).toHaveBeenCalled();
    });

    it('offers to start over when off the path and nothing is left to undo', () => {
        tm.start();
        const i = tm.steps.findIndex((s) => s.id === 'play_march');
        game.hero.hand = ['march', 'promise', 'determination', 'rage', 'tranquility'].map((id) => ({ id }));
        tm.showStep(i);
        game.hero.hand = game.hero.hand.filter((c) => c.id !== 'rage');
        game.actionManager = { canUndo: () => true, undoLastAction: vi.fn() };
        tick();
        expect(document.getElementById('tutorial-undo-btn').style.display).toBe('inline-block');
        expect(document.getElementById('tutorial-restart-btn').style.display).toBe('none');
        game.actionManager.canUndo = () => false;
        tick();
        expect(document.getElementById('tutorial-undo-btn').style.display).toBe('none');
        expect(document.getElementById('tutorial-restart-btn').style.display).toBe('inline-block');
    });

    it('counts block and attack live in the fight steps', () => {
        tm.start();
        const el = () => document.getElementById('tutorial-progress');
        game.combat = { phase: 'block', enemy: { attack: 2, armor: 3 } };
        game.combatOrchestrator = { combatBlockTotal: 0, combatAttackTotal: 0 };
        tm.showStep(tm.steps.findIndex((s) => s.id === 'block'));
        expect(el().style.display).toBe('block');
        expect(el().textContent).toMatch(/0/);
        expect(el().textContent).not.toContain('✓');
        game.combatOrchestrator.combatBlockTotal = 2;
        tick();
        expect(el().textContent).toContain('✓');
        game.combat.phase = 'attack';
        game.combatOrchestrator.combatAttackTotal = 2;
        tm.showStep(tm.steps.findIndex((s) => s.id === 'attack'));
        expect(el().textContent).toMatch(/2.*3/);
        tm.showStep(tm.steps.findIndex((s) => s.id === 'hand'));
        expect(el().style.display).toBe('none');
    });

    it('stop closes the box but keeps the game', () => {
        tm.start();
        tm.stop();
        expect(tm.isRunning()).toBe(false);
        expect(game.stopGame).not.toHaveBeenCalled();
        tick();
    });
});

describe('tutorial scenario setup', () => {
    beforeEach(() => {
        store.clearListeners();
        store.reset();
        eventBus.clear();
        document.body.innerHTML = '<canvas id="game-board"></canvas><div id="game-log"></div><div id="hand-cards"></div>';
    });

    function makeGame() {
        const game = new MageKnightGame();
        const ui = new Proxy({ elements: new Proxy({}, { get: () => ({ style: {}, getBoundingClientRect: () => ({}) }) }) }, {
            get: (target, key) => (key in target ? target[key] : createSpy()),
        });
        game.ui = ui;
        return game;
    }

    it('fixes hand, next draws, map and the one orc', () => {
        const game = makeGame();
        vi.useFakeTimers();
        game.startNewGame();
        vi.useRealTimers();
        expect(game.hero.hand.map((c) => c.id)).toEqual(TUTORIAL_HAND);
        // drawCard pops from the end: the next draws come in this order.
        const deck = game.hero.deck.map((c) => c.id);
        expect(deck.slice(-TUTORIAL_NEXT_DRAWS.length).reverse()).toEqual(TUTORIAL_NEXT_DRAWS);
        // Same 15 cards as a normal Goldyx game: nothing lost or added.
        expect(game.hero.deck.length + game.hero.hand.length).toBe(15);
        expect(game.enemies.map((e) => [e.type, e.position.q, e.position.r])).toEqual([['orc', TUTORIAL_ORC.q, TUTORIAL_ORC.r]]);
        expect(game.hexGrid.getHex(TUTORIAL_HILLS.q, TUTORIAL_HILLS.r).terrain).toBe('hills');
        expect(game.volkare?.isActive).toBeFalsy();
    });

    it('fixes the dice for every tutorial turn; free play rolls again', () => {
        const game = makeGame();
        vi.useFakeTimers();
        game.startNewGame();
        vi.useRealTimers();
        const colors = () => game.manaSource.getAvailableDice().map((d) => d.color);
        expect(colors()).toEqual(TUTORIAL_DICE);
        game.manaSource.takeDie(0);
        game.manaSource.recharge();
        expect(colors()).toEqual(TUTORIAL_DICE);
        // Skipping the guide lets the source roll again from the next turn.
        const roll = vi.spyOn(game.manaSource, 'rollDie').mockReturnValue('green');
        game.tutorial.skip();
        game.manaSource.takeDie(0);
        game.manaSource.recharge();
        expect(roll).toHaveBeenCalled();
        expect(colors()[0]).toBe('green');
    });

    it('explore: hidden tile, 2 movement from next to it, no walking onto it', () => {
        const game = makeGame();
        vi.useFakeTimers();
        game.startNewGame();
        vi.useRealTimers();
        const hidden = () => TUTORIAL_UNKNOWN.filter(({ q, r }) => game.hexGrid.getHex(q, r).revealed === false).length;
        const [first] = TUTORIAL_UNKNOWN;
        expect(hidden()).toBe(3);
        // Hidden hexes cannot be walked onto.
        expect(game.hexGrid.getMovementCost(first.q, first.r)).toBe(999);
        // Too far from the start hex.
        game.hero.movementPoints = 5;
        expect(game.explore(first.q, first.r)).toBe(false);
        expect(hidden()).toBe(3);
        // Next to it but too little movement.
        game.hero.position = { ...TUTORIAL_ORC };
        game.enemies = [];
        game.hero.movementPoints = 1;
        expect(game.explore(first.q, first.r)).toBe(false);
        expect(hidden()).toBe(3);
        // Next to it with 2: the whole tile is revealed, 2 paid.
        game.hero.movementPoints = 2;
        expect(game.explore(first.q, first.r)).toBe(true);
        expect(hidden()).toBe(0);
        expect(game.hero.movementPoints).toBe(0);
        expect(game.hexGrid.getMovementCost(first.q, first.r)).toBeLessThan(999);
        // Nothing left to explore.
        expect(game.explore(first.q, first.r)).toBe(false);
    });

    it('the explore step is done once the tile is revealed, off track without movement', () => {
        const step = buildGuidedSteps().find((s) => s.id === 'explore');
        const hexes = new Map(TUTORIAL_UNKNOWN.map(({ q, r }) => [`${q},${r}`, { revealed: false }]));
        const g = (mp, hand) => ({ hero: { movementPoints: mp, hand: hand.map((id) => ({ id })), position: { ...TUTORIAL_ORC } }, hexGrid: { getHex: (q, r) => hexes.get(`${q},${r}`) } });
        expect(step.doneWhen(g(0, ['swiftness']))).toBe(false);
        expect(step.focus(g(0, ['swiftness'])).card).toBe('swiftness');
        expect(step.focus(g(2, [])).hexes).toHaveLength(3);
        expect(step.offTrack(g(0, ['swiftness']), { hand: [] })).toBe(false);
        expect(step.offTrack(g(0, []), { hand: [] })).toBe(true);
        hexes.forEach((h) => { h.revealed = true; });
        expect(step.doneWhen(g(0, []))).toBe(true);
    });

    it('setupTutorialGame keeps every card of the deck', () => {
        const hand = [{ id: 'rage' }, { id: 'march' }];
        const deck = ['promise', 'determination', 'tranquility', 'stamina', 'swiftness', 'threaten'].map((id) => ({ id }));
        const game = { hero: { hand, deck, discard: [{ id: 'concentration' }] }, enemies: [], entityManager: {} };
        setupTutorialGame(game);
        const all = [...game.hero.hand, ...game.hero.deck].map((c) => c.id).sort();
        expect(all).toEqual(['concentration', 'determination', 'march', 'promise', 'rage', 'stamina', 'swiftness', 'threaten', 'tranquility'].sort());
        expect(game.hero.discard).toEqual([]);
    });
});

describe('tutorial: the orc out of reach', () => {
    it('play_stamina and enter_fight are stuck at the hills with less than 2 movement left', async () => {
        const { buildGuidedSteps } = await import('../js/tutorial/tutorialSteps.js');
        const steps = buildGuidedSteps();
        const g = (hand, mpts = 0) => ({
            hero: { position: { q: 1, r: -1 }, movementPoints: mpts, hand: hand.map((id) => ({ id, basicEffect: id === 'stamina' ? { movement: 2 } : {} })) },
            enemies: [{ type: 'orc' }],
            combat: null,
        });
        for (const id of ['play_stamina', 'enter_fight']) {
            const s = steps.find((x) => x.id === id);
            expect(s.stuck(g([]))).toBe(true);
            expect(s.stuck(g(['rage']))).toBe(true);
            expect(s.stuck(g(['rage', 'promise']))).toBe(false); // two sideways
            expect(s.stuck(g(['stamina']))).toBe(false);
            expect(s.stuck(g([], 2))).toBe(false);
        }
    });
});

describe('tutorial: spent fight cards and a fight that cannot be won', () => {
    it('end_turn is off track when a card is played before ending the turn', async () => {
        const { buildGuidedSteps } = await import('../js/tutorial/tutorialSteps.js');
        const s = buildGuidedSteps().find((x) => x.id === 'end_turn');
        const entry = { hand: ['determination', 'rage', 'tranquility'] };
        const g = (hand) => ({ hero: { hand: hand.map((id) => ({ id })) }, enemies: [{ type: 'orc' }], combat: null });
        expect(s.offTrack(g(['determination', 'rage', 'tranquility']), entry)).toBe(false);
        expect(s.offTrack(g(['determination', 'tranquility']), entry)).toBe(true);
    });

    it('attack is stuck when the hand can no longer reach the armor', async () => {
        const { buildGuidedSteps } = await import('../js/tutorial/tutorialSteps.js');
        const s = buildGuidedSteps().find((x) => x.id === 'attack');
        const g = (total, hand) => ({
            hero: { hand: hand.map((a) => ({ basicEffect: { attack: a } })) },
            enemies: [{ type: 'orc' }],
            combat: { phase: 'attack', enemy: { armor: 3 } },
            combatOrchestrator: { combatAttackTotal: total },
        });
        expect(s.stuck(g(2, []))).toBe(true);
        expect(s.stuck(g(2, [0]))).toBe(false); // one sideways
        expect(s.stuck(g(0, [2, 0]))).toBe(false); // Rage + sideways
        expect(s.stuck(g(0, [0, 0]))).toBe(true);
    });

    it('attack counts Rage strong while its red mana is at hand', async () => {
        const { buildGuidedSteps } = await import('../js/tutorial/tutorialSteps.js');
        const s = buildGuidedSteps().find((x) => x.id === 'attack');
        const rage = { id: 'rage', color: 'red', basicEffect: { attack: 2 }, strongEffect: { attack: 4 } };
        const g = ({ held = false, inSource = false } = {}) => ({
            hero: { hand: [rage], hasMana: (c) => held && c === 'red' },
            manaSource: { hasColor: (c) => inSource && c === 'red' },
            enemies: [{ type: 'orc' }],
            combat: { phase: 'attack', enemy: { armor: 3 } },
            combatOrchestrator: { combatAttackTotal: 0 },
        });
        // Rage alone: 2 basic is not enough, 4 strong is.
        expect(s.stuck(g())).toBe(true);
        expect(s.stuck(g({ held: true }))).toBe(false);
        expect(s.stuck(g({ inSource: true }))).toBe(false);
        // The box points at the red die first, then at Rage.
        expect(s.focus(g({ inSource: true }))).toEqual({ selector: '#mana-source .mana-die.red:not(.used)' });
        expect(s.focus(g({ held: true }))).toEqual({ card: 'rage' });
        // No red left anywhere: straight to Rage (basic + sideways).
        expect(s.focus(g())).toEqual({ card: 'rage' });
    });
});
