import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Undo/redo through the real header buttons and keyboard.
 *
 * Redo was dead: the redo button was permanently disabled and Ctrl+Y did
 * nothing, because ActionManager's checkpoint undo had no redo stack and
 * the separate UndoManager (which owned the redo button) was never fed
 * any history in the live game. ActionManager now owns both stacks and
 * both buttons; UndoManager no longer adopts the static undo button.
 */
test.describe('Undo/redo (real UI)', () => {
    test.setTimeout(90000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('play a card, undo via button, redo via button and keyboard', async ({ page }) => {
        const handSize = () => page.evaluate(() => window.game.hero.hand.length);
        const before = await handSize();
        expect(before).toBeGreaterThan(1);

        await page.locator('#hand-cards .card, #hand-cards .mk-card').first().click();
        await page.waitForTimeout(700);
        const basicBtn = page.locator('#play-basic-btn');
        if (await basicBtn.isVisible({ timeout: 800 }).catch(() => false)) {
            await basicBtn.click().catch(() => {});
            await page.waitForTimeout(500);
        }
        await expect.poll(handSize, { timeout: 8000 }).toBe(before - 1);

        const undoBtn = page.locator('#undo-btn');
        const redoBtn = page.locator('#redo-btn');
        await expect(undoBtn).toBeEnabled();
        await expect(redoBtn).toBeDisabled();

        // Undo via button.
        await undoBtn.click();
        await expect.poll(handSize, { timeout: 8000 }).toBe(before);
        await expect(redoBtn).toBeEnabled();

        // Redo via button replays the card play.
        await redoBtn.click();
        await expect.poll(handSize, { timeout: 8000 }).toBe(before - 1);

        // Keyboard: Ctrl+Z undoes, Ctrl+Y redoes.
        await page.keyboard.press('Control+z');
        await expect.poll(handSize, { timeout: 8000 }).toBe(before);
        await page.keyboard.press('Control+y');
        await expect.poll(handSize, { timeout: 8000 }).toBe(before - 1);
    });
});
