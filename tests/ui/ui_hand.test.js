import { describe, it, expect, beforeEach } from 'vitest';
import { UI } from '../../js/ui.js';
import { Card } from '../../js/card.js';
import { eventBus } from '../../js/eventBus.js';
import { GAME_EVENTS } from '../../js/constants.js';
import { createSpy } from '../test-mocks.js';

describe('UI Hand Rendering', () => {
    let ui;
    let mockHandContainer;

    beforeEach(() => {
        // Mock the specific container we care about
        // In JSDOM this returns a real HTMLDivElement
        mockHandContainer = document.createElement('div');

        ui = new UI();
        // Manually inject our mock container into the ui instance
        ui.elements.handCards = mockHandContainer;

        // Mock TooltipManager to avoid errors during mouse events
        ui.tooltipManager = {
            showCardTooltip: () => { },
            hideTooltip: () => { }
        };
    });

    it('should overflow hand cards correctly', () => {
        const mockHand = [
            new Card({ id: 1, name: 'Card 1', type: 'action', color: 'red' }),
            new Card({ id: 2, name: 'Card 2', type: 'movement', color: 'green' })
        ];

        // correct method signature: renderHandCards(hand, onCardClick, onCardRightClick)
        ui.renderHandCards(mockHand, () => { }, () => { });

        expect(ui.elements.handCards.children.length).toBe(2);
    });

    it('should render correct card types', () => {
        const mockHand = [
            new Card({ id: 1, name: 'Attack', type: 'action', color: 'red' })
        ];

        ui.renderHandCards(mockHand, () => { }, () => { });

        const cardEl = ui.elements.handCards.children[0];
        expect(cardEl).toBeDefined();
    });

    it('should trigger callback when card is clicked', () => {
        const mockHand = [new Card({ id: 1, name: 'Test', type: 'action', color: 'red' })];
        const clickSpy = createSpy();

        ui.renderHandCards(mockHand, clickSpy, () => { });

        const cardEl = ui.elements.handCards.children[0];

        // Simulate click (the new Card component uses standard click event)
        cardEl.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));

        expect(clickSpy.callCount).toBeGreaterThan(0);
        // Verify arguments passed to callback: index, card
        expect(clickSpy.calls[0][0]).toBe(0); // Index
        expect(clickSpy.calls[0][1]).toBe(mockHand[0]); // Card
    });

    it('should NOT trigger callback if dragged (moved too much)', () => {
        const mockHand = [new Card({ id: 1, name: 'Test', type: 'action', color: 'red' })];
        const clickSpy = createSpy();

        ui.renderHandCards(mockHand, clickSpy, () => { });

        const cardEl = ui.elements.handCards.children[0];

        // Simulate move beyond threshold (5px)
        cardEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
        cardEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 20, clientY: 20 })); // 14px distance
        cardEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 20, clientY: 20, button: 0 }));

        expect(clickSpy.callCount).toBe(0);
    });

    it('clears the played-cards pile when the turn ends', () => {
        // The pile accumulates one full card element per play; if it is
        // never cleared at turn end it grows unbounded and eventually
        // pushes the hand out of the bottom dock (see hand_layout e2e).
        const playArea = document.createElement('div');
        const playedCards = document.createElement('div');
        playedCards.innerHTML = '<div>played</div>';
        playArea.style.display = 'flex';
        ui.elements.playArea = playArea;
        ui.elements.playedCards = playedCards;

        eventBus.emit(GAME_EVENTS.TURN_ENDED, {});

        expect(playedCards.children.length).toBe(0);
        expect(playArea.style.display).toBe('none');
    });
});
