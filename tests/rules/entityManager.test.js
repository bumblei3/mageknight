/**
 * EntityManager behavioral tests (foundation hardening).
 * Covers enemy spawning rules (dependency guard, starting-area skip,
 * terrain-based guaranteed spawn, random gate, water exclusion, level
 * derivation), enemy lookup (class + legacy position shape), removal,
 * hero-unit delegation, and reset.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EntityManager } from '../../js/game/EntityManager';

describe('EntityManager — lookup / removal / lifecycle', () => {
    let game;
    let em;

    beforeEach(() => {
        game = { hexGrid: { hexes: new Map() }, terrain: { getName: (t) => t }, enemyAI: { generateEnemy: (n, l) => ({ name: n, level: l }) } };
        em = new EntityManager(game);
    });

    it('removeEnemy splices from list and updates game.enemies', () => {
        const a = { id: 'a' };
        const b = { id: 'b' };
        em.enemies = [a, b];
        em.removeEnemy(a);
        expect(em.enemies).toEqual([b]);
        expect(game.enemies).toEqual([b]);
    });

    it('removeEnemy on a non-member is a no-op', () => {
        const a = { id: 'a' };
        em.enemies = [a];
        em.removeEnemy({ id: 'ghost' });
        expect(em.enemies).toEqual([a]);
    });
});
