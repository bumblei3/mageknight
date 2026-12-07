import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Layout at 1280x720 (measured, not eyeballed):
 * - The header phase hint must not be truncated (scrollWidth > clientWidth
 *   with nowrap/ellipsis hides guidance text mid-word).
 * - The movement-points panel must be fully inside the visible left
 *   sidebar viewport in combat without scrolling the sidebar.
 */
test.describe('Header/sidebar layout at 1280x720', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    async function measureHint(page, label) {
        const m = await page.evaluate(() => {
            const hint = document.getElementById('phase-hint');
            const indicator = document.querySelector('.phase-indicator--header');
            const r = (e) => e ? { x: Math.round(e.getBoundingClientRect().x), y: Math.round(e.getBoundingClientRect().y), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) } : null;
            return {
                text: hint?.innerText,
                scrollW: hint?.scrollWidth,
                clientW: hint?.clientWidth,
                hintRect: r(hint),
                indicatorRect: r(indicator),
            };
        });
        console.log(`MEASURE ${label}: ` + JSON.stringify(m));
        expect(m.scrollW, `${label}: hint truncated scrollW=${m.scrollW} clientW=${m.clientW} text=${m.text}`).toBeLessThanOrEqual(m.clientW + 1);
    }

    test('phase hint not truncated in exploration and combat', async ({ page }) => {
        await measureHint(page, 'exploration');

        const gf = new GameFlow(page);
        await page.evaluate(() => {
            const g = window.game;
            const enemy = g.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Layout Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 3; enemy.health = 4; enemy.attack = 2;
            g.enemies.push(enemy);
            g.hero.position = { q: 0, r: 0 };
            g.hero.movementPoints = 5;
            g.enterMovementMode();
            g.render();
        });
        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');

        await measureHint(page, 'combat-block');
    });

    test('movement panel fully visible in left sidebar during combat', async ({ page }) => {
        const gf = new GameFlow(page);
        await page.evaluate(() => {
            const g = window.game;
            const enemy = g.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Layout Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 3; enemy.health = 4; enemy.attack = 2;
            g.enemies.push(enemy);
            g.hero.position = { q: 0, r: 0 };
            g.hero.movementPoints = 5;
            g.enterMovementMode();
            g.render();
        });
        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');

        const m = await page.evaluate(() => {
            const sidebar = document.querySelector('.hud-left');
            const panel = document.querySelector('.movement-panel');
            const s = sidebar.getBoundingClientRect();
            const p = panel.getBoundingClientRect();
            return {
                sidebar: { y: Math.round(s.y), h: Math.round(s.height), bottom: Math.round(s.y + s.height), scrollH: sidebar.scrollHeight, clientH: sidebar.clientHeight, scrollTop: sidebar.scrollTop },
                panel: { y: Math.round(p.y), h: Math.round(p.height), bottom: Math.round(p.y + p.height) },
                panels: [...sidebar.querySelectorAll('.panel')].map((e) => ({
                    cls: e.className,
                    y: Math.round(e.getBoundingClientRect().y),
                    h: Math.round(e.getBoundingClientRect().height),
                })),
            };
        });
        console.log('MEASURE sidebar: ' + JSON.stringify(m));
        expect(m.panel.bottom, `movement panel bottom ${m.panel.bottom} vs sidebar bottom ${m.sidebar.bottom}`).toBeLessThanOrEqual(m.sidebar.bottom + 1);
        expect(m.panel.y).toBeGreaterThanOrEqual(m.sidebar.y);
    });
});
