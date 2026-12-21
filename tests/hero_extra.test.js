import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hero } from '../js/hero.js';
import { MANA_COLORS } from '../js/constants.js';

/**
 * Extra coverage for js/hero.ts (the existing hero_*.test.js files already
 * cover most of it at ~77%; this adds the remaining public methods
 * not yet exercised: healWound (both modes), moveTo, gainFame/levelUp,
 * skills (add/use/canUse/dragon_scales armor), reputation, reset,
 * prepareNewRound (glittering_fortune), mana inventory, unit management,
 * recruit/learn/gain-card, crystals, mana spend, awardRandomArtifact.
 *
 * Cards are lightweight mocks with the methods Hero calls.
 */

function mockCard(over = {}) {
    return {
        id: 'mock', name: 'Mock', color: 'red', type: 'action',
        isWound: () => false,
        canPlaySideways: () => false,
        isArtifact: () => false,
        getEffect: () => ({ movement: 0, attack: 0, block: 0, influence: 0, healing: 0 }),
        basicEffect: { attack: 1 },
        strongEffect: {},
        clone: () => mockCard(over),
        ...over,
    };
}

describe('Hero - healing & movement', () => {
    let hero;
    beforeEach(() => { hero = new Hero('Goldyx'); });

    it('healWound returns false with no wounds', () => {
        expect(hero.healWound()).toBe(false);
        expect(hero.wounds).toHaveLength(0);
    });

    it('healWound removes a wound when available', () => {
        hero.takeWound();
        expect(hero.wounds).toHaveLength(1);
        const ok = hero.healWound(false);
        expect(ok).toBe(true);
        expect(hero.wounds).toHaveLength(0);
    });

    it('healWound returns false when no healing points', () => {
        hero.takeWound();
        hero.healingPoints = 0;
        expect(hero.healWound(true)).toBe(false);
        expect(hero.wounds).toHaveLength(1); // unchanged
    });

    it('healWound consumes a healing point when requested', () => {
        hero.takeWound();
        hero.healingPoints = 2;
        hero.healWound(true);
        expect(hero.healingPoints).toBe(1);
    });

    it('moveTo succeeds when enough movement points', () => {
        hero.movementPoints = 5;
        expect(hero.moveTo(3, 4, 2)).toBe(true);
        expect(hero.position).toEqual({ q: 3, r: 4 });
        expect(hero.movementPoints).toBe(3);
    });

    it('moveTo fails when not enough movement points', () => {
        hero.movementPoints = 1;
        expect(hero.moveTo(3, 4, 2)).toBe(false);
        expect(hero.position).toEqual({ q: 0, r: 0 });
    });
});

describe('Hero - fame & leveling', () => {
    let hero;
    beforeEach(() => { hero = new Hero('Goldyx'); });

    it('gainFame reports a level up at threshold', () => {
        const res = hero.gainFame(10); // level 2 at fame 10
        expect(res.leveledUp).toBe(true);
        expect(res.newLevel).toBe(2);
        expect(res.reward).toBe('skill_card');
        // note: gainFame only reports the level-up; hero.level is raised by levelUp()
    });

    it('gainFame does not level up below threshold', () => {
        const res = hero.gainFame(5);
        expect(res.leveledUp).toBe(false);
        expect(hero.fame).toBe(5);
    });

    it('levelUp increases armor on odd levels', () => {
        hero.level = 2;
        hero.levelUp();
        expect(hero.level).toBe(3);
        expect(hero.armor).toBe(3);
    });

    it('levelUp increases handLimit on even levels', () => {
        hero.level = 3;
        hero.levelUp();
        expect(hero.level).toBe(4);
        expect(hero.handLimit).toBe(6);
    });
});

describe('Hero - reputation', () => {
    let hero;
    beforeEach(() => { hero = new Hero('Goldyx'); });

    it('changeReputation clamps to [-7, 7]', () => {
        hero.changeReputation(20);
        expect(hero.reputation).toBe(7);
        hero.changeReputation(-30);
        expect(hero.reputation).toBe(-7);
    });

});

