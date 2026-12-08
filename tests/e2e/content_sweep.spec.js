import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Content sweep (real selection clicks): every shipped hero and scenario
 * must actually start a game through the real selection UI with a clean,
 * fully-resolved starting deck/hand — the suite otherwise only ever
 * starts Goldyx in mines_freedom. Also buys a spell at a conquered mage
 * tower (mana + influence spend) through the real site modal.
 */
test.describe('content sweep: heroes, scenarios, spell buy', () => {
    test.setTimeout(180000);
    test.use({ viewport: { width: 1280, height: 720 } });

    const startGame = async (page, { scenario = 'mines_freedom', heroName = 'Goldyx' } = {}) => {
        // Fresh load auto-starts a default game; selection happens through
        // the header-menu new-game flow (same path as new_game_restart).
        const gf = new GameFlow(page);
        await gf.ensureGameStarted();
        await page.locator('#header-more-btn').click();
        await page.locator('#new-game-btn').click();
        await expect(page.locator('#scenario-selection-modal')).toBeVisible({ timeout: 5000 });
        await page.locator(`.scenario-card[data-scenario="${scenario}"]`).click();
        await expect(page.locator('#hero-selection-modal')).toBeVisible({ timeout: 5000 });
        await page.locator('.hero-card', { hasText: heroName }).locator('.select-hero-btn').click();
        await page.waitForFunction(() => window.game?.gameState === 'playing' && window.game?.hero, null, { timeout: 20000 });
    };

    const deckHealth = (page) => page.evaluate(() => {
        const h = window.game.hero;
        const piles = [...(h.deck || []), ...(h.hand || []), ...(h.discard || [])];
        return {
            unknown: piles.filter((c) => !c?.name || c.name === 'Unknown Card' || !c?.id).length,
            handSize: h.hand.length,
            armor: h.armor,
            handLimit: h.handLimit,
        };
    });

    const HEROES = [
        { name: 'Goldyx', armor: 2 },
        { name: 'Norowas', armor: 2 },
        { name: 'Arythea', armor: 2 },
        { name: 'Tovak', armor: 3 },
    ];
    for (const hero of HEROES) {
        test(`hero ${hero.name} starts the default scenario with a resolved deck`, async ({ page }) => {
            const pageErrors = [];
            page.on('pageerror', (e) => pageErrors.push(e.message));
            await startGame(page, { heroName: hero.name });
            const state = await page.evaluate(() => ({
                name: window.game.hero.name,
                scenarioId: window.game.scenarioManager.getCurrentScenario()?.id ?? null,
                logErrors: (document.querySelector('#game-log')?.innerText || '').match(/Fehler:|is not a function/g)?.length ?? 0,
            }));
            const deck = await deckHealth(page);
            console.log(`SWEEP hero ${hero.name}:`, JSON.stringify({ state, deck }));
            expect(pageErrors).toEqual([]);
            expect(state.name).toBe(hero.name);
            expect(state.scenarioId).toBe('mines_freedom');
            expect(state.logErrors).toBe(0);
            expect(deck.armor).toBe(hero.armor);
            expect(deck.handSize).toBe(deck.handLimit);
            expect(deck.unknown).toBe(0);
        });
    }

    const SCENARIOS = ['mines_freedom', 'druid_nights', 'dungeon_lords', 'labyrinth_rising', 'volkare_quest', 'volkare_return', 'volkare_legacy'];
    for (const scenarioId of SCENARIOS) {
        test(`scenario ${scenarioId} starts cleanly`, async ({ page }) => {
            const pageErrors = [];
            page.on('pageerror', (e) => pageErrors.push(e.message));
            await startGame(page, { scenario: scenarioId });
            const state = await page.evaluate(() => ({
                scenarioId: window.game.scenarioManager.getCurrentScenario()?.id ?? null,
                objectives: window.game.scenarioManager.getObjectivesText?.() ?? '',
                logErrors: (document.querySelector('#game-log')?.innerText || '').match(/Fehler:|is not a function/g)?.length ?? 0,
            }));
            const deck = await deckHealth(page);
            console.log(`SWEEP scenario ${scenarioId}:`, JSON.stringify({ state, deck }));
            expect(pageErrors).toEqual([]);
            expect(state.scenarioId).toBe(scenarioId);
            expect(state.objectives.length).toBeGreaterThan(0);
            expect(state.logErrors).toBe(0);
            expect(deck.unknown).toBe(0);
        });
    }

    test('mage tower: buying a spell spends mana/crystal and influence, spell lands in discard', async ({ page }) => {
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));
        await startGame(page, { scenario: 'mines_freedom', heroName: 'Goldyx' });

        await page.evaluate(() => {
            const g = window.game;
            const pos = g.hero.position;
            const hex = g.hexGrid.getHex(pos.q, pos.r);
            hex.site = { type: 'mage_tower', name: 'mage_tower', conquered: true, getIcon: () => '🗼', getName: () => 'mage_tower' };
            g.hero.influencePoints = 20;
            for (const c of ['red', 'green', 'blue', 'white', 'gold', 'black']) {
                try { g.hero.addMana(c); } catch { /* already present */ }
                g.hero.crystals[c] = (g.hero.crystals[c] || 0) + 1;
            }
            g.updateStats();
            g.actionBarManager?.render();
        });
        const before = await page.evaluate(() => ({
            influence: window.game.hero.influencePoints,
            discard: window.game.hero.discard.length,
            manaTotal: window.game.hero.getManaInventory().length
                + Object.values(window.game.hero.crystals || {}).reduce((a, b) => a + (b || 0), 0),
        }));

        await page.locator('[data-action-id="visit"]').click({ timeout: 8000 });
        await expect(page.locator('#site-modal')).toBeVisible();
        // First enabled spell shop-item under "Zauber lernen".
        const spellItem = page.locator('#site-options .shop-item').first();
        await expect(spellItem).toBeVisible();
        await spellItem.click();
        await page.waitForTimeout(800);
        const probe = await page.evaluate(() => ({
            influence: window.game.hero.influencePoints,
            discard: window.game.hero.discard.map((c) => c.name),
            crystals: window.game.hero.crystals,
            manaInv: window.game.hero.getManaInventory(),
            modalOpen: getComputedStyle(document.getElementById('site-modal')).display !== 'none',
            logTail: (document.querySelector('#game-log')?.innerText || '').slice(-300),
        }));
        console.log('SWEEP spell buy probe:', JSON.stringify(probe));

        await expect.poll(() => page.evaluate(() => window.game.hero.discard.length), { timeout: 5000 })
            .toBe(before.discard + 1);
        const after = await page.evaluate(() => ({
            influence: window.game.hero.influencePoints,
            manaTotal: window.game.hero.getManaInventory().length
                + Object.values(window.game.hero.crystals || {}).reduce((a, b) => a + (b || 0), 0),
            discardNames: window.game.hero.discard.map((c) => c.name),
        }));
        console.log('SWEEP spell buy:', JSON.stringify({ before, after }));
        expect(pageErrors).toEqual([]);
        expect(after.influence).toBe(before.influence - 7); // influenceCost(7) at reputation 0
        expect(after.manaTotal).toBe(before.manaTotal - 1); // one mana token or crystal spent
    });
});
