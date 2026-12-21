import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Off the planned path in the guided tutorial: a wrong card or a wrong hex
 * shows the note with "Rückgängig", which takes the move back; the step
 * then goes on as normal. Real input only.
 */
test.describe('guided tutorial: off track (real input)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1440, height: 900 } });

    test('locked cards say what is due; a wrong hex is offered undo', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        const gf = new GameFlow(page);
        await gf.ensureGameStarted();

        const card = (name) => page.locator('#hand-cards .mk-card[data-index]', { hasText: name }).first();
        const hand = () => page.evaluate(() => window.game.hero.hand.map((c) => c.id).sort());
        const step = () => page.evaluate(() => window.game.tutorial.steps[window.game.tutorial.currentStep]?.id);
        const waitStep = (id) => expect.poll(step, { timeout: 10000 }).toBe(id);
        const note = page.locator('#tutorial-offtrack');
        const settle = () => page.waitForTimeout(500);
        const playBasic = async (name) => {
            await settle();
            await card(name).click();
            const basic = page.locator('#play-basic-btn');
            if (await basic.isVisible({ timeout: 700 }).catch(() => false)) await basic.click();
        };
        const sideways = async (name, effect) => {
            await settle();
            await card(name).click({ button: 'right' });
            const btn = page.locator(`.mk-card-preview [data-action="play-sideways"][data-effect="${effect}"]`);
            await expect(btn).toBeVisible({ timeout: 5000 });
            await btn.click();
        };
        const clickHex = async (q, r) => {
            const pos = await gf.getHexScreenPos(q, r);
            await page.mouse.click(pos.x, pos.y);
        };
        const undo = async () => {
            await expect(note).toBeVisible({ timeout: 5000 });
            await page.locator('#tutorial-undo-btn').click();
            await expect(note).toBeHidden({ timeout: 5000 });
        };

        await page.locator('#help-btn').click();
        await page.locator('#help-start-tutorial').click();
        await waitStep('welcome');
        await page.locator('#tutorial-next-btn').click();
        await waitStep('hand');
        await page.locator('#tutorial-next-btn').click();
        await waitStep('play_march');
        const start = await hand();
        await expect(note).toBeHidden();

        // A click on a neighbour without movement says what is missing.
        await settle();
        await clickHex(1, -1);
        await expect(page.locator('.toast-message', { hasText: /brauchst du 3 Bewegung\. Jetzt ist March dran|need 3 movement to go there\. Now it is March/ })).toBeVisible({ timeout: 5000 });
        expect(await page.evaluate(() => window.game.hero.position)).toEqual({ q: 0, r: 0 });

        // Other cards are dimmed and locked: a click says what is due, nothing is lost.
        await expect(card('Rage')).toHaveClass(/mk-card--locked/);
        await expect(card('March')).not.toHaveClass(/mk-card--locked/);
        for (const name of ['Rage', 'Tranquility']) {
            await playBasic(name);
            await expect(page.locator('.toast-message', { hasText: /March/ }).last()).toBeVisible({ timeout: 5000 });
            expect(await hand()).toEqual(start);
            await expect(note).toBeHidden();
        }
        await waitStep('play_march');

        // Back on the path: March, Promise sideways.
        await playBasic('March');
        await waitStep('sideways');
        await sideways('Promise', 'movement');
        await waitStep('move');

        // A wrong hex: the plains below instead of the hills.
        await settle();
        await clickHex(0, 1);
        await expect.poll(() => page.evaluate(() => window.game.hero.position), { timeout: 5000 }).toEqual({ q: 0, r: 1 });
        await undo();
        await expect.poll(() => page.evaluate(() => window.game.hero.position), { timeout: 5000 }).toEqual({ q: 0, r: 0 });
        await clickHex(1, -1);
        await waitStep('end_turn');
        await page.locator('#action-bar-end-turn').click();

        await waitStep('play_stamina');
        await playBasic('Stamina');
        await waitStep('enter_fight');
        await clickHex(2, -2);
        await waitStep('block');
        await expect.poll(() => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');

        // A wrong block card: Rage sideways is locked, it is kept for the attack.
        // The card window offers no way to play it and says what is due.
        const inFight = await hand();
        await settle();
        await card('Rage').click({ button: 'right' });
        await expect(page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="block"]')).toBeDisabled({ timeout: 5000 });
        await expect(page.locator('.mk-card-preview__note')).toContainText(/Determination/);
        await page.keyboard.press('Escape');
        await expect(page.locator('.mk-card-preview')).toHaveCount(0);
        await waitStep('block');
        expect(await hand()).toEqual(inFight);
        await expect(note).toBeHidden();

        expect(pageErrors).toEqual([]);
    });
});
