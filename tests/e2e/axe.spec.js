import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { GameFlow } from './utils/GameFlow.js';

/**
 * WCAG 2.1 A/AA scan with axe-core: the board and the two modals a player
 * opens most. All three were clean when this spec was added, so any
 * violation is a regression.
 */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function violations(page) {
    const r = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test.describe('Accessibility (axe, WCAG 2.1 AA)', () => {
    test.beforeEach(async ({ page }) => {
        await new GameFlow(page).ensureGameStarted();
    });

    test('game board', async ({ page }) => {
        expect(await violations(page)).toEqual([]);
    });

    for (const [name, btn, modal] of [
        ['help modal', '#help-btn', '#help-modal'],
        ['settings modal', '#settings-btn', '#settings-modal'],
    ]) {
        test(name, async ({ page }) => {
            await page.locator(btn).click();
            await expect(page.locator(modal)).toBeVisible();
            expect(await violations(page)).toEqual([]);
        });
    }
});
