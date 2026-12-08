import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * 3D toggle through the real UI path only.
 *
 * The existing 3D specs open the overflow menu by un-hiding it via
 * evaluate() because the menu button was overlapped by the debug toggle
 * (since fixed in CSS: .debug-toggle is fixed bottom-left). This spec
 * proves the whole chain with real input: header ⋯ button -> menu ->
 * 3D-Ansicht button -> 3D container/scene, then the V shortcut off/on
 * (InputController routes V to the same button), with console/pageerror
 * collection for shader errors.
 */
test.describe('3D toggle (real UI)', () => {
    test.setTimeout(180000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('menu button opens overflow menu; 3D toggle and V shortcut switch views', async ({ page }) => {
        const errors = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(e.message));

        const container3d = page.locator('#game-container-3d');
        await expect(container3d).toBeHidden();

        // Real click on the ⋯ header button (previously overlapped by the
        // debug toggle — locator actionability would fail if still covered).
        await page.locator('#header-more-btn').click();
        await expect(page.locator('#toggle-3d-btn')).toBeVisible({ timeout: 5000 });

        await page.locator('#toggle-3d-btn').click();
        await expect(container3d).toBeVisible({ timeout: 30000 });
        await page.waitForFunction(() => window.game3D?.scene?.children.length > 5, null, { timeout: 30000 });
        await expect(page.locator('#toggle-3d-btn')).toHaveClass(/active/);

        // Orbit drag on the 3D canvas must not throw.
        const box = await container3d.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 40, { steps: 8 });
        await page.mouse.up();

        // V shortcut toggles back to 2D, then on again (same button path).
        await page.evaluate(() => document.activeElement?.blur?.());
        await page.keyboard.press('v');
        await expect(container3d).toBeHidden({ timeout: 10000 });

        await page.keyboard.press('v');
        await expect(container3d).toBeVisible({ timeout: 10000 });

        const shaderErrors = errors.filter((e) => /ERROR: 0:|uncompiled|ShaderMaterial/i.test(e));
        expect(shaderErrors).toEqual([]);
        expect(errors.filter((e) => /webgl|three/i.test(e))).toEqual([]);
    });
});
