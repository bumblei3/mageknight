import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Mobile layout (390x844, touch) must be playable.
 *
 * Previously the ≤768px rules targeted .game-container, but the live
 * layout grid is .hud-layer (inline <style>: fixed 260px columns + 260px
 * dock row). At phone width the header overflowed off-screen (⋯ button
 * at x≈654), the sidebars covered the board (sidebarSlide animation fill
 * overrode the drawer transforms, and the .expanded drawer toggles were
 * never wired), and the hand was clipped in a narrow dock column.
 *
 * Asserts (real taps): header menu button inside the viewport and
 * tappable, board center not covered by sidebars, drawer tabs slide the
 * hero/log panels in and out, and a movement card + hex tap moves the hero.
 * Combat auto-opens the right drawer (CombatUIManager.showCombatPanel).
 */
test.describe('mobile layout (390x844 touch, real taps)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('header fits, board uncovered, drawers toggle, movement tap works', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        const gf = new GameFlow(page);

        // Header overflow button inside the viewport and actually hittable.
        const moreBox = await page.locator('#header-more-btn').boundingBox();
        expect(moreBox).not.toBeNull();
        expect(moreBox.x + moreBox.width).toBeLessThanOrEqual(390);
        const moreHit = await page.evaluate(() => {
            const el = document.querySelector('#header-more-btn');
            const b = el.getBoundingClientRect();
            const t = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
            return t === el || el.contains(t);
        });
        expect(moreHit).toBe(true);

        await page.locator('#header-more-btn').tap();
        await expect(page.locator('#toggle-3d-btn')).toBeVisible({ timeout: 5000 });
        await page.keyboard.press('Escape');

        // Board center is not covered by either sidebar drawer.
        const centerHit = await page.evaluate(() => {
            const c = document.querySelector('#game-board');
            const b = c.getBoundingClientRect();
            const t = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
            return t === c || c.contains(t) || t?.classList?.contains('canvas-layer');
        });
        expect(centerHit).toBe(true);

        // Left drawer: hidden behind/below the dock initially, slides up on tab tap.
        const leftTopClosed = await page.evaluate(() =>
            Math.round(document.querySelector('.hud-left').getBoundingClientRect().top));
        expect(leftTopClosed).toBeGreaterThanOrEqual(580);
        await page.locator('#hud-left-toggle').tap();
        await expect(page.locator('.hud-left')).toHaveClass(/expanded/);
        await expect.poll(async () => page.evaluate(() =>
            document.querySelector('.hud-left').getBoundingClientRect().top), { timeout: 3000 })
            .toBeLessThan(580);
        await page.locator('#hud-left-toggle').tap();
        await expect(page.locator('.hud-left')).not.toHaveClass(/expanded/);

        // Right drawer similarly.
        await page.locator('#hud-right-toggle').tap();
        await expect(page.locator('.hud-right')).toHaveClass(/expanded/);
        // Poll: the slide-in transition takes ~300ms to settle at right:0.
        await expect.poll(async () => {
            const b = await page.locator('.hud-right').boundingBox();
            return b ? b.x + b.width : 9999;
        }, { timeout: 3000 }).toBeLessThanOrEqual(390);
        await page.locator('#hud-right-toggle').tap();
        await expect(page.locator('.hud-right')).not.toHaveClass(/expanded/);

        // Movement loop with taps: play a movement card, tap a reachable hex.
        const moved = await page.evaluate(() => {
            const g = window.game;
            const pool = [...g.hero.hand, ...(g.hero.deck || [])];
            const move = pool.find((c) => {
                const e = (() => { try { return c.getEffect ? c.getEffect(false) : c.basicEffect; } catch { return c.basicEffect; } })() || {};
                return (e.move || e.movement || 0) > 0;
            });
            if (!move) return { ok: false };
            g.hero.hand = [move];
            g.hero.movementPoints = 6;
            g.renderHand();
            g.enterMovementMode();
            g.render();
            const target = (g.reachableHexes || []).find((h) => h.cost >= 1 && h.cost <= 2);
            return { ok: !!target, target };
        });
        expect(moved.ok).toBe(true);

        await page.locator('#hand-cards .mk-card').first().tap();
        await page.waitForTimeout(700);
        const pos = await gf.getHexScreenPos(moved.target.q, moved.target.r);
        await page.touchscreen.tap(pos.x, pos.y);
        await page.waitForTimeout(1200);

        const after = await page.evaluate(() => window.game.hero.position);
        expect(after).toEqual({ q: moved.target.q, r: moved.target.r });
        expect(errors).toEqual([]);
    });
});