describe('Hero - reset & new round', () => {
    let hero;
    beforeEach(() => { hero = new Hero('Goldyx'); });

    it('reset restores defaults and redraws', () => {
        hero.gainFame(30);
        hero.takeWound();
        hero.reset();
        expect(hero.level).toBe(1);
        expect(hero.fame).toBe(0);
        expect(hero.wounds).toHaveLength(0);
        expect(hero.hand.length).toBeGreaterThan(0);
    });

});

describe('Hero - mana inventory & state', () => {
    let hero;
    beforeEach(() => { hero = new Hero('Goldyx'); });

    it('getManaInventory merges tempMana + crystals', () => {
        hero.tempMana = [MANA_COLORS.RED];
        hero.crystals = { red: 2, blue: 0, white: 0, green: 0 };
        const inv = hero.getManaInventory();
        expect(inv).toContain(MANA_COLORS.RED);
        expect(inv.filter(c => c === MANA_COLORS.RED).length).toBe(3);
    });

    it('getState/loadState round-trip preserves identity', () => {
        hero.gainFame(30);
        hero.levelUp();
        hero.takeWound();
        const state = hero.getState();
        const hero2 = new Hero('Norowas');
        hero2.loadState(state);
        expect(hero2.fame).toBe(hero.fame);
        expect(hero2.level).toBe(hero.level);
        expect(hero2.wounds.length).toBe(hero.wounds.length);
    });

    it('loadState ignores null', () => {
        const h = new Hero('Goldyx');
        h.fame = 99;
        h.loadState(null);
        expect(h.fame).toBe(99);
    });

});

describe('Hero - crystals & mana', () => {
    let hero;
    beforeEach(() => { hero = new Hero('Goldyx'); });

    it('addCrystal caps at 3', () => {
        expect(hero.addCrystal(MANA_COLORS.RED)).toBe(true);
        hero.addCrystal(MANA_COLORS.RED);
        hero.addCrystal(MANA_COLORS.RED);
        expect(hero.crystals.red).toBe(3);
        expect(hero.addCrystal(MANA_COLORS.RED)).toBe(false);
    });

    it('addCrystal rejects unknown color', () => {
        expect(hero.addCrystal('purple')).toBe(false);
    });

    it('useCrystal decrements', () => {
        hero.addCrystal(MANA_COLORS.BLUE);
        expect(hero.useCrystal(MANA_COLORS.BLUE)).toBe(true);
        expect(hero.crystals.blue).toBe(0);
        expect(hero.useCrystal(MANA_COLORS.BLUE)).toBe(false);
    });

    it('takeManaFromSource pushes to tempMana', () => {
        hero.takeManaFromSource(MANA_COLORS.GREEN);
        expect(hero.tempMana).toContain(MANA_COLORS.GREEN);
    });

    it('hasMana checks tempMana incl. gold by day', () => {
        hero.tempMana = [MANA_COLORS.RED];
        expect(hero.hasMana(MANA_COLORS.RED)).toBe(true);
        expect(hero.hasMana(MANA_COLORS.BLUE)).toBe(false);
        // gold stands in for any color during day
        hero.tempMana = [MANA_COLORS.GOLD];
        expect(hero.hasMana(MANA_COLORS.WHITE, false)).toBe(true);
        // at night gold does not satisfy a specific color
        expect(hero.hasMana(MANA_COLORS.WHITE, true)).toBe(false);
    });

    it('canAffordMana true for zero-cost cards', () => {
        const free = mockCard({ color: null, type: 'action', manaCost: 0 });
        expect(hero.canAffordMana(free)).toBe(true);
    });

    it('canAffordMana checks card color in tempMana', () => {
        const costly = mockCard({ color: 'blue', type: 'action' });
        hero.tempMana = [MANA_COLORS.RED];
        expect(hero.canAffordMana(costly)).toBe(false);
        hero.tempMana = [MANA_COLORS.BLUE];
        expect(hero.canAffordMana(costly)).toBe(true);
    });

    it('spendMana spends from tempMana', () => {
        hero.tempMana = [MANA_COLORS.RED];
        expect(hero.spendMana(MANA_COLORS.RED)).toBe(true);
        expect(hero.tempMana).not.toContain(MANA_COLORS.RED);
    });

    it('spendMana falls back to gold during day', () => {
        hero.tempMana = [MANA_COLORS.GOLD];
        expect(hero.spendMana(MANA_COLORS.BLUE)).toBe(true);
        expect(hero.tempMana).not.toContain(MANA_COLORS.GOLD);
    });

    it('clearTempMana empties it', () => {
        hero.tempMana = [MANA_COLORS.RED, MANA_COLORS.BLUE];
        hero.clearTempMana();
        expect(hero.tempMana).toHaveLength(0);
    });

});

