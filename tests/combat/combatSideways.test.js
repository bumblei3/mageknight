/**
 * Sideways play in combat + wrong-phase upright rejection.
 *
 * Mage Knight's core combat fallback is playing a card sideways for +1
 * (block in Block phase, attack/ranged in Attack/Ranged phase). The engine
 * previously blocked sideways entirely in combat (ActionManager /
 * InteractionController early-returns), and playing an attack card upright
 * during the Block phase silently consumed it with no effect.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Combat } from '../../js/combat.js';
import { CombatOrchestrator } from '../../js/game/CombatOrchestrator.js';
import { Card } from '../../js/card/CardFactory.js';
import { COMBAT_PHASES } from '../../js/constants.js';
import { HeroBuilder, createMockEnemy } from '../test-helpers.js';
import { setLanguage } from '../../js/i18n/index.js';

const makeCard = (effect, overrides = {}) =>
    new Card({
        id: overrides.id || 'test_card',
        name: overrides.name || 'Test Card',
        type: overrides.type || 'action',
        color: overrides.color || 'red',
        basicEffect: effect,
        ...overrides.extra
    });

function makeFight({ hand = [], deck = [], phase = COMBAT_PHASES.BLOCK } = {}) {
    const hero = new HeroBuilder().withHand(hand).withDeck(deck).build();
    hero.discard = [];
    const combat = new Combat(hero, [createMockEnemy({ armor: 3, attack: 2 })]);
    combat.phase = phase;
    const logs = [];
    const game = {
        combat,
        hero,
        enemies: combat.enemies,
        timeManager: { isNight: () => false },
        actionManager: { saveCheckpoint: vi.fn(), clearHistory: vi.fn() },
        ui: {
            elements: { playedCards: null },
            addPlayedCard: vi.fn(),
            showPlayArea: vi.fn(),
            updateCombatTotals: vi.fn()
        },
        addLog: (message, type) => logs.push({ message, type }),
        showToast: vi.fn(),
        renderHand: vi.fn(),
        updateStats: vi.fn()
    };
    const orchestrator = new CombatOrchestrator(game);
    orchestrator.onCombatEnd = vi.fn();
    return { game, combat, hero, orchestrator, logs };
}

describe('sideways play in combat', () => {
    beforeEach(() => setLanguage('de'));

    it('BLOCK phase: sideways block adds +1 block and consumes the card', () => {
        const { hero, orchestrator } = makeFight({
            hand: [makeCard({ type: 'attack', value: 2 }, { name: 'Rage' })],
            phase: COMBAT_PHASES.BLOCK
        });

        const result = orchestrator.playCardSidewaysInCombat(0, 'block');

        expect(result).toBeTruthy();
        expect(orchestrator.combatBlockTotal).toBe(1);
        expect(orchestrator.activeBlocks).toEqual([{ value: 1, element: 'physical' }]);
        expect(hero.hand.length).toBe(0);
        expect(hero.discard.length).toBe(1);
    });

    it('ATTACK phase: sideways attack adds +1 attack', () => {
        const { hero, orchestrator } = makeFight({
            hand: [makeCard({ type: 'block', value: 2 }, { name: 'Shieldwall' })],
            phase: COMBAT_PHASES.ATTACK
        });

        const result = orchestrator.playCardSidewaysInCombat(0, 'attack');

        expect(result).toBeTruthy();
        expect(orchestrator.combatAttackTotal).toBe(1);
        expect(orchestrator.combatAttackElements).toEqual({ physical: 1 });
        expect(hero.hand.length).toBe(0);
    });

    it('RANGED phase: sideways attack counts as +1 ranged', () => {
        const { orchestrator } = makeFight({
            hand: [makeCard({ type: 'block', value: 2 }, { name: 'Shieldwall' })],
            phase: COMBAT_PHASES.RANGED
        });

        const result = orchestrator.playCardSidewaysInCombat(0, 'attack');

        expect(result).toBeTruthy();
        expect(orchestrator.combatRangedTotal).toBe(1);
        expect(orchestrator.combatRangedElements).toEqual({ physical: 1 });
    });

    it('rejects sideways types that do not apply to the phase, without consuming', () => {
        const { hero, orchestrator } = makeFight({
            hand: [makeCard({ type: 'attack', value: 2 }, { name: 'Rage' })],
            phase: COMBAT_PHASES.BLOCK
        });

        expect(orchestrator.playCardSidewaysInCombat(0, 'attack')).toBeNull();
        expect(orchestrator.playCardSidewaysInCombat(0, 'movement')).toBeNull();
        expect(orchestrator.playCardSidewaysInCombat(0, 'influence')).toBeNull();
        expect(hero.hand.length).toBe(1);
        expect(hero.discard.length).toBe(0);
        expect(orchestrator.combatBlockTotal).toBe(0);
    });

    it('rejects sideways block during ATTACK phase', () => {
        const { hero, orchestrator } = makeFight({
            hand: [makeCard({ type: 'block', value: 2 }, { name: 'Shieldwall' })],
            phase: COMBAT_PHASES.ATTACK
        });

        expect(orchestrator.playCardSidewaysInCombat(0, 'block')).toBeNull();
        expect(hero.hand.length).toBe(1);
    });
});

describe('wrong-phase upright plays in combat', () => {
    beforeEach(() => setLanguage('de'));

    it('attack-only card in BLOCK phase is rejected and stays in hand', () => {
        const { hero, orchestrator, logs } = makeFight({
            hand: [makeCard({ type: 'attack', value: 2 }, { name: 'Rage' })],
            phase: COMBAT_PHASES.BLOCK
        });

        orchestrator.playCardInCombat(0, hero.hand[0]);

        expect(hero.hand.length).toBe(1);
        expect(hero.discard.length).toBe(0);
        expect(orchestrator.combatAttackTotal).toBe(0);
        expect(logs.some(l => l.type === 'warning')).toBe(true);
    });

    it('block-only card in ATTACK phase is rejected and stays in hand', () => {
        const { hero, orchestrator } = makeFight({
            hand: [makeCard({ type: 'block', value: 3 }, { name: 'Shieldwall' })],
            phase: COMBAT_PHASES.ATTACK
        });

        orchestrator.playCardInCombat(0, hero.hand[0]);

        expect(hero.hand.length).toBe(1);
        expect(orchestrator.combatBlockTotal).toBe(0);
    });

    it('movement card in combat is rejected upright (sideways is the combat use)', () => {
        const { hero, orchestrator } = makeFight({
            hand: [makeCard({ type: 'move', value: 2 }, { name: 'Andy' })],
            phase: COMBAT_PHASES.BLOCK
        });

        orchestrator.playCardInCombat(0, hero.hand[0]);

        expect(hero.hand.length).toBe(1);
    });

    it('utility card (draw) still resolves in combat', () => {
        const drawCard = makeCard({ type: 'draw', value: 1 }, { name: 'Concentration' });
        const deckCard = makeCard({ type: 'attack', value: 2 }, { id: 'deck_atk', name: 'Deck Rage' });
        const { hero, orchestrator } = makeFight({
            hand: [drawCard],
            deck: [deckCard],
            phase: COMBAT_PHASES.BLOCK
        });

        orchestrator.playCardInCombat(0, hero.hand[0]);

        // Played Concentration consumed, replacement drawn from deck.
        expect(hero.hand.length).toBe(1);
        expect(hero.hand[0].name).toBe('Deck Rage');
        expect(hero.discard.length).toBe(1);
    });

    it('block card still counts in BLOCK phase', () => {
        const { hero, orchestrator } = makeFight({
            hand: [makeCard({ type: 'block', value: 3 }, { name: 'Shieldwall' })],
            phase: COMBAT_PHASES.BLOCK
        });

        orchestrator.playCardInCombat(0, hero.hand[0]);

        expect(orchestrator.combatBlockTotal).toBe(3);
        expect(hero.hand.length).toBe(0);
    });
});
