import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Volkare end conditions (real input: six real end-turn clicks advance the
 * round -> TIME_CHANGED -> Volkare moves, per game.ts listener).
 *
 * 1) Portal arrival: Volkare reaching his target hex must end the game
 *    with the defeat overlay. Pre-fix checkWinCondition only logged
 *    "GAME OVER!" (comment: "Trigger Game Over Modal/State here") and the
 *    game continued forever.
 * 2) Hero catch: Volkare stepping onto the hero hex emitted
 *    HERO_VOLKARE_COMBAT with zero listeners anywhere — no combat ever
 *    started. Post-fix the listener initiates combat against Volkare.
 *
 * Setup only stages Volkare adjacent to the target/hero (plus cloning the
 * target hex into the explored map when the start tile does not reach it);
 * the march itself is driven by real end-turn clicks.
 */
test.describe('volkare end conditions (real end-turn clicks)', () => {
    test.setTimeout(180000);
    test.use({ viewport: { width: 1280, height: 720 } });

    let pageErrors;
    test.beforeEach(async ({ page }) => {
        pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        await new GameFlow(page).ensureGameStarted();
    });
    test.afterEach(() => {
        expect(pageErrors).toEqual([]);
    });

    const stageVolkare = (page, mode) => page.evaluate((m) => {
        const g = window.game;
        const grid = g.hexGrid;
        const ensureHex = (q, r) => {
            if (!grid.hasHex(q, r)) {
                const src = [...grid.hexes.values()][0];
                grid.hexes.set(grid.getHexKey(q, r), { ...src, q, r, terrain: 'plains', revealed: true });
            }
        };
        const heroPos = g.hero.position;
        if (m === 'portal') {
            ensureHex(2, 0);
            const nbrs = grid.getNeighbors(2, 0).filter((n) => !(n.q === heroPos.q && n.r === heroPos.r));
            const start = nbrs.find((n) => grid.hasHex(n.q, n.r)) || nbrs[0];
            ensureHex(start.q, start.r);
            g.volkare.position = { q: start.q, r: start.r };
            g.volkare.target = { q: 2, r: 0 };
        } else {
            // Target is the hex BEYOND the hero, so the march steps onto
            // the hero first (catch branch) without reaching the portal.
            const nbrs = grid.getNeighbors(heroPos.q, heroPos.r);
            const start = nbrs.find((n) => grid.hasHex(n.q, n.r)) || nbrs[0];
            ensureHex(start.q, start.r);
            const beyond = { q: heroPos.q - (start.q - heroPos.q), r: heroPos.r - (start.r - heroPos.r) };
            ensureHex(beyond.q, beyond.r);
            g.volkare.position = { q: start.q, r: start.r };
            g.volkare.target = beyond;
        }
        g.volkare.isActive = true;
        return {
            volkare: { pos: g.volkare.position, target: g.volkare.target },
            hero: { q: heroPos.q, r: heroPos.r },
        };
    }, mode);

    const endTurns = async (page, n) => {
        for (let i = 0; i < n; i++) {
            await page.locator('#action-bar-end-turn').click({ timeout: 8000 });
            await page.waitForTimeout(800);
        }
    };

    test('portal arrival shows the defeat overlay', async ({ page }) => {
        const staged = await stageVolkare(page, 'portal');
        console.log('VOLKARE portal staged:', JSON.stringify(staged));
        await endTurns(page, 6);
        await expect(page.locator('#game-log')).toContainText('Portal');
        await expect(page.locator('#game-over-defeat-modal.active')).toBeVisible({ timeout: 10000 });
    });

    test('catching the hero starts combat against Volkare', async ({ page }) => {
        const staged = await stageVolkare(page, 'catch');
        console.log('VOLKARE catch staged:', JSON.stringify(staged));
        await endTurns(page, 6);
        await expect.poll(
            () => page.evaluate(() => window.game.combat?.phase ?? null),
            { timeout: 10000 },
        ).toBeTruthy();
        const enemyName = await page.evaluate(() => window.game.combat?.enemy?.name ?? window.game.combat?.enemies?.[0]?.name ?? null);
        console.log('VOLKARE combat enemy:', enemyName);
        expect(enemyName).toContain('Volkare');
    });
});
