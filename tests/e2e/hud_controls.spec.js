import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * HUD chrome controls with real clicks: log filters, panel collapse,
 * coach-strip pulse, shortcuts bar, and settings sound apply. Written as a
 * probe over previously unverified controls; kept as regression coverage.
 * (Language switching lives in language_switch.spec.js.)
 */
test.describe('probe remaining controls', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });
    test.beforeEach(async ({ page }) => {
        await new GameFlow(page).ensureGameStarted();
    });

    test('log filter hides non-matching entries', async ({ page }) => {
        const visible = () => page.locator('.log-entry:visible').count();
        const all = await visible();
        await page.locator('[data-filter="error"]').click();
        await page.waitForTimeout(300);
        const afterErrorOnly = await visible();
        console.log('LOGFILTER all-visible=', all, 'error-only-visible=', afterErrorOnly);
        expect(afterErrorOnly).toBeLessThan(all);
        await page.locator('[data-filter="all"]').click();
        await page.waitForTimeout(300);
        expect(await visible()).toBe(all);
    });

    test('panel toggle collapses hero panel', async ({ page }) => {
        const state = () => page.evaluate(() => {
            const btn = document.querySelector('.panel-toggle');
            return btn?.closest('.panel')?.classList.contains('collapsed') ?? null;
        });
        const before = await state();
        await page.locator('.panel-toggle').first().click();
        await page.waitForTimeout(300);
        const after = await state();
        console.log('PANELTOGGLE before=', before, 'after=', after);
        expect(after).toBe(!before);
    });

    test('coach strip click pulses relevant cards', async ({ page }) => {
        await page.locator('#coach-strip').click();
        await page.waitForTimeout(400);
        const pulses = await page.locator('.mk-card--coach-pulse').count();
        const anyPulse = await page.evaluate(() => document.querySelectorAll('[class*=pulse]').length);
        console.log('COACH pulses=', pulses, 'anyPulseEls=', anyPulse,
            'coachClass=', await page.locator('#coach-strip').getAttribute('class'));
        expect(pulses + anyPulse).toBeGreaterThan(0);
    });

    test('shortcuts bar toggles from menu', async ({ page }) => {
        await page.locator('#header-more-btn').click();
        await page.locator('#shortcuts-toggle-btn').click();
        await page.waitForTimeout(400);
        const bar = await page.evaluate(() => {
            const el = document.getElementById('shortcuts-bar');
            return el ? { hidden: el.hidden, cls: el.className } : null;
        });
        console.log('SHORTCUTS bar=', JSON.stringify(bar));
        expect(bar?.hidden).toBe(false);
        await page.locator('#shortcuts-bar-close').click();
        await page.waitForTimeout(300);
        const after = await page.evaluate(() => document.getElementById('shortcuts-bar')?.hidden);
        console.log('SHORTCUTS after close hidden=', after);
        expect(after).toBe(true);
    });

    test('settings sound toggle + volume apply', async ({ page }) => {
        await page.locator('#settings-btn').click();
        await page.locator('.settings-tab-btn[data-tab="audio"]').click();
        await page.locator('label.switch:has(#setting-sound-enabled)').click();
        const vol = page.locator('#setting-volume');
        await vol.click();
        for (let i = 0; i < 35; i++) await page.keyboard.press('ArrowLeft');
        await page.locator('#settings-save-btn').click();
        await expect(page.locator('#settings-modal')).toBeHidden({ timeout: 5000 });
        const sound = await page.evaluate(() => ({
            enabled: window.game.sound.enabled,
            masterVolume: window.game.sound.masterVolume,
            volInput: document.getElementById('setting-volume')?.value,
        }));
        console.log('SOUND', JSON.stringify(sound));
        expect(sound.enabled).toBe(false);
        // Slider click lands mid-track, so assert the applied ratio matches
        // whatever value the slider ended at rather than an absolute number.
        expect(sound.masterVolume).toBeCloseTo(parseInt(sound.volInput, 10) / 100, 2);
    });
});
