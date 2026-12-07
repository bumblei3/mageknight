import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Level-up selection with the keyboard only: skill choices are real
 * buttons, card choices are role=button with Enter/Space selection.
 * Previously both were mouse-only divs - keyboard users could never
 * enable the confirm button and were stuck in the modal.
 */
test.describe('Level-up keyboard selection (real UI)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('focus + Enter selects skill and card, confirm applies both', async ({ page }) => {
        const before = await page.evaluate(() => ({
            level: window.game.hero.level,
            skills: window.game.hero.skills.length,
            hand: window.game.hero.hand.length,
        }));

        await page.evaluate(() => window.game.gainFame(10));
        await expect(page.locator('#level-up-modal')).toBeVisible({ timeout: 8000 });

        const confirmBtn = page.locator('#confirm-level-up');
        await expect(confirmBtn).toBeDisabled();

        // Skill: real button, focus + Enter (native activation).
        const skillBtn = page.locator('button.skill-choice').first();
        await expect(skillBtn).toBeVisible();
        await skillBtn.focus();
        await page.keyboard.press('Enter');
        await expect(skillBtn).toHaveClass(/selected/);

        // Card: role=button element, focus + Enter (keydown selection).
        const cardEl = page.locator('.card-choice').first();
        await cardEl.focus();
        await page.keyboard.press('Enter');
        await expect(cardEl).toHaveClass(/selected/);
        await expect(confirmBtn).toBeEnabled();

        await confirmBtn.click();
        await page.waitForTimeout(1000);

        const after = await page.evaluate(() => ({
            level: window.game.hero.level,
            skills: window.game.hero.skills.length,
            hand: window.game.hero.hand.length,
            modalDisplay: getComputedStyle(document.getElementById('level-up-modal')).display,
        }));
        expect(after.level).toBe(before.level + 1);
        expect(after.skills).toBe(before.skills + 1);
        expect(after.hand).toBe(before.hand + 1);
        expect(after.modalDisplay).toBe('none');
    });
});
