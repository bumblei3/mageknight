import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * The card window (right-click / long-press) and strong play, real input:
 *
 * - Shift+click and "Stark spielen" must play the STRONG effect when the
 *   matching mana is there (March: 4 movement), and must not silently play
 *   the basic effect when it is not.
 * - The window offers only what can be done now: sideways +1 movement on
 *   the map, +1 block / +1 attack by fight phase, and in the tutorial only
 *   the way the step asks (Promise sideways: "Basis spielen" disabled, the
 *   sideways button is the main one and has the focus).
 * - It looks like the rest of the board game (parchment, no dark slate),
 *   fits at 1280x720 without scrolling, and shows drawn icons, no emoji.
 */
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test.describe('card window and strong play (real input)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    const card = (page, name) => page.locator('#hand-cards .mk-card[data-index]', { hasText: name }).first();
    const preview = (page) => page.locator('.mk-card-preview');
    const openPreview = async (page, name) => {
        await page.waitForTimeout(400);
        await card(page, name).click({ button: 'right' });
        await expect(preview(page)).toBeVisible({ timeout: 5000 });
    };
    const sidewaysTypes = (page) => page.locator('.mk-card-preview [data-action="play-sideways"]')
        .evaluateAll((els) => els.map((b) => b.dataset.effect));

    test('Shift+click and "Stark spielen" play strong with mana, never basic without', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        await new GameFlow(page).ensureGameStarted();
        const mp = () => page.evaluate(() => window.game.hero.movementPoints);
        const inHand = (id) => page.evaluate((i) => window.game.hero.hand.some((c) => c.id === i), id);

        // No green mana: Shift+click must not fall back to the basic effect.
        expect(await page.evaluate(() => window.game.hero.tempMana.length)).toBe(0);
        await page.waitForTimeout(400);
        await card(page, 'March').click({ modifiers: ['Shift'] });
        await page.waitForTimeout(600);
        console.log('[strong] shift without mana -> mp', await mp(), 'march in hand', await inHand('march'));
        expect.soft(await mp(), 'Shift+click without mana played the basic effect').toBe(0);
        expect.soft(await inHand('march')).toBe(true);

        // In the window "Stark spielen" is disabled without mana.
        await openPreview(page, 'March');
        await expect.soft(page.locator('.mk-card-preview [data-action="play-strong"]')).toBeDisabled();
        await page.keyboard.press('Escape');
        await expect(preview(page)).toHaveCount(0);
        // Escape closes only the window: with the card focused it used to
        // play March as well.
        expect(await mp()).toBe(0);
        expect(await inHand('march')).toBe(true);

        // With a green mana token: Shift+click plays strong at once.
        await page.evaluate(() => { window.game.hero.tempMana = ['green']; window.game.updateStats(); window.game.renderHand(); });
        await page.waitForTimeout(400);
        await card(page, 'March').click({ modifiers: ['Shift'] });
        await page.waitForTimeout(600);
        console.log('[strong] shift with mana -> mp', await mp(), 'modal', await page.locator('#card-play-modal').isVisible().catch(() => false));
        expect.soft(await mp(), 'Shift+click with mana').toBe(4);
        expect.soft(await page.evaluate(() => window.game.hero.tempMana.length)).toBe(0);

        // "Stark spielen" in the window, with mana: strong effect.
        await page.evaluate(() => { window.game.hero.tempMana = ['green']; window.game.updateStats(); window.game.renderHand(); });
        const before = await mp();
        const strongCard = await page.evaluate(() => window.game.hero.hand.find((c) => c.color === 'green' && c.strongEffect?.movement)?.name);
        if (strongCard) {
            await openPreview(page, strongCard);
            await page.locator('.mk-card-preview [data-action="play-strong"]').click();
            await page.waitForTimeout(600);
            const strongMove = await page.evaluate((n) => window.game.hero.discard.concat(window.game.hero.playedCards || [])
                .find((c) => c.name === n)?.strongEffect?.movement ?? null, strongCard);
            console.log('[strong] window strong', strongCard, before, '->', await mp(), 'strong value', strongMove);
            expect.soft(await mp()).toBe(before + strongMove);
        }
        expect(pageErrors).toEqual([]);
    });

    test('the window offers what the moment allows and looks like the board game', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        const gf = new GameFlow(page);
        await gf.ensureGameStarted();
        const step = () => page.evaluate(() => window.game.tutorial.steps[window.game.tutorial.currentStep]?.id);
        const waitStep = (id) => expect.poll(step, { timeout: 10000 }).toBe(id);

        await page.locator('#help-btn').click();
        await page.locator('#help-start-tutorial').click();
        await waitStep('welcome');
        await page.locator('#tutorial-next-btn').click();
        await waitStep('hand');
        await page.locator('#tutorial-next-btn').click();
        await waitStep('play_march');
        await page.waitForTimeout(400);
        await card(page, 'March').click();
        await waitStep('sideways');

        // Tutorial sideways step, on the map.
        await openPreview(page, 'Promise');
        const look = await page.evaluate(() => {
            const m = document.querySelector('.mk-card-preview');
            const s = getComputedStyle(m);
            return { bg: s.backgroundImage + ' ' + s.backgroundColor, scroll: m.scrollHeight, client: m.clientHeight,
                text: m.innerText, focus: document.activeElement?.dataset?.effect || document.activeElement?.dataset?.action };
        });
        console.log('[window] sideways step:', JSON.stringify({ ...look, text: look.text.replace(/\s+/g, ' ') }));
        expect.soft(await sidewaysTypes(page)).toEqual(['movement']);
        await expect.soft(page.locator('.mk-card-preview [data-action="play"]')).toBeDisabled();
        await expect.soft(page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="movement"]')).toHaveClass(/is-primary/);
        expect.soft(look.focus).toBe('movement');
        expect.soft(look.bg, 'dark slate window').not.toContain('rgb(31, 41, 55)');
        expect.soft(look.scroll, 'window scrolls at 1280x720').toBeLessThanOrEqual(look.client + 2);
        expect.soft(EMOJI.test(look.text), `emoji in window: ${look.text}`).toBe(false);
        // A click on the disabled basic button does nothing.
        await page.locator('.mk-card-preview [data-action="play"]').click({ force: true });
        expect(await page.evaluate(() => window.game.hero.hand.some((c) => c.id === 'promise'))).toBe(true);
        await page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="movement"]').click();
        await waitStep('move');
        await expect(preview(page)).toHaveCount(0);

        // Turn 1 to the end, turn 2 into the fight.
        const clickHex = async (q, r) => { const p = await gf.getHexScreenPos(q, r); await page.mouse.click(p.x, p.y); };
        await clickHex(1, -1);
        await waitStep('end_turn');
        await page.locator('#action-bar-end-turn').click();
        await waitStep('play_stamina');
        await page.waitForTimeout(400);
        await card(page, 'Stamina').click();
        await waitStep('enter_fight');
        await clickHex(2, -2);
        await waitStep('block');

        // Block phase: only +1 block.
        await openPreview(page, 'Tranquility');
        expect.soft(await sidewaysTypes(page)).toEqual(['block']);
        await page.locator('.mk-card-preview [data-action="close"]').click();
        await expect(preview(page)).toHaveCount(0);
        await page.waitForTimeout(300);
        await card(page, 'Determination').click();
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatBlockTotal)).toBe(2);
        await page.locator('#execute-attack-btn').click();
        await waitStep('attack');

        // Attack phase: only +1 attack, and it counts.
        await openPreview(page, 'Tranquility');
        expect.soft(await sidewaysTypes(page)).toEqual(['attack']);
        await page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="attack"]').click();
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatAttackTotal)).toBe(1);

        expect(pageErrors).toEqual([]);
    });

    test('Tab walks through the hand and off it without playing a card', async ({ page }) => {
        await new GameFlow(page).ensureGameStarted();
        const handSize = () => page.evaluate(() => window.game.hero.hand.length);
        const before = await handSize();
        await page.locator('#hand-cards .mk-card[tabindex="0"]').first().focus();

        const seen = [];
        for (let i = 0; i < 8; i++) {
            await page.keyboard.press('Tab');
            seen.push(await page.evaluate(() => !!document.activeElement?.closest('#hand-cards')));
            if (!seen[seen.length - 1]) break;
        }
        // Focus left the hand (it used to stay stuck on the first card).
        expect(seen[seen.length - 1]).toBe(false);
        expect(await handSize()).toBe(before);
    });
});
