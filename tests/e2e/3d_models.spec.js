import { test, expect } from '@playwright/test';
import { PNG } from 'pngjs';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Regression coverage for the 3D view stack, which was broken end-to-end:
 * a module-level PostProcessing singleton with a null renderer killed the
 * lazy Game3D import (3D could never be enabled), several shaders did not
 * compile (ColorGrading int/float ops, hex vertex shader written as raw
 * GLSL but used as ShaderMaterial, GPU-compute particle fragments using a
 * vUv varying three r187 no longer provides), the hex manager copied
 * Vector3 colors into THREE.Color uniforms (NaN -> black terrain), the
 * hero sprite atlas files do not exist (invisible hero), and enemies were
 * never rendered in 3D at all. This spec locks: view opens, no shader
 * compile errors, colored terrain on screen, hero + enemy miniatures
 * present at their hex positions.
 */
test.describe('3D models (real toggle, screenshot-verified)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test('3D view renders colored hexes with hero and enemy miniatures', async ({ page }) => {
        const errors = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(e.message));

        const gf = new GameFlow(page);
        await gf.ensureGameStarted();

        // The toggle lives in the header overflow menu, overlapped by the
        // debug toggle (same reason 3d_view.spec clicks via evaluate).
        await page.evaluate(() => {
            const menu = document.getElementById('header-overflow-menu');
            if (menu) menu.hidden = false;
        });
        await page.evaluate(() => document.getElementById('toggle-3d-btn')?.click());
        await expect(page.locator('#game-container-3d')).toBeVisible({ timeout: 30000 });
        await page.waitForFunction(() => window.game3D?.scene?.children.length > 5, null, { timeout: 30000 });
        await page.waitForTimeout(2500);

        // Setup: one enemy on the adjacent hex, then re-render the map
        // through the game's own render path.
        await page.evaluate(() => {
            const g = window.game;
            const enemy = g.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Model Orc';
            enemy.position = { q: 0, r: -1 };
            g.enemies.push(enemy);
            window.game3D.renderMap();
        });
        await page.waitForTimeout(1500);

        const summary = await page.evaluate(() => {
            const g3d = window.game3D;
            const grid = g3d.game.hexGrid;
            const heroTok = g3d.scene.getObjectByName('hero-token');
            const enemyTok = g3d.scene.children.find((c) => String(c.name).startsWith('enemy-token-'));
            const heroPx = grid.axialToPixelOffset(g3d.game.hero.position.q, g3d.game.hero.position.r);
            const enemyPx = grid.axialToPixelOffset(0, -1);
            const near = (obj, px, pz) => !!obj && Math.abs(obj.position.x - px * 0.02) < 0.05 && Math.abs(obj.position.z - pz * 0.02) < 0.05;
            return {
                hexMeshes: g3d.hexMeshes?.size || 0,
                hero: heroTok ? { visible: heroTok.visible, children: heroTok.children.length, atHero: near(heroTok, heroPx.x, heroPx.y) } : null,
                enemy: enemyTok ? { visible: enemyTok.visible, children: enemyTok.children.length, atHex: near(enemyTok, enemyPx.x, enemyPx.y) } : null,
            };
        });

        expect(summary.hexMeshes).toBeGreaterThan(0);
        expect(summary.hero, 'hero miniature token').toBeTruthy();
        expect(summary.hero.visible).toBe(true);
        expect(summary.hero.children).toBeGreaterThanOrEqual(5);
        expect(summary.hero.atHero).toBe(true);
        expect(summary.enemy, 'enemy miniature token').toBeTruthy();
        expect(summary.enemy.visible).toBe(true);
        expect(summary.enemy.children).toBeGreaterThanOrEqual(5);
        expect(summary.enemy.atHex).toBe(true);

        // No GLSL compile failures: every shader in the stack must compile.
        const shaderErrors = errors.filter((e) => /Fragment shader is not compiled|ERROR: 0:\d+:/.test(e));
        expect(shaderErrors, `shader compile errors: ${shaderErrors.join(' | ')}`).toEqual([]);

        // Screenshot proof: terrain-green pixels exist in the board area
        // (sky blue-grey has B>G; plains/forest tops have G>B and G>R).
        const shot = await page.screenshot();
        const png = PNG.sync.read(shot);
        let greenish = 0, total = 0;
        const colors = new Set();
        for (let y = Math.floor(png.height * 0.15); y < png.height * 0.8; y += 2) {
            for (let x = Math.floor(png.width * 0.25); x < png.width * 0.75; x += 2) {
                const i = (y * png.width + x) * 4;
                const r = png.data[i], g = png.data[i + 1], b = png.data[i + 2];
                total++;
                if (g > r + 10 && g > b) greenish++;
                if (((x + y) % 10) === 0) colors.add(`${r >> 4},${g >> 4},${b >> 4}`);
            }
        }
        expect(greenish / total, 'greenish terrain pixel fraction').toBeGreaterThan(0.015);
        expect(colors.size, 'distinct sampled colors').toBeGreaterThan(80);
    });
});
