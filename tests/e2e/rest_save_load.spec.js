import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Rest and Save/Load through the real UI.
 *
 * Rest was dead wiring: PhaseManager.rest() called hero.rest() with no
 * selection (discards nothing) and checked `.success` on the returned
 * array, so it logged an undefined error and never ended the turn - the
 * #rest-modal in index.html was never opened by any code. It now opens,
 * lets the player pick cards to discard, then rests and ends the turn.
 * Save/Load goes through the header menu dialogs with real clicks.
 */
test.describe('Rest and save/load (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('rest: select cards in modal, confirm discards + redraws + ends turn', async ({ page }) => {
        const before = await page.evaluate(() => ({
            turn: window.game.turnManager.turnNumber,
            hand: window.game.hero.hand.map((c) => c.name),
        }));
        expect(before.hand.length).toBeGreaterThanOrEqual(2);

        await page.locator('[data-action-id="rest"]').click();

        const modal = page.locator('#rest-modal');
        await expect(modal).toHaveClass(/active/, { timeout: 5000 });
        const items = page.locator('#rest-cards .rest-card-item');
        await expect(items).toHaveCount(before.hand.length);

        await items.first().click();
        await expect(items.first()).toHaveClass(/selected/);
        await page.locator('#rest-confirm').click();
        await page.waitForTimeout(1000);

        await expect(modal).not.toHaveClass(/active/);
        const after = await page.evaluate(() => ({
            turn: window.game.turnManager.turnNumber,
            handSize: window.game.hero.hand.length,
            logTail: document.querySelector('#game-log')?.innerText.slice(-300),
        }));
        expect(after.turn).toBeGreaterThan(before.turn);
        expect(after.handSize).toBe(before.hand.length);
        expect(after.logTail).toMatch(/Rasten/);
    });

    test('save via header menu, reload, load via header menu restores state', async ({ page }) => {
        const gf = new GameFlow(page);

        // Distinctive pre-save state (setup).
        await page.evaluate(() => {
            const g = window.game;
            g.hero.position = { q: 0, r: -1 };
            g.hero.movementPoints = 3;
            g.updateStats();
        });
        const savedHandSize = await page.evaluate(() => window.game.hero.hand.length);

        await page.locator('#header-more-btn').click();
        await page.locator('#save-btn').click();
        await page.waitForTimeout(1000);
        await expect(page.locator('.save-load-modal-overlay.active')).toBeVisible({ timeout: 5000 });
        await page.locator('.save-slot .action-btn').first().click();
        await page.waitForTimeout(1000);

        const saved = await page.evaluate(() => {
            for (let i = 0; i < 5; i++) {
                const raw = localStorage.getItem(`slot_${i}`);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    return { slot: i, pos: parsed.hero?.position };
                }
            }
            return null;
        });
        expect(saved, 'a save slot exists in localStorage').not.toBeNull();
        expect({ q: saved.pos.q + 0, r: saved.pos.r + 0 }).toEqual({ q: 0, r: -1 });

        await page.reload();
        await gf.ensureGameStarted();
        // Fresh game after reload: hero is back at the scenario start.
        expect(await page.evaluate(() => window.game.hero.position)).not.toEqual({ q: 0, r: -1 });

        await page.locator('#header-more-btn').click();
        await page.locator('#load-btn').click();
        await page.waitForTimeout(1000);
        await expect(page.locator('.save-load-modal-overlay.active')).toBeVisible({ timeout: 5000 });
        await page.locator('.save-slot .action-btn').first().click();
        await page.waitForTimeout(2000);

        const restored = await page.evaluate(() => ({
            pos: window.game.hero.position,
            handSize: window.game.hero.hand.length,
        }));
        expect({ q: restored.pos.q + 0, r: restored.pos.r + 0 }).toEqual({ q: 0, r: -1 });
        expect(restored.handSize).toBe(savedHandSize);
    });
});
