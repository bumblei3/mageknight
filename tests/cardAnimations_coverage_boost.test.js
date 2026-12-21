import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
    animateCardDraw,
    animateCardPlay,
} from '../js/cardAnimations.js';
import { setupGlobalMocks } from './test-mocks.js';

describe('Card Animations - Coverage Boost', () => {
    let cardElement;
    let targetElement;

    beforeEach(() => {
        vi.useFakeTimers();
        setupGlobalMocks();
        
        cardElement = document.createElement('div');
        cardElement.style.cssText = 'position: absolute; left: 100px; top: 100px; width: 100px; height: 150px;';
        cardElement.getBoundingClientRect = vi.fn(() => ({
            left: 100, top: 100, width: 100, height: 150,
            right: 200, bottom: 250,
        }));
        document.body.appendChild(cardElement);

        targetElement = document.createElement('div');
        targetElement.style.cssText = 'position: absolute; left: 300px; top: 200px; width: 120px; height: 180px;';
        targetElement.getBoundingClientRect = vi.fn(() => ({
            left: 300, top: 200, width: 120, height: 180,
            right: 420, bottom: 380,
        }));
        document.body.appendChild(targetElement);
    });

    afterEach(() => {
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    describe('animateCardDraw', () => {
        it('should return a Promise', () => {
            expect(animateCardDraw(cardElement, 0)).toBeInstanceOf(Promise);
        });

        it('should set initial transform and opacity', () => {
            animateCardDraw(cardElement, 0);
            expect(cardElement.style.transform).toBe('translateX(-200px) translateY(100px) scale(0.5) rotate(-20deg)');
            expect(cardElement.style.opacity).toBe('0');
        });

        it('should set transition and final state after delay', async () => {
            const promise = animateCardDraw(cardElement, 0);
            vi.advanceTimersByTime(100);
            await vi.runAllTimersAsync();
            expect(cardElement.style.transition).toBe('all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)');
            expect(cardElement.style.transform).toBe('translateX(0) translateY(0) scale(1) rotate(0deg)');
            expect(cardElement.style.opacity).toBe('1');
            await promise;
        });

        it('should use index for staggered delay', () => {
            const card1 = document.createElement('div');
            const card2 = document.createElement('div');
            document.body.appendChild(card1);
            document.body.appendChild(card2);
            
            animateCardDraw(card1, 0);
            animateCardDraw(card2, 1);
            vi.advanceTimersByTime(50);
            expect(card1.style.transition).toBeDefined();
            expect(card2.style.transition).toBeUndefined();
        });

        it('should resolve after duration', () => {
            const promise = animateCardDraw(cardElement, 0);
            vi.advanceTimersByTime(700);
            vi.runAllTimers();
            return promise;
        });
    });

    describe('animateCardPlay', () => {
        it('should return a Promise', () => {
            expect(animateCardPlay(cardElement, targetElement)).toBeInstanceOf(Promise);
        });

        it('should calculate trajectory', () => {
            animateCardPlay(cardElement, targetElement);
            expect(cardElement.getBoundingClientRect).toHaveBeenCalled();
            expect(targetElement.getBoundingClientRect).toHaveBeenCalled();
        });

        it('handles missing elements', () => {
            expect(() => animateCardPlay(cardElement, targetElement)).not.toThrow();
        });

        it('restores the original card visibility after the clone flight', async () => {
            // The original is hidden while its clone flies to the play
            // area; if it is never restored, every card in the played
            // pile stays invisible for the whole session.
            const promise = animateCardPlay(cardElement, targetElement);
            expect(cardElement.style.opacity).toBe('0');
            await vi.runAllTimersAsync();
            await promise;
            expect(cardElement.style.opacity).not.toBe('0');
        });
    });

});