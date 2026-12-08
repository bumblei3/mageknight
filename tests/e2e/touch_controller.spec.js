import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * TouchController listener wiring (390x844 touch, real touch input).
 *
 * The game constructed TouchController twice on touch devices (once
 * unconditionally in the constructor, once again under an isTouchDevice
 * check), so every touch type had two handlers on #game-board — pan/zoom
 * ran through both instances, and destroy() could only reach the second.
 * Listeners are counted via CDP DOMDebugger (measured, not inferred), and
 * a real CDP touch drag must still pan the canvas with a single handler.
 */
test.describe('touch controller wiring (390x844 touch)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test.beforeEach(async ({ page }) => {
        await new GameFlow(page).ensureGameStarted();
    });

    test('exactly one touch listener per type on #game-board, and pan still works', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));

        const cdp = await page.context().newCDPSession(page);
        const { result } = await cdp.send('Runtime.evaluate', {
            expression: "document.getElementById('game-board')",
            returnByValue: false,
        });
        expect(result.objectId, 'canvas #game-board must exist').toBeTruthy();
        const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
        const touchCounts = {};
        for (const l of listeners) {
            if (l.type.startsWith('touch')) touchCounts[l.type] = (touchCounts[l.type] || 0) + 1;
        }
        console.log('TOUCH listeners:', JSON.stringify(touchCounts));
        expect(touchCounts).toEqual({ touchstart: 1, touchmove: 1, touchend: 1, touchcancel: 1 });

        // Real touch drag across the board centre must pan the canvas.
        const drag = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
        });
        await drag('touchStart', 195, 350);
        await drag('touchMove', 245, 390);
        await drag('touchMove', 295, 430);
        await drag('touchEnd', 295, 430);
        const transform = await page.evaluate(() => document.getElementById('game-board').style.transform);
        console.log('TOUCH pan transform:', transform);
        expect(transform).toContain('translate(');
        expect(pageErrors).toEqual([]);
    });
});
