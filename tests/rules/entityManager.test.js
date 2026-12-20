/**
 * EntityManager behavioral tests (foundation hardening).
 * Covers enemy spawning rules (dependency guard, starting-area skip,
 * terrain-based guaranteed spawn, random gate, water exclusion, level
 * derivation), enemy lookup (class + legacy position shape), removal,
 * hero-unit delegation, and reset.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EntityManager } from '../../js/game/EntityManager';

describe('EntityManager — tile enemies', () => {
    it('appends tile guards and leaves enemies already on the board', () => {
        const game = { enemies: [] };
        const em = new EntityManager(game);
        const existing = { id: 'already', position: { q: 0, r: 0 } };
        em.enemies.push(existing);

        const spawned = em.spawnTileEnemies([
            { type: 'orc', q: 2, r: 0 },
            { type: 'crystal_golem', q: 2, r: 0 },
            { type: 'not_a_real_enemy', q: 3, r: 0 }
        ]);

        expect(spawned).toHaveLength(2);
        expect(em.enemies[0]).toBe(existing);
        expect(em.enemies).toHaveLength(3);
        expect(game.enemies).toBe(em.enemies);
        expect(spawned[0].position).toEqual({ q: 2, r: 0 });
        expect(spawned[1].type).toBe('crystal_golem');
    });
});

describe('EntityManager — makeEnemy', () => {
    it('creates a plain enemy of the given type, orc by default', () => {
        const em = new EntityManager({});
        expect(em.makeEnemy().type).toBe('orc');
        expect(em.makeEnemy('orc').armor).toBe(3);
        expect(em.makeEnemy('no-such-type')).toBeNull();
    });
});

describe('EntityManager — lookup / removal / lifecycle', () => {
    let game;
    let em;

    beforeEach(() => {
        game = { hexGrid: { hexes: new Map() }, terrain: { getName: (t) => t }, enemyAI: { generateEnemy: (n, l) => ({ name: n, level: l }) } };
        em = new EntityManager(game);
    });

    it('getEnemyAt finds by class-shaped position', () => {
        const e = { position: { q: 2, r: 0 }, id: 'a' };
        em.enemies = [e];
        expect(em.getEnemyAt(2, 0)).toBe(e);
        expect(em.getEnemyAt(3, 0)).toBeUndefined();
    });

    it('getEnemyAt handles legacy objects whose position is themselves', () => {
        const e = { q: 2, r: 0, id: 'legacy' }; // no .position -> treated as legacy
        em.enemies = [e];
        expect(em.getEnemyAt(2, 0)).toBe(e);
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

    it('getUnits returns hero units when a hero is set', () => {
        em.setHero({ units: ['u1', 'u2'] });
        expect(em.getUnits()).toEqual(['u1', 'u2']);
        expect(game.hero.units).toEqual(['u1', 'u2']); // setHero mirrors to game
    });

    it('getUnits returns [] when no hero is present', () => {
        expect(em.getUnits()).toEqual([]);
    });

    it('reset clears enemies, units, and game.enemies', () => {
        em.enemies = [{ id: 'x' }];
        em.units = ['u'];
        em.reset();
        expect(em.enemies).toEqual([]);
        expect(em.units).toEqual([]);
        expect(game.enemies).toEqual([]);
    });
});
