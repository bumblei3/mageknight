import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Animator, animateCounter, shake } from '../js/animator.js';

describe('Animator', () => {
    let animator;

    beforeEach(() => {
        animator = new Animator();
    });

    it('should initialize with empty animation map', () => {
        expect(animator.activeAnimations.size).toBe(0);
        expect(animator.animationId).toBe(0);
    });

    it('should return animation ID', () => {
        const id1 = animator.animate({
            from: 0,
            to: 100,
            duration: 100
        });

        const id2 = animator.animate({
            from: 0,
            to: 100,
            duration: 100
        });

        expect(id1).toBe(0);
        expect(id2).toBe(1);
    });

    it('should track active animations', () => {
        animator.animate({
            from: 0,
            to: 100,
            duration: 100
        });

        animator.animate({
            from: 0,
            to: 100,
            duration: 100
        });

        expect(animator.activeAnimations.size).toBe(2);
    });

    it('should support various easing functions', () => {
        const easings = [
            'linear', 'easeInQuad', 'easeOutQuad', 'easeInOutQuad',
            'easeInCubic', 'easeOutCubic', 'easeInOutCubic',
            'easeInQuart', 'easeOutQuart', 'easeInOutQuart',
            'easeInElastic', 'easeOutElastic', 'easeInOutElastic',
            'easeOutBounce', 'easeInBounce', 'easeInOutBounce',
            'easeInBack', 'easeOutBack', 'easeInOutBack'
        ];

        easings.forEach(easing => {
            expect(animator.easingFunctions[easing]).toBeDefined();
        });
    });

    it('should run animations in sequence', async () => {
        const order = [];

        await animator.sequence([
            (done) => {
                order.push(1);
                setTimeout(done, 10);
            },
            (done) => {
                order.push(2);
                setTimeout(done, 10);
            },
            (done) => {
                order.push(3);
                setTimeout(done, 10);
            }
        ]);

        expect(order).toEqual([1, 2, 3]);
    });

    it('should run animations in parallel', async () => {
        const started = [];
        const finished = [];

        await animator.parallel([
            (done) => {
                started.push(1);
                setTimeout(() => {
                    finished.push(1);
                    done();
                }, 20);
            },
            (done) => {
                started.push(2);
                setTimeout(() => {
                    finished.push(2);
                    done();
                }, 15);
            },
            (done) => {
                started.push(3);
                setTimeout(() => {
                    finished.push(3);
                    done();
                }, 10);
            }
        ]);

        expect(started.length).toBe(3);
        expect(finished.length).toBe(3);
        expect(started).toEqual([1, 2, 3]);
    });

    it('should cancel specific animation', () => {
        const id = animator.animate({
            from: 0,
            to: 100,
            duration: 100
        });

        expect(animator.activeAnimations.has(id)).toBe(true);

        animator.cancel(id);
        expect(animator.activeAnimations.has(id)).toBe(false);
    });

    it('should cancel all animations', () => {
        animator.animate({ from: 0, to: 100, duration: 100 });
        animator.animate({ from: 0, to: 100, duration: 100 });

        expect(animator.activeAnimations.size).toBe(2);

        animator.cancelAll();
        expect(animator.activeAnimations.size).toBe(0);
    });

    it('should have animateProperties method', () => {
        expect(typeof animator.animateProperties).toBe('function');
    });

    it('should have animate method', () => {
        expect(typeof animator.animate).toBe('function');
    });

    it('should have sequence method', () => {
        expect(typeof animator.sequence).toBe('function');
    });

    it('should have parallel method', () => {
        expect(typeof animator.parallel).toBe('function');
    });

    it('should have cancel method', () => {
        expect(typeof animator.cancel).toBe('function');
    });

    it('should register animations', () => {
        const animationId = animator.animate({
            from: 0,
            to: 100,
            duration: 1000,
            onUpdate: () => { }
        });

        expect(animationId).toBeDefined();
        expect(animator.activeAnimations.has(animationId)).toBe(true);

        // Cleanup
        animator.cancel(animationId);
        expect(animator.activeAnimations.has(animationId)).toBe(false);
    });

    it('should animate properties helper', () => {
        const target = { x: 0 };
        const id = animator.animateProperties(target, { x: 100 }, 1000);
        expect(id).toBeDefined();
        animator.cancel(id);
    });
});

describe('Animator Helper Functions', () => {
    it('should have animateCounter function', () => {
        expect(typeof animateCounter).toBe('function');
    });

    it('should have shake function', () => {
        expect(typeof shake).toBe('function');
    });

    it('should shake element by modifying transform', async () => {
        const mockElement = {
            style: {
                transform: ''
            }
        };

        shake(mockElement, 10, 50);

        // Give it time to run
        await new Promise(resolve => setTimeout(resolve, 100));

        expect(typeof mockElement.style.transform).toBe('string');
    });

    describe('speedMultiplier (settings animation speed)', () => {
        function runWithCapturedFrame(multiplier, duration, atMs) {
            const a = new Animator();
            a.speedMultiplier = multiplier;
            let rafCb;
            const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
                rafCb = cb;
                return 1;
            });
            const nowSpy = vi.spyOn(performance, 'now').mockReturnValue(1000);
            try {
                const progresses = [];
                const onComplete = vi.fn();
                a.animate({
                    from: 0, to: 100, duration, easing: 'linear',
                    onUpdate: (_v, p) => progresses.push(p),
                    onComplete,
                });
                rafCb(atMs);
                return { progresses, onComplete };
            } finally {
                rafSpy.mockRestore();
                nowSpy.mockRestore();
            }
        }

        it('2x speed finishes a 1000ms animation after 500ms elapsed', () => {
            const { progresses, onComplete } = runWithCapturedFrame(2, 1000, 1500);
            expect(progresses.at(-1)).toBe(1);
            expect(onComplete).toHaveBeenCalledTimes(1);
        });

        it('speed 0 (Sofort) completes on the first frame', () => {
            const { progresses, onComplete } = runWithCapturedFrame(0, 1000, 1001);
            expect(progresses.at(-1)).toBe(1);
            expect(onComplete).toHaveBeenCalledTimes(1);
        });

        it('default speed leaves duration unchanged', () => {
            const { progresses, onComplete } = runWithCapturedFrame(1, 1000, 1500);
            expect(progresses.at(-1)).toBe(0.5);
            expect(onComplete).not.toHaveBeenCalled();
        });
    });
});
