import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MageKnightGame } from '../js/game.js';
import { CHAPTERS, chapterNumber } from '../js/tutorial/chapters.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { eventBus } from '../js/eventBus.js';
import { store } from '../js/store.js';

/** Chapter 2 against the real game rules: the numbers in the texts must hold. */
describe('chapter 2: wounds and healing', () => {
    let game;

    beforeEach(() => {
        vi.useFakeTimers();
        eventBus.clear();
        store.clearListeners();
        document.body.innerHTML = '<canvas id="game-board"></canvas><div id="hand-cards"></div><div id="mana-source"></div>';
        game = new MageKnightGame();
        game.startNewGame(2);
    });

    afterEach(() => {
        game.tutorial.stop();
        game.destroy();
        vi.useRealTimers();
    });

    const step = (id) => CHAPTERS[2].steps().find((s) => s.id === id);
    const fight = () => {
        game.hero.position = { q: 1, r: -1 };
        game.combatOrchestrator.initiateCombat(game.enemies[0]);
    };
    const takeDamage = () => {
        game.combatOrchestrator.executeAttackAction(); // end block
        game.combatOrchestrator.executeAttackAction(); // take the damage
    };
    const play = (id, strong = false) => game.hero.playCard(game.hero.hand.findIndex((c) => c.id === id), strong);

    it('sets up its own orc, hand, dice and map', () => {
        expect(game.chapter).toBe(2);
        expect(game.enemies).toHaveLength(1);
        expect(game.enemies[0]).toMatchObject({ type: 'orc', attack: 4, armor: 4, position: { q: 1, r: -1 } });
        expect(game.hero.hand.map((c) => c.id)).toEqual(['swiftness', 'determination', 'rage', 'rage', 'tranquility']);
        expect(game.manaSource.getAvailableDice().map((d) => d.color)).toEqual(['green', 'green', 'green']);
        // Chapter 1's hexes are gone, not left beside the new map.
        expect(game.hexGrid.hexes.size).toBe(CHAPTERS[2].map.length);
    });

    it('going back to chapter 1 restores its map, orc and steps', () => {
        game.startNewGame();
        vi.advanceTimersByTime(700);
        expect(game.chapter).toBe(1);
        expect(game.enemies[0]).toMatchObject({ attack: 2, armor: 3 });
        expect(game.hexGrid.hexes.size).toBe(CHAPTERS[1].map.length + CHAPTERS[1].unknown.length);
        expect(game.tutorial.steps[0].id).toBe('welcome');
    });

    it('an unknown chapter falls back to the first', () => {
        expect(chapterNumber(99)).toBe(1);
        expect(chapterNumber(null)).toBe(1);
        expect(chapterNumber(2)).toBe(2);
    });

    it('unblocked, the orc deals exactly two wounds, both in the hand', () => {
        fight();
        expect(step('w_no_block').doneWhen(game)).toBe(false);
        game.combatOrchestrator.executeAttackAction();
        expect(step('w_no_block').doneWhen(game)).toBe(true);
        expect(step('w_damage').doneWhen(game)).toBe(false);
        game.combatOrchestrator.executeAttackAction();
        expect(step('w_damage').doneWhen(game)).toBe(true);
        expect(game.hero.wounds).toHaveLength(2);
        expect(game.hero.hand.filter((c) => c.isWound())).toHaveLength(2);
        expect(game.hero.hand.some((c) => c.id === step('w_wounds').focus(game).card)).toBe(true);
    });

    it('both Rage cards beat it; with one spent elsewhere the step says it is stuck', () => {
        fight();
        takeDamage();
        expect(step('w_attack').stuck(game)).toBe(false);
        game.hero.hand = game.hero.hand.filter((c) => c.isWound());
        expect(step('w_attack').stuck(game)).toBe(true);
        game.combatOrchestrator.combatAttackTotal = 4;
        expect(step('w_attack').stuck(game)).toBe(false);
        game.combatOrchestrator.executeAttackAction();
        expect(step('w_attack').doneWhen(game)).toBe(true);
        expect(game.enemies).toHaveLength(0);
    });

    it('strong Tranquility heals both wounds; basic is off track', () => {
        game.hero.takeWound();
        game.hero.takeWound();
        const tranquility = step('w_tranquility');
        expect(tranquility.focus(game).selector).toContain('green');
        expect(tranquility.offTrack(game, { hand: [] })).toBe(false);

        const before = game.hero.getState();
        play('tranquility');
        expect(tranquility.doneWhen(game)).toBe(false);
        expect(tranquility.offTrack(game, { hand: [] })).toBe(true);

        game.hero.loadState(before);
        game.hero.takeManaFromSource?.('green');
        if (!game.hero.hasMana('green')) game.hero.tempMana.push('green');
        expect(tranquility.focus(game).card).toBe('tranquility');
        play('tranquility', true);
        expect(tranquility.doneWhen(game)).toBe(true);
        expect(step('w_heal').doneWhen(game)).toBe(false);
        game.applyHealing();
        expect(step('w_heal').progress(game)).toMatchObject({ have: 1, need: 2 });
        game.applyHealing();
        expect(step('w_heal').doneWhen(game)).toBe(true);
        expect(game.hero.hand.some((c) => c.isWound())).toBe(false);
    });

    it('ending the turn with wounds left is stuck; the restart stays in chapter 2', () => {
        game.hero.takeWound();
        game.turnManager.turnNumber = 1;
        expect(step('w_heal').stuck(game)).toBe(true);
        vi.advanceTimersByTime(700);
        const spy = vi.spyOn(game, 'showTutorial').mockImplementation(() => {});
        game.tutorial.restartTutorial();
        expect(spy).toHaveBeenCalledWith(2);
    });

    it('every step has its texts in both languages', () => {
        const at = (o, key) => key.split('.').reduce((x, k) => x?.[k], o);
        for (const s of CHAPTERS[2].steps()) {
            for (const lang of [de, en]) {
                expect(at(lang, s.titleKey), s.titleKey).toBeTruthy();
                expect(at(lang, s.textKey), s.textKey).toBeTruthy();
            }
        }
    });

    it('chapter 1 ends with the way on to chapter 2', () => {
        game.startNewGame(1);
        vi.advanceTimersByTime(700);
        const tm = game.tutorial;
        expect(document.getElementById('tutorial-chapter-btn').style.display).toBe('none');
        tm.showStep(tm.steps.length - 1);
        const btn = document.getElementById('tutorial-chapter-btn');
        expect(btn.style.display).toBe('inline-block');
        btn.click();
        expect(game.chapter).toBe(2);
        vi.advanceTimersByTime(700);
        expect(tm.steps[tm.currentStep].id).toBe('w_welcome');
    });
});