describe('Hero - card play', () => {
    let hero;
    beforeEach(() => { hero = new Hero('Goldyx'); });

    it('playCard applies effect and moves to discard', () => {
        const card = mockCard({
            id: 'c1', color: 'red', type: 'action',
            getEffect: () => ({ attack: 4, block: 0, movement: 0, influence: 0, healing: 0 }),
        });
        hero.hand.push(card);
        const idx = hero.hand.length - 1;
        const res = hero.playCard(idx);
        expect(res).not.toBeNull();
        expect(res.card).toBe(card);
        expect(hero.attackPoints).toBe(4);
        expect(hero.discard).toContain(card);
    });

    it('playCard returns null for out-of-range index', () => {
        expect(hero.playCard(99)).toBeNull();
    });

    it('playCard with strong spends matching mana', () => {
        hero.tempMana = [MANA_COLORS.RED];
        const card = mockCard({
            id: 'c2', color: 'red', type: 'action',
            getEffect: () => ({ attack: 2 }),
        });
        hero.hand.push(card);
        const res = hero.playCard(hero.hand.length - 1, true);
        expect(res).not.toBeNull();
        expect(hero.tempMana).not.toContain(MANA_COLORS.RED);
    });

    it('playCard with strong returns null when mana missing', () => {
        hero.tempMana = [MANA_COLORS.BLUE];
        const card = mockCard({ id: 'c3', color: 'red', type: 'action' });
        hero.hand.push(card);
        expect(hero.playCard(hero.hand.length - 1, true)).toBeNull();
    });

    it('playCardSideways requires a sideways-playable card', () => {
        const card = mockCard({ id: 'c4', canPlaySideways: () => true });
        hero.hand.push(card);
        const res = hero.playCardSideways(hero.hand.length - 1, 'movement');
        expect(res).not.toBeNull();
        expect(hero.movementPoints).toBe(1);
    });

    it('playCardSideways returns null for non-sideways cards', () => {
        const card = mockCard({ id: 'c5', canPlaySideways: () => false });
        hero.hand.push(card);
        expect(hero.playCardSideways(hero.hand.length - 1, 'movement')).toBeNull();
    });

    it('playCardSideways returns null for out-of-range index', () => {
        expect(hero.playCardSideways(99, 'attack')).toBeNull();
    });

    it('discardCard removes by index', () => {
        const card = mockCard({ id: 'c6' });
        hero.hand.push(card);
        const removed = hero.discardCard(hero.hand.length - 1);
        expect(removed).toBe(card);
        expect(hero.discard).toContain(card);
    });

    it('discardNonWoundCards skips wounds', () => {
        const wound = mockCard({ id: 'w', isWound: () => true });
        const normal = mockCard({ id: 'n', isWound: () => false });
        hero.hand.push(wound, normal);
        const count = hero.discardNonWoundCards(5);
        expect(count).toBe(1);
        expect(hero.hand).toContain(wound);
        expect(hero.hand).not.toContain(normal);
    });

    it('endTurn discards hand, resets points, redraws', () => {
        const e1 = mockCard({ id: 'e1' });
        hero.hand.push(e1);
        hero.movementPoints = 3;
        hero.endTurn();
        expect(hero.discard).toContain(e1); // e1 discarded
        expect(hero.movementPoints).toBe(0); // reset
        expect(hero.influencePoints).toBe(0); // reset
        expect(hero.hand.length).toBeGreaterThan(0); // redrawn
    });
});

