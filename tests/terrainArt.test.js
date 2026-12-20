import { describe, it, expect } from 'vitest';
import { seededRandom, hasTerrainArt, drawTerrainArt, drawHeroToken, drawEnemyToken } from '../js/hexgrid/terrainArt.js';
import { createMockContext } from './test-mocks.js';

describe('terrainArt', () => {
    it('gives each hex its own fixed layout', () => {
        const a = seededRandom(1, -1);
        const b = seededRandom(1, -1);
        const c = seededRandom(2, -1);
        const seqA = [a(), a(), a()];
        expect([b(), b(), b()]).toEqual(seqA);
        expect([c(), c(), c()]).not.toEqual(seqA);
        for (const v of seqA) {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThan(1);
        }
    });

    it('draws plains, forest and hills, not other terrain', () => {
        expect(hasTerrainArt('plains') && hasTerrainArt('forest') && hasTerrainArt('hills')).toBe(true);
        expect(hasTerrainArt('water')).toBe(false);
        expect(hasTerrainArt(undefined)).toBe(false);
        for (const t of ['plains', 'forest', 'hills']) {
            const ctx = createMockContext();
            let fills = 0;
            ctx.fill = () => { fills++; };
            expect(drawTerrainArt(ctx, t, 100, 100, 60, 0, 0)).toBe(true);
            expect(fills).toBeGreaterThan(3);
        }
        expect(drawTerrainArt(createMockContext(), 'water', 0, 0, 40, 0, 0)).toBe(false);
    });

    it('works on a canvas without ellipse (falls back to arc)', () => {
        const ctx = createMockContext();
        delete ctx.ellipse;
        expect(() => drawTerrainArt(ctx, 'hills', 0, 0, 50, 1, -1)).not.toThrow();
        expect(() => drawHeroToken(ctx, 0, 0, 20)).not.toThrow();
    });

    it('draws the orc token with its armor and attack values', () => {
        const ctx = createMockContext();
        const texts = [];
        ctx.fillText = (text) => texts.push(String(text));
        drawEnemyToken(ctx, 50, 50, 24, { type: 'orc', armor: 3, attack: 2, icon: '👹' });
        expect(texts).toEqual(['3', '2']);
        const other = [];
        ctx.fillText = (text) => other.push(String(text));
        drawEnemyToken(ctx, 50, 50, 24, { type: 'wolf', armor: 2, attack: 4, icon: '🐺' });
        expect(other).toEqual(['🐺', '2', '4']);
    });
});
