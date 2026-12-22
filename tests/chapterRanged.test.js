import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MageKnightGame } from '../js/game.js';
import { CHAPTERS } from '../js/tutorial/chapters.js';
import { GOLDYX_STARTER_DECK } from '../js/card/CardDefinitions.js';
import { TooltipManager } from '../js/ui/TooltipManager.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { eventBus } from '../js/eventBus.js';
import { store } from '../js/store.js';

/** Chapter 3 against the real game rules: the numbers in the texts must hold. */
describe('chapter 3: ranged attack', () => {
    let game;

    beforeEach(() => {
        vi.useFakeTimers();
        eventBus.clear();
        store.clearListeners();
        document.body.innerHTML = '<canvas id="game-board"></canvas><div id="hand-cards"></div><div id="mana-source"></div>';
        game = new MageKnightGame();
        game.startNewGame(3);
        vi.advanceTimersByTime(700);
    });

    afterEach(() => {
        game.tutorial.stop();
        game.destroy();
        vi.useRealTimers();
    });

    const step = (id) => CHAPTERS[3].steps().find((s) => s.id === id);
    const orch = () => game.combatOrchestrator;
    const fight = () => {
        game.hero.position = { q: 1, r: 0 };
        orch().initiateCombat(game.enemies[0]);
    };
    const shoot = (strong) => {
        if (strong) game.hero.tempMana.push('blue');
        const i = game.hero.hand.findIndex((c) => c.id === 'bowshot');
        orch().playCardInCombat(i, game.hero.hand[i], strong);
    };

    it('sets up its orc and hand; Bowshot exists only here', () => {
        expect(game.enemies[0]).toMatchObject({ attack: 6, armor: 6, position: { q: 1, r: 0 } });
        expect(game.hero.hand.map((c) => c.id)).toEqual(CHAPTERS[3].hand);
        expect(GOLDYX_STARTER_DECK).not.toContain('bowshot');
        game.startNewGame(1);
        expect([...game.hero.hand, ...game.hero.deck].some((c) => c.id === 'bowshot')).toBe(false);
    });

    it('the tooltip of Bowshot names its value', () => {
        const bow = game.hero.hand.find((c) => c.id === 'bowshot');
        expect(new TooltipManager().createCardTooltipHTML(bow)).toMatch(/🏹[^<]*<span class="value">\+2/);
    });

    it('the fight starts in the ranged phase; Rage does not count there', () => {
        fight();
        expect(game.combat.phase).toBe('ranged');
        const rage = game.hero.hand.find((c) => c.id === 'rage');
        expect(orch().isWastedInPhase(rage, false)).toBe(true);
        expect(game.combat.getPredictedOutcome(0, 0).expectedWounds).toBe(3);
    });

    it('strong plus basic is exactly enough and wins without a wound', () => {
        fight();
        shoot(true);
        expect(step('r_strong').doneWhen(game)).toBe(true);
        expect(step('r_second').doneWhen(game)).toBe(false);
        expect(step('r_second').progress(game)).toMatchObject({ have: 4, need: 6 });
        shoot(false);
        expect(step('r_second').doneWhen(game)).toBe(true);
        expect(game.combat.getPredictedOutcome(6, 0).expectedWounds).toBe(0);
        orch().executeAttackAction();
        expect(step('r_shoot').doneWhen(game)).toBe(true);
        expect(game.enemies).toHaveLength(0);
        expect(game.hero.wounds).toHaveLength(0);
        expect(game.hero.fame).toBe(5);
    });

    it('with a Bowshot left the button waits instead of giving the chance away', () => {
        fight();
        shoot(true);
        orch().executeAttackAction();
        expect(game.combat.phase).toBe('ranged');
    });

    it('both played basic: undo is offered, and it works', () => {
        fight();
        shoot(false);
        shoot(false);
        expect(orch().combatRangedTotal).toBe(4);
        expect(step('r_second').offTrack(game)).toBe(true);
        game.actionManager.undoLastAction();
        expect(orch().combatRangedTotal).toBe(2);
        expect(step('r_second').offTrack(game)).toBe(false);
    });

    it('past the ranged phase the step says it is stuck', () => {
        fight();
        expect(step('r_strong').stuck(game)).toBe(false);
        orch().endRangedPhase();
        expect(step('r_strong').stuck(game)).toBe(true);
    });

    it('ranged attack also counts in the attack phase', () => {
        fight();
        game.combat.phase = 'attack';
        shoot(false);
        expect(orch().combatAttackTotal).toBe(2);
    });

    it('every step has its texts in both languages', () => {
        const at = (o, key) => key.split('.').reduce((x, k) => x?.[k], o);
        for (const s of CHAPTERS[3].steps()) {
            for (const lang of [de, en]) {
                expect(at(lang, s.titleKey), s.titleKey).toBeTruthy();
                expect(at(lang, s.textKey), s.textKey).toBeTruthy();
            }
        }
    });
});
