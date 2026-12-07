import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Settings must actually apply (real UI clicks).
 *
 * Three applySettings targets were dead:
 * - Animation speed wrote `animator.speedMultiplier`, which nothing read.
 * - Theme wrote `body.className = theme-<x>`: no CSS defines .theme-*,
 *   the tokens key off [data-theme=dark|light], and overwriting className
 *   wiped unrelated body classes such as night-mode.
 * - Tooltips off set `tooltipManager.enabled`, which TooltipManager never
 *   declared or read — hover tooltips kept showing.
 * Consumption of the speed multiplier is unit-tested in
 * tests/animator.test.js; here the full settings-UI wiring is driven with
 * real clicks/selects/hover.
 */
test.describe('settings apply (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    async function openSettings(page) {
        await page.locator('#settings-btn').click();
        await expect(page.locator('#settings-modal')).toBeVisible({ timeout: 5000 });
    }

    test('animation speed select reaches the animator', async ({ page }) => {
        await openSettings(page);
        await page.locator('.settings-tab-btn[data-tab="gameplay"]').click();
        await expect(page.locator('#settings-gameplay')).toBeVisible();
        await page.locator('#setting-anim-speed').selectOption('2');
        await page.locator('#settings-save-btn').click();
        await expect(page.locator('#settings-modal')).toBeHidden({ timeout: 5000 });

        const speed = await page.evaluate(() => window.game.animator.speedMultiplier);
        expect(speed).toBe(2);
    });

    test('theme select switches data-theme tokens and preserves body classes', async ({ page }) => {
        // Setup: night-mode is toggled on <body> by PhaseManager classList.
        await page.evaluate(() => document.body.classList.add('night-mode'));

        await openSettings(page);
        await page.locator('#setting-theme').selectOption('classic');
        await page.locator('#settings-save-btn').click();
        await expect(page.locator('#settings-modal')).toBeHidden({ timeout: 5000 });

        const state = await page.evaluate(() => ({
            theme: document.documentElement.dataset.theme,
            bg: getComputedStyle(document.documentElement).getPropertyValue('--color-bg-base').trim(),
            bodyClass: document.body.className,
        }));
        expect(state.theme).toBe('light');
        expect(state.bg).toBe('#f8fafc');
        expect(state.bodyClass).toContain('theme-classic');
        expect(state.bodyClass).toContain('night-mode');
    });

    test('tooltips toggle off stops hover tooltips', async ({ page }) => {
        const tooltip = page.locator('.game-tooltip');

        // Baseline: hovering the end-turn button (data-tooltip) shows one.
        await page.locator('#action-bar-end-turn').hover();
        await expect(tooltip).toBeVisible({ timeout: 5000 });
        await page.mouse.move(10, 10);
        await expect(tooltip).toBeHidden({ timeout: 5000 });

        await openSettings(page);
        await page.locator('.settings-tab-btn[data-tab="gameplay"]').click();
        await page.locator('label.switch:has(#setting-tooltips-enabled)').click();
        await page.locator('#settings-save-btn').click();
        await expect(page.locator('#settings-modal')).toBeHidden({ timeout: 5000 });

        const enabled = await page.evaluate(() => window.game.ui.tooltipManager.enabled);
        expect(enabled).toBe(false);

        await page.locator('#action-bar-end-turn').hover();
        await page.waitForTimeout(600);
        await expect(tooltip).toBeHidden();
    });
});
