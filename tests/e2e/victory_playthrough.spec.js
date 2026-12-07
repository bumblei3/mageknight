import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Full victory playthrough with real input only.
 *
 * mines_freedom requires conquering 2 mines + 1 keep. Setup (allowed per
 * the combat-spec recipes) attaches the three sites to explored start-tile
 * hexes with a weak guard each and gives the hero a deterministic Rage
 * hand; everything after that is real input: canvas clicks to move into
 * combat, card clicks to play Rage upright, action-bar clicks to execute
 * and finish. The victory overlay must appear from the real onCombatEnd
 * path — with live session stats (3 defeated) — and "Nächstes Szenario"
 * must start the following scenario.
 */
test.describe('victory playthrough (real input)', () => {
    test.setTimeout(240000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    async function dismissLevelUpIfOpen(page) {
        const modal = page.locator('#level-up-modal');
        // Chained level-ups (confirm -> next threshold already met) and
        // discovery fame on entering a hex can (re)show the modal at any
        // point — loop until it stays hidden.
        for (let i = 0; i < 3; i++) {
            const shown = await modal.waitFor({ state: 'visible', timeout: i === 0 ? 2500 : 800 })
                .then(() => true).catch(() => false);
            if (!shown) return;
            await page.locator('#level-up-modal .skill-choice').first().click();
            await page.locator('#level-up-modal .card-choice').first().click();
            await page.locator('#confirm-level-up').click();
            await expect(modal).toBeHidden({ timeout: 5000 });
        }
    }

    async function fightSite(page, gf, siteType, siteName, { primeLevelUp = false } = {}) {
        // A level-up modal from the previous fight covers the board until
        // the player actually picks skill + card and confirms (real clicks).
        await dismissLevelUpIfOpen(page);
        const target = await page.evaluate(({ siteType, siteName, primeLevelUp }) => {
            const game = window.game;
            window.__usedSites = window.__usedSites || [];
            const hex = [...game.hexGrid.logic.hexes.values()]
                .find((h) => !(h.q === 0 && h.r === 0) && !h.site && !window.__usedSites.includes(`${h.q},${h.r}`));
            window.__usedSites.push(`${hex.q},${hex.r}`);
            hex.site = { type: siteType, conquered: false, getName: () => siteName };
            hex.revealed = true;

            const rage = [...game.hero.hand, ...(game.hero.deck || []), ...(game.hero.discard || [])]
                .find((c) => c.name === 'Rage') || game.hero.hand[0];
            game.hero.hand = [rage];

            const enemy = game.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Victory Orc';
            enemy.position = { q: hex.q, r: hex.r };
            enemy.armor = 0; enemy.health = 2; enemy.attack = 0;
            game.enemies.push(enemy);

            const from = game.hexGrid.getNeighbors(hex.q, hex.r)
                .map((n) => ({ q: n.q, r: n.r }))
                .find((n) => game.hexGrid.getHex(n.q, n.r)?.revealed) || { q: 0, r: 0 };
            game.hero.position = { ...from };
            game.hero.displayPosition = { ...from };
            game.hero.movementPoints = 99;
            if (primeLevelUp) {
                // Deterministic level-up on the winning kill: fame one
                // below the next level threshold (hero.gainFame compares
                // cumulative fame against LEVEL_TABLE).
                const thresholds = { 1: 10, 2: 30, 3: 60, 4: 100 };
                const next = thresholds[game.hero.level];
                if (next) game.hero.fame = next - 1;
            } else {
                // Keep incidental kills below the level threshold so no
                // level-up modal interrupts fights 1-2.
                game.hero.fame = -100;
            }
            game.renderHand();
            game.enterMovementMode();
            game.render();
            return { q: hex.q, r: hex.r };
        }, { siteType, siteName, primeLevelUp });

        const pos = await gf.getHexScreenPos(target.q, target.r);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('block');
        // Entering the hex can grant discovery fame and pop the level-up
        // modal over the action bar — dismiss it (real clicks) first.
        await dismissLevelUpIfOpen(page);
        // Block phase waits for the player; with 0 enemy attack the damage
        // phase then auto-resolves straight into Attack.
        await page.locator('[data-action-id="combat-block-done"]').click();
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 10000 }).toBe('attack');

        await page.locator('#hand-cards .mk-card', { hasText: 'Rage' }).first().click();
        await page.waitForTimeout(800);
        const attackTotal = await page.evaluate(() => window.game.combatOrchestrator.combatAttackTotal);
        expect(attackTotal).toBeGreaterThan(0);

        await page.locator('[data-action-id="combat-attack"]').click();
        // Killing the last enemy ends combat via onCombatEnd (combat=null);
        // otherwise the complete-phase end button finishes it.
        const endedDirectly = await page.waitForFunction(
            () => window.game.combat === null, null, { timeout: 4000 },
        ).then(() => true).catch(() => false);
        if (!endedDirectly) {
            const endBtn = page.locator('[data-action-id="combat-end"]');
            await endBtn.waitFor({ state: 'visible', timeout: 5000 });
            await endBtn.click();
        }
        await expect.poll(async () => page.evaluate(() => window.game.combat), { timeout: 10000 }).toBeNull();

        const conquered = await page.evaluate((name) =>
            [...window.game.hexGrid.logic.hexes.values()].find((h) => h.site?.getName?.() === name)?.site?.conquered,
            siteName);
        expect(conquered).toBe(true);
    }

    test('conquer 2 mines + 1 keep: victory overlay with live stats, next scenario starts', async ({ page }) => {
        const gf = new GameFlow(page);
        const scenarioBefore = await page.evaluate(() => window.game.scenarioManager.getCurrentScenario().id);
        expect(scenarioBefore).toBe('mines_freedom');

        await fightSite(page, gf, 'mine', 'Testmine A');
        await fightSite(page, gf, 'mine', 'Testmine B');
        // Winning kill also levels up: the level-up modal opens beneath the
        // victory overlay (later setTimeout) — dismissal must not be needed
        // to proceed, and it must not hang over the next scenario.
        await fightSite(page, gf, 'keep', 'Testkeep', { primeLevelUp: true });

        const overlay = page.locator('#game-over-victory-modal');
        await expect(overlay).toBeVisible({ timeout: 8000 });
        const stats = await page.evaluate(() =>
            document.getElementById('game-over-victory-stats')?.textContent || '');
        // Live session stats: exactly the 3 kills/sites from this playthrough
        // (guards the former double-count and the missing sitesConquered key;
        // heroes have no HP pool in this game — wounds/fame instead).
        expect(stats).toContain('Feinde besiegt: 3');
        expect(stats).toContain('Orte erobert: 3');
        expect(stats).not.toContain('HP:');

        await page.locator('#game-over-next-btn').click();
        await expect(overlay).toBeHidden({ timeout: 5000 });
        await expect.poll(async () => page.evaluate(() => window.game.scenarioManager.getCurrentScenario().id),
            { timeout: 8000 }).toBe('mining_expedition');
        // Regression: the pending level-up modal from the winning kill must
        // not hang over the new game (startNewGame hides it).
        await expect(page.locator('#level-up-modal')).toBeHidden({ timeout: 5000 });
    });
});
