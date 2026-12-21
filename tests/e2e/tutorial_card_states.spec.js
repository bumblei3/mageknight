import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * What the player sees at three tutorial moments, with real input only:
 *
 * 1. Step "Deine Karten" explains the card colours (green = move, red =
 *    attack, blue = block) — the hand must show those colours, not five
 *    grey locked cards.
 * 2. Walking into the orc's hex is the step's goal; the hero stands on
 *    the orc hex for a moment before the fight starts (move animation).
 *    The "Das war ein anderer Zug …" warning must not flash in that gap.
 * 3. After "Block beenden" the attack step says "Klicke auf Rage" — Rage
 *    must be shown as the recommended attack card, not still dimmed with
 *    the block phase's "diese Karte blockt nicht".
 */
test.describe('tutorial card states (real input)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test('colours visible, no false off-track flash, Rage live in attack', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        const gf = new GameFlow(page);
        await gf.ensureGameStarted();

        const card = (name) => page.locator('#hand-cards .mk-card[data-index]', { hasText: name }).first();
        const step = () => page.evaluate(() => window.game.tutorial.steps[window.game.tutorial.currentStep]?.id);
        const waitStep = (id) => expect.poll(step, { timeout: 10000 }).toBe(id);
        const settle = () => page.waitForTimeout(500);
        const clickHex = async (q, r) => {
            const pos = await gf.getHexScreenPos(q, r);
            await page.mouse.click(pos.x, pos.y);
        };
        const cardLooks = () => page.evaluate(() => [...document.querySelectorAll('#hand-cards .mk-card[data-index]')]
            .map((el) => {
                const s = getComputedStyle(el);
                return { name: el.querySelector('.mk-card__name')?.textContent?.trim() || el.textContent.trim().slice(0, 14),
                    opacity: Number(s.opacity), filter: s.filter, cls: el.className };
            }));

        await page.locator('#help-btn').click();
        await page.locator('#help-start-tutorial').click();
        await waitStep('welcome');
        await page.locator('#tutorial-next-btn').click();

        // 1. Colour legend step: every card shown in full colour.
        await waitStep('hand');
        await settle();
        const looks = await cardLooks();
        console.log('[cards] hand step:', JSON.stringify(looks.map((l) => [l.name, l.opacity, l.filter])));
        expect(looks).toHaveLength(5);
        for (const l of looks) {
            expect.soft(l.opacity, `${l.name} opacity`).toBeGreaterThan(0.9);
            // grayscale(0) is a finished deal-in animation frame: no effect.
            const grey = Number((/grayscale\(([\d.]+)\)/.exec(l.filter) || [0, 0])[1]);
            expect.soft(grey, `${l.name} filter ${l.filter}`).toBeLessThan(0.1);
        }
        // Still read-only: a click does not play the card.
        await card('March').click();
        expect(await page.evaluate(() => window.game.hero.movementPoints)).toBe(0);
        await page.locator('#tutorial-next-btn').click();

        // Turn 1 as the tutorial asks.
        await waitStep('play_march');
        await settle();
        await card('March').click();
        await waitStep('sideways');
        await settle();
        await card('Promise').click({ button: 'right' });
        await page.locator('.mk-card-preview [data-action="play-sideways"][data-effect="movement"]').click();
        await waitStep('move');
        await clickHex(1, -1);
        await waitStep('end_turn');
        await page.locator('#action-bar-end-turn').click();

        // Turn 2: Stamina, then into the orc hex.
        await waitStep('play_stamina');
        await settle();
        await card('Stamina').click();
        await waitStep('enter_fight');

        // 2. Sample the off-track warning from the click until the fight runs.
        await page.evaluate(() => {
            window.__offTrackSeen = [];
            window.__offTrackTimer = setInterval(() => {
                const box = document.getElementById('tutorial-offtrack');
                const shown = !!box && box.style.display === 'block';
                if (shown) window.__offTrackSeen.push({
                    pos: { ...window.game.hero.position }, phase: window.game.combat?.phase ?? null });
            }, 30);
        });
        await clickHex(2, -2);
        await expect.poll(() => page.evaluate(() => window.game.combat?.phase ?? null), { timeout: 10000 }).toBe('block');
        await waitStep('block');
        const seen = await page.evaluate(() => { clearInterval(window.__offTrackTimer); return window.__offTrackSeen; });
        console.log('[cards] off-track samples while entering the fight:', JSON.stringify(seen.slice(0, 3)), seen.length);
        expect.soft(seen, 'off-track warning flashed while walking into the fight').toEqual([]);

        // 3. Block, then the attack step's card must be live.
        await settle();
        await card('Determination').click();
        await expect.poll(() => page.evaluate(() => window.game.combatOrchestrator.combatBlockTotal)).toBe(2);
        await page.locator('#execute-attack-btn').click();
        await waitStep('attack');
        await settle();
        const rage = (await cardLooks()).find((l) => l.name.includes('Rage'));
        console.log('[cards] attack step Rage:', JSON.stringify(rage));
        expect.soft(rage.cls).toContain('mk-card--relevant');
        expect.soft(rage.cls).not.toContain('mk-card--dimmed');
        expect.soft(rage.opacity).toBeGreaterThan(0.9);

        expect(pageErrors).toEqual([]);
    });
});
