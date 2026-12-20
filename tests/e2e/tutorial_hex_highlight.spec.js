import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * The tutorial lights up hexes on its own channel of the canvas renderer
 * (setTutorialHexes/clearTutorialHexes, a pulsing gold glow), apart from
 * the gameplay movement highlights. In the "move" step only the target hills
 * glow on that channel while movement mode shows every reachable hex; once
 * the hero stands on the hills the tutorial channel is empty again.
 * Everything is driven by real clicks.
 */
test.describe('tutorial hex highlight (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1440, height: 900 } });

    test('move step lights the hills only; reaching them clears the tutorial channel', async ({ page }) => {
        const gf = new GameFlow(page);
        await gf.ensureGameStarted();
        const step = () => page.evaluate(() => window.game.tutorial.steps[window.game.tutorial.currentStep]?.id);
        const tutorialHexes = () => page.evaluate(() => [...window.game.hexGrid.renderer.tutorialHexes]);
        const card = (name) => page.locator('#hand-cards .mk-card[data-index]', { hasText: name }).first();

        await page.locator('#help-btn').click();
        await page.locator('#help-start-tutorial').click();
        await expect(page.locator('#tutorial-next-btn')).toBeVisible({ timeout: 10000 });
        // The welcome step points at the orc.
        await expect.poll(tutorialHexes).toEqual(['2,-2']);
        await page.locator('#tutorial-next-btn').click();
        await page.locator('#tutorial-next-btn').click();

        await expect.poll(step).toBe('play_march');
        await page.waitForTimeout(500);
        await card('March').click();
        await expect.poll(step).toBe('sideways');
        await page.waitForTimeout(500);
        await card('Promise').click({ button: 'right' });
        await page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="movement"]').click();

        await expect.poll(step).toBe('move');
        await expect.poll(tutorialHexes).toEqual(['1,-1']);
        // And it really shows: the hills' top edge is gold on the canvas.
        const edge = () => page.evaluate(() => {
            const g = window.game.hexGrid;
            const p = g.axialToPixel(1, -1);
            const y = Math.round(p.y - (g.hexSize * Math.sqrt(3)) / 2 + 1);
            const [r, gr, b] = window.game.canvas.getContext('2d').getImageData(Math.round(p.x), y, 1, 1).data;
            return r > 200 && gr > 150 && b < 140;
        });
        await expect.poll(edge, { timeout: 3000 }).toBe(true);
        const gameplay = await page.evaluate(() => window.game.hexGrid.renderer.highlightedHexes.size);
        expect(gameplay).toBeGreaterThan(1);

        const pos = await gf.getHexScreenPos(1, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(step).toBe('end_turn');
        await expect.poll(tutorialHexes).toEqual([]);
    });
});
