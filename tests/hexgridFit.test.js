import { describe, it, expect } from 'vitest';
import { HexGrid } from '../js/hexgrid.js';
import { createMockContext } from './test-mocks.js';

const canvas = (width, height) => ({ getContext: () => createMockContext(), width, height });
const map = (grid) => {
    for (const [q, r] of [[0, 0], [1, -1], [2, -2], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]]) {
        grid.setHex(q, r, { terrain: 'plains' });
    }
};
const none = { left: 0, right: 0, top: 0, bottom: 0 };

describe('HexGrid.fitToMap', () => {
    it('grows the hexes until the map fills the free area, renderer too', () => {
        const grid = new HexGrid(canvas(1440, 900));
        map(grid);
        const size = grid.fitToMap({ left: 400, right: 280, top: 80, bottom: 240 });
        expect(size).toBeGreaterThan(40);
        expect(grid.renderer.hexSize).toBe(size);
        // Every hex stays inside the free area.
        for (const key of grid.hexes.keys()) {
            const [q, r] = key.split(',').map(Number);
            const p = grid.axialToPixel(q, r);
            expect(p.x - size).toBeGreaterThanOrEqual(400 - 1);
            expect(p.x + size).toBeLessThanOrEqual(1440 - 280 + 1);
            expect(p.y - size * Math.sqrt(3) / 2).toBeGreaterThanOrEqual(80 - 1);
            expect(p.y + size * Math.sqrt(3) / 2).toBeLessThanOrEqual(900 - 240 + 1);
        }
    });

    it('puts the middle of an off-centre map in the middle of the free area', () => {
        const grid = new HexGrid(canvas(1440, 900));
        map(grid);
        grid.setHex(3, -3, { terrain: 'forest' });
        grid.setHex(3, -2, { terrain: 'plains' });
        const reserve = { left: 400, right: 280, top: 80, bottom: 240 };
        const size = grid.fitToMap(reserve);
        const xs = [];
        const ys = [];
        for (const key of grid.hexes.keys()) {
            const [q, r] = key.split(',').map(Number);
            const p = grid.axialToPixel(q, r);
            xs.push(p.x - size, p.x + size);
            ys.push(p.y - (size * Math.sqrt(3)) / 2, p.y + (size * Math.sqrt(3)) / 2);
        }
        const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
        const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
        expect(Math.abs(midX - (400 + (1440 - 680) / 2))).toBeLessThan(2);
        expect(Math.abs(midY - (80 + (900 - 320) / 2))).toBeLessThan(2);
        // And a click goes back to the same hex.
        const p = grid.axialToPixel(3, -3);
        expect(grid.pixelToAxial(p.x, p.y)).toMatchObject({});
        const back = grid.roundAxial(...Object.values(grid.pixelToAxial(p.x, p.y)));
        expect([back.q, back.r]).toEqual([3, -3]);
    });

    it('keeps within the min and max sizes', () => {
        const small = new HexGrid(canvas(200, 200));
        map(small);
        expect(small.fitToMap(none)).toBe(40);
        const big = new HexGrid(canvas(4000, 3000));
        map(big);
        expect(big.fitToMap(none)).toBe(90);
    });

    it('leaves the size alone without a map or a canvas size', () => {
        const grid = new HexGrid(canvas(0, 0));
        expect(grid.fitToMap(none)).toBe(40);
    });
});
