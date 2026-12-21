import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * The guided tutorial played through with real input only: help button ->
 * "Tutorial starten" -> every step done with card clicks, right-click
 * sideways, canvas clicks and action-bar buttons, to the end; T starts over. Each action step must move on by itself.
 */
test.describe('guided tutorial (real input)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1440, height: 900 } });

    test('two turns, one fight, then T starts over', async ({ page }) => {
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
        expect(await page.evaluate(() => window.game.hero.hand.map((c) => c.id)))
            .toEqual(['march', 'promise', 'determination', 'rage', 'tranquility']);
        expect(await page.evaluate(() => window.game.enemies.map((e) => [e.type, e.position.q, e.position.r])))
            .toEqual([['orc', 2, -2]]);

        await waitStep('welcome');
        // The box stays out of the way: docked left, not over the hero, the
        // orc or the hand, and the rest of the screen is not dimmed.
        const boxRect = await box.boundingBox();
        expect(boxRect.x).toBeLessThan(40);
        for (const [q, r] of [[0, 0], [2, -2]]) {
            const p = await gf.getHexScreenPos(q, r);
            const inside = p.x >= boxRect.x && p.x <= boxRect.x + boxRect.width && p.y >= boxRect.y && p.y <= boxRect.y + boxRect.height;
            expect(inside, `hex ${q},${r} under the tutorial box`).toBe(false);
        }
        const handRect = await card('March').boundingBox();
        expect(boxRect.y + boxRect.height <= handRect.y || boxRect.x + boxRect.width <= handRect.x).toBe(true);
        expect(await page.evaluate(() => getComputedStyle(document.getElementById('tutorial-spotlight')).boxShadow)).not.toContain('9999px');
        // One voice: the other hints and the log wait until the box closes;
        // panels the tutorial never uses are not shown at all.
        for (const sel of ['#coach-strip', '#action-bar-hint', '#phase-hint', '.log-panel', '.units-panel', '#skill-list', '#reputation-value']) {
            await expect(page.locator(sel), sel).toBeHidden();
        }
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
        // A fresh "Nächster Zug!" toast must go away when the fight starts.
        await page.evaluate(() => window.game.showToast('Nächster Zug!', 'success'));
        await expect(page.locator('.toast-message', { hasText: /Nächster Zug|Next turn/ })).toHaveCount(1);
        await clickHex(2, -2);
        await waitStep('block');
        await expect.poll(() => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');
        const progress = page.locator('#tutorial-progress');
        await expect(progress).toHaveText(/Block: 0 (von|of) 2/);
        // The fight screen stays quiet: no movement costs left on the map,
        // no "Kampf gegen Ork!" toast, no phase strip, hero and orc apart.
        expect(await page.evaluate(() => window.game.hexGrid.renderer.hexCosts.size)).toBe(0);
        await expect(page.locator('.toast-message', { hasText: /Kampf gegen|Combat vs/ })).toHaveCount(0);
        // Checked at once: a waiting assertion would pass once the toast times out.
        expect(await page.locator('.toast-message', { hasText: /Nächster Zug|Next turn/ }).count()).toBe(0);
        await expect(page.locator('#combat-phase-stepper')).toBeHidden();
        await expect(page.locator('#phase-indicator .phase-text')).toHaveText(/^(Blocken|Block)$/);

        await card('Determination').click();
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatBlockTotal)).toBe(2);
        await expect(progress).toHaveText(/Block: 2 (von|of) 2 ✓/);
        await expect(page.locator('#execute-attack-btn')).toHaveText(/Block beenden|End Block/);
        await page.locator('#execute-attack-btn').click();

        await waitStep('attack');
        // "Kampf beenden" with no attack would let the orc get away: the
        // button says what is missing, and a click is refused.
        await settle();
        await expect(page.locator('#execute-attack-btn')).toHaveText(/^(Angreifen \(0 von 3\)|Attack \(0 of 3\))$/);
        await expect(page.locator('#execute-attack-btn')).toHaveClass(/is-waiting/);
        // aria-disabled, but a player can still click it: force, as a person would.
        await page.locator('#execute-attack-btn').click({ force: true });
        await expect(page.locator('.toast-message', { hasText: /zu wenig Angriff|Not enough attack/ })).toBeVisible({ timeout: 5000 });
        expect(await page.evaluate(() => window.game.combat?.phase)).toBe('attack');
        expect(await page.evaluate(() => window.game.enemies.length)).toBe(1);
        // Strong play: the box points at the red die first, then at Rage.
        // The tutorial's dice are fixed: red, blue, white every turn.
        expect(await page.evaluate(() => window.game.manaSource.getAvailableDice().map((d) => d.color)))
            .toEqual(['red', 'blue', 'white']);
        const redDie = page.locator('#mana-source .mana-die.red:not(.used)');
        await expect(redDie).toHaveAttribute('data-tutorial-highlight', 'true');
        await redDie.click();
        await expect.poll(() => page.evaluate(() => window.game.hero.hasMana('red'))).toBe(true);
        await settle();
        await card('Rage').click();
        const strongBtn = page.locator('#play-strong-btn');
        await expect(strongBtn).toBeEnabled({ timeout: 5000 });
        // Same words as the rest of the game: "Stark", the colour by name.
        await expect(strongBtn.locator('.option-header')).toHaveText(/^(Stark|Strong)$/);
        await expect(page.locator('#strong-cost-desc')).toHaveText(/^(1 Mana Rot|1 Red mana)$/);
        await expect(page.locator('#strong-effect-desc')).toContainText('4');
        await strongBtn.click();
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatAttackTotal)).toBe(4);
        await expect(progress).toHaveText(/(Angriff|Attack): 4 (von|of) 3 ✓/);
        // Tranquility stays in the hand: strong Rage alone beats the orc.
        expect(await page.evaluate(() => window.game.hero.hand.some((c) => c.id === 'tranquility'))).toBe(true);
        await expect(page.locator('#execute-attack-btn')).toHaveText(/Angreifen|Attack/);
        await page.locator('#execute-attack-btn').click();
        const ended = await page.waitForFunction(() => window.game.combat === null, null, { timeout: 4000 })
            .then(() => true).catch(() => false);
        if (!ended) await page.locator('#execute-attack-btn').click();

        await waitStep('won');
        expect(await page.evaluate(() => window.game.enemies.length)).toBe(0);
        expect(await page.evaluate(() => window.game.hero.wounds?.length ?? window.game.hero.wounds ?? 0)).toBeFalsy();
        await page.locator('#tutorial-next-btn').click();

        // Explore: Swiftness for 2 movement, then the glowing "?" beside the orc.
        await waitStep('explore');
        const hidden = () => page.evaluate(() => [[3, -3], [3, -2], [2, -3]]
            .filter(([q, r]) => window.game.hexGrid.getHex(q, r).revealed === false).length);
        expect(await hidden()).toBe(3);
        await playBasic('Swiftness');
        await expect.poll(() => page.evaluate(() => window.game.hero.movementPoints)).toBeGreaterThanOrEqual(2);
        await clickHex(3, -3);
        await expect.poll(hidden).toBe(0);
        await waitStep('strong');
        for (const id of ['strong', 'complete']) {
            await waitStep(id);
            await page.locator('#tutorial-next-btn').click();
        }

        // Done: the box closes, the board stays playable, T starts over.
        await expect(box).toHaveCount(0);
        expect(await page.evaluate(() => localStorage.getItem('mk_tutorial_completed'))).toBe('true');
        expect(await page.evaluate(() => window.game.gameState)).toBe('playing');
        // Free play: the log and the hints are back.
        await expect(page.locator('.log-panel')).toBeVisible();
        await expect(page.locator('#coach-strip')).toBeVisible();
        await page.keyboard.press('t');
        await expect(box).toBeVisible({ timeout: 5000 });
        await expect.poll(step).toBe('welcome');
        expect(await page.evaluate(() => window.game.enemies.map((e) => e.type))).toEqual(['orc']);
        expect(await page.evaluate(() => window.game.hero.position)).toEqual({ q: 0, r: 0 });
        // Nothing threw on the way (the last step's effect once did).
        expect(pageErrors).toEqual([]);
    });
});
