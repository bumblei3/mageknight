import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * The guided tutorial played through with real input only: help button ->
 * "Tutorial starten" -> every step done with card clicks, right-click
 * sideways, canvas clicks and action-bar buttons, until the scenario
 * selection opens. Each action step must move on by itself.
 */
test.describe('guided tutorial (real input)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1440, height: 900 } });

    test('two turns, one fight, then the scenario selection', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        const gf = new GameFlow(page);
        await gf.ensureGameStarted();

        const box = page.locator('#tutorial-box');
        const card = (name) => page.locator('#hand-cards .mk-card[data-index]', { hasText: name }).first();
        const step = () => page.evaluate(() => window.game.tutorial.steps[window.game.tutorial.currentStep]?.id);
        const waitStep = (id) => expect.poll(step, { timeout: 10000 }).toBe(id);
        // A player reads before clicking; the hand animates in after a step.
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

        // Start it the way a player does: help -> "Tutorial starten".
        await page.locator('#help-btn').click();
        await page.locator('#help-start-tutorial').click();
        await expect(box).toBeVisible({ timeout: 10000 });
        expect(await page.evaluate(() => window.game.scenarioManager.getCurrentScenario().id)).toBe('tutorial');
        expect(await page.evaluate(() => window.game.hero.hand.map((c) => c.id)))
            .toEqual(['march', 'promise', 'determination', 'rage', 'tranquility']);
        expect(await page.evaluate(() => window.game.enemies.map((e) => [e.type, e.position.q, e.position.r])))
            .toEqual([['orc', 2, -2]]);

        await waitStep('welcome');
        await page.locator('#tutorial-next-btn').click();
        await waitStep('hand');
        await page.locator('#tutorial-next-btn').click();

        // Turn 1: March + Promise sideways -> hills (cost 3).
        await waitStep('play_march');
        await expect(page.locator('#tutorial-next-btn')).toBeHidden();
        await playBasic('March');
        await waitStep('sideways');
        await sideways('Promise', 'movement');
        await waitStep('move');
        expect(await page.evaluate(() => window.game.hero.movementPoints)).toBe(3);
        await clickHex(1, -1);
        await waitStep('end_turn');
        expect(await page.evaluate(() => window.game.hero.position)).toEqual({ q: 1, r: -1 });
        await page.locator('#action-bar-end-turn').click();

        // Turn 2: Stamina -> the orc's plains -> fight.
        await waitStep('play_stamina');
        expect(await page.evaluate(() => window.game.hero.hand.map((c) => c.id).sort()))
            .toEqual(['determination', 'rage', 'stamina', 'swiftness', 'tranquility']);
        await playBasic('Stamina');
        await waitStep('enter_fight');
        await clickHex(2, -2);
        await waitStep('block');
        await expect.poll(() => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');

        await card('Determination').click();
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatBlockTotal)).toBe(2);
        await page.locator('[data-action-id="combat-block-done"]').click();

        await waitStep('attack');
        await card('Rage').click();
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatAttackTotal)).toBe(2);
        await sideways('Tranquility', 'attack');
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatAttackTotal)).toBe(3);
        await page.locator('[data-action-id="combat-attack"]').click();
        const ended = await page.waitForFunction(() => window.game.combat === null, null, { timeout: 4000 })
            .then(() => true).catch(() => false);
        if (!ended) await page.locator('[data-action-id="combat-end"]').click();

        await waitStep('won');
        expect(await page.evaluate(() => window.game.enemies.length)).toBe(0);
        expect(await page.evaluate(() => window.game.hero.wounds?.length ?? window.game.hero.wounds ?? 0)).toBeFalsy();
        for (const id of ['won', 'strong', 'explore', 'complete']) {
            await waitStep(id);
            await page.locator('#tutorial-next-btn').click();
        }

        await expect(box).toHaveCount(0);
        await expect(page.locator('#scenario-selection-modal')).toHaveClass(/show/, { timeout: 8000 });
        expect(await page.evaluate(() => localStorage.getItem('mk_tutorial_completed'))).toBe('true');
        // Nothing threw on the way (the last step's effect once did).
        expect(pageErrors).toEqual([]);
    });
});
