import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Shortcut sweep (real keyboard input, desktop 1280x720): every key the
 * shortcuts bar advertises (R rest, H help, T tutorial, Ctrl+S/L save/load,
 * ? shortcuts overlay) plus the unadvertised-but-bound E explore / M mana
 * pulse and digit-key card play — verified against the visible UI effect,
 * not handler registration. Also probes desktop HTML5 drag & drop of a
 * hand card onto the canvas (dragstart -> canvas drop -> card played).
 * Space/V/Enter/Esc combat+movement paths are covered by their dedicated
 * specs; this file locks the remaining advertised surface.
 */
test.describe('keyboard shortcuts + drag&drop sweep (real input)', () => {
    test.setTimeout(180000);
    test.use({ viewport: { width: 1280, height: 720 } });

    let pageErrors;
    test.beforeEach(async ({ page }) => {
        pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        await new GameFlow(page).ensureGameStarted();
    });
    test.afterEach(() => {
        expect(pageErrors).toEqual([]);
    });

    test('R opens the rest modal', async ({ page }) => {
        await page.keyboard.press('r');
        await expect(page.locator('#rest-modal')).toBeVisible();
        const items = await page.locator('#rest-cards .rest-card-item').count();
        const handSize = await page.evaluate(() => window.game.hero.hand.length);
        expect(items).toBe(handSize);
    });

    test('H opens the help modal', async ({ page }) => {
        await page.keyboard.press('h');
        await expect(page.locator('#help-modal')).toBeVisible();
    });

    test('T starts the tutorial', async ({ page }) => {
        await page.keyboard.press('t');
        await expect.poll(() => page.evaluate(() => window.game.tutorial?.isActive === true), { timeout: 5000 }).toBe(true);
        await expect(page.locator('#tutorial-overlay')).toBeVisible();
    });

    test('Ctrl+S opens the save dialog', async ({ page }) => {
        await page.keyboard.press('Control+s');
        await expect(page.locator('.modal-overlay.save-load-modal-overlay.active')).toBeVisible();
    });

    test('Ctrl+L opens the load dialog', async ({ page }) => {
        await page.keyboard.press('Control+l');
        await expect(page.locator('.modal-overlay.save-load-modal-overlay.active')).toBeVisible();
    });

    test('? toggles the shortcuts bar', async ({ page }) => {
        const state = () => page.evaluate(() => {
            const bar = document.getElementById('shortcuts-bar');
            return { hidden: bar.hidden, isHidden: bar.classList.contains('is-hidden') };
        });
        expect(await state()).toEqual({ hidden: true, isHidden: true });
        await page.keyboard.press('?');
        await expect(page.locator('#shortcuts-bar')).toBeVisible();
        await page.keyboard.press('?');
        await expect.poll(state).toEqual({ hidden: true, isHidden: true });
    });

    test('M pulses the mana panel', async ({ page }) => {
        await page.keyboard.press('m');
        await expect.poll(
            () => page.evaluate(() => document.querySelector('.mana-panel')?.classList.contains('highlight-pulse') === true),
            { timeout: 900 },
        ).toBe(true);
    });

    test('E explores (lays a tile, spends 2 MP)', async ({ page }) => {
        // Same setup as explore.spec.js: hero one step off-centre has open edges.
        await page.evaluate(() => {
            window.game.hero.position = { q: -1, r: 0 };
            window.game.hero.movementPoints = 5;
            window.game.updateStats();
        });
        await page.keyboard.press('e');
        await expect.poll(() => page.evaluate(() => window.game.hero.movementPoints), { timeout: 5000 }).toBe(3);
    });

    test('digit key 1 plays the first card', async ({ page }) => {
        const before = await page.evaluate(() => window.game.hero.hand.length);
        await page.keyboard.press('1');
        await page.waitForTimeout(500);
        const basicBtn = page.locator('#play-basic-btn');
        if (await basicBtn.isVisible().catch(() => false)) {
            await basicBtn.click();
            await page.waitForTimeout(500);
        }
        await expect.poll(() => page.evaluate(() => window.game.hero.hand.length), { timeout: 5000 }).toBe(before - 1);
    });

    test('HTML5 drag of a hand card onto the canvas plays it', async ({ page }) => {
        await page.evaluate(() => {
            window.__dragStarts = 0;
            document.getElementById('hand-cards').addEventListener('dragstart', () => { window.__dragStarts++; }, true);
        });
        const idx = await page.evaluate(() => {
            const hand = window.game.hero.hand || [];
            return hand.findIndex((c) => !(typeof c.isWound === 'function' ? c.isWound() : !!c.isWound));
        });
        expect(idx).toBeGreaterThanOrEqual(0);
        const before = await page.evaluate(() => window.game.hero.hand.length);

        await page.locator('#hand-cards .mk-card').nth(idx).dragTo(page.locator('canvas#game-board'), {
            targetPosition: { x: 640, y: 300 },
        });
        await page.waitForTimeout(600);
        const basicBtn = page.locator('#play-basic-btn');
        if (await basicBtn.isVisible().catch(() => false)) {
            await basicBtn.click();
            await page.waitForTimeout(500);
        }
        const observed = await page.evaluate(() => ({
            dragStarts: window.__dragStarts,
            hand: window.game.hero.hand.length,
            played: document.getElementById('played-cards')?.children.length ?? -1,
        }));
        console.log('DRAG observed:', JSON.stringify({ before, ...observed }));
        expect(observed.dragStarts).toBeGreaterThan(0);
        expect(observed.hand).toBe(before - 1);
    });
});
