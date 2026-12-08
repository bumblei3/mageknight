import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Site actions sweep (real input): drive the visible action-bar visit
 * button ([data-action-id="visit"]) for the site types the old sites.spec
 * only touched conditionally (legacy #visit-btn + evaluate clicks), and
 * exercise one non-combat action per type with concrete before/after
 * assertions: city heal + elite recruit, mage-tower artifact, magic-glade
 * channel (conquered), den spoils (conquered, incl. level-up from spoils
 * fame), dungeon attack starts combat.
 *
 * Setup attaches the site to the hero hex (same pattern as sites.spec);
 * every subsequent interaction is a real locator click.
 */
test.describe('site actions (real visit clicks)', () => {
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

    const setupSite = (page, cfg) => page.evaluate((c) => {
        const g = window.game;
        const pos = g.hero.position;
        const hex = g.hexGrid.getHex(pos.q, pos.r);
        hex.site = {
            type: c.type,
            name: c.type,
            conquered: !!c.conquered,
            getIcon: () => '🏘️',
            getName: () => c.type,
        };
        for (let i = 0; i < (c.wounds || 0); i++) g.hero.wounds.push({ id: `wound_test_${i}` });
        if (c.influence != null) g.hero.influencePoints = c.influence;
        if (c.fame != null) g.hero.fame = c.fame;
        if (c.mp != null) g.hero.movementPoints = c.mp;
        g.updateStats();
        g.actionBarManager?.render();
    }, cfg);

    const visit = async (page) => {
        await page.locator('[data-action-id="visit"]').click({ timeout: 8000 });
        await expect(page.locator('#site-modal')).toBeVisible();
    };

    const heroState = (page) => page.evaluate(() => ({
        wounds: window.game.hero.wounds.length,
        influence: window.game.hero.influencePoints,
        fame: window.game.hero.fame,
        level: window.game.hero.level,
        mp: window.game.hero.movementPoints,
        units: window.game.hero.units.length,
        discard: window.game.hero.discard.length,
        mana: window.game.hero.getManaInventory().length,
        artifactClaimed: window.game.hexGrid.getHex(window.game.hero.position.q, window.game.hero.position.r)?.site?.artifactClaimed === true,
    }));

    test('city: heal spends influence and closes the modal', async ({ page }) => {
        await setupSite(page, { type: 'city', wounds: 2, influence: 20 });
        await visit(page);
        await page.locator('.site-primary-btn', { hasText: 'Heilen' }).click();
        await expect.poll(async () => (await heroState(page)).wounds, { timeout: 5000 }).toBe(1);
        const s = await heroState(page);
        console.log('CITY heal:', JSON.stringify(s));
        expect(s.influence).toBe(16); // influenceCost(4) at reputation 0
        await expect(page.locator('#site-modal')).toBeHidden();
    });

    test('city: elite recruit adds a unit and spends influence', async ({ page }) => {
        await setupSite(page, { type: 'city', influence: 30 });
        await visit(page);
        const before = await heroState(page);
        await page.locator('#site-options .shop-item').first().click();
        await expect.poll(async () => (await heroState(page)).units, { timeout: 5000 }).toBe(before.units + 1);
        const s = await heroState(page);
        console.log('CITY recruit:', JSON.stringify({ before, after: s }));
        expect(s.influence).toBeLessThan(before.influence);
    });

    test('mage tower (conquered): claiming the artifact fills the discard once', async ({ page }) => {
        await setupSite(page, { type: 'mage_tower', conquered: true });
        await visit(page);
        const before = await heroState(page);
        await page.locator('.site-primary-btn', { hasText: 'Artefakt suchen' }).click();
        await expect.poll(async () => (await heroState(page)).discard, { timeout: 5000 }).toBe(before.discard + 1);
        const s = await heroState(page);
        console.log('MAGE artifact:', JSON.stringify(s));
        expect(s.artifactClaimed).toBe(true);
    });

    test('magic glade (conquered): channeling mana costs 1 MP and grants a mana token', async ({ page }) => {
        await setupSite(page, { type: 'magic_glade', conquered: true, mp: 3 });
        await visit(page);
        const before = await heroState(page);
        await page.locator('.site-primary-btn', { hasText: 'Mana kanalisieren' }).click();
        await expect.poll(async () => (await heroState(page)).mp, { timeout: 5000 }).toBe(before.mp - 1);
        const s = await heroState(page);
        console.log('GLADE channel:', JSON.stringify({ before, after: s }));
        expect(s.mana).toBe(before.mana + 1);
    });

    test('den (conquered): spoils grant fame/influence/MP and trigger the level-up modal', async ({ page }) => {
        // Hero level 1, next threshold is 10 fame: 8 + 2 spoils fame crosses it.
        await setupSite(page, { type: 'den', conquered: true, fame: 8, influence: 7, mp: 3 });
        await visit(page);
        await page.locator('.site-primary-btn', { hasText: 'Beute sichern' }).click();
        await expect.poll(async () => (await heroState(page)).fame, { timeout: 5000 }).toBe(10);
        const s = await heroState(page);
        console.log('DEN spoils:', JSON.stringify(s));
        expect(s.influence).toBe(10);
        expect(s.mp).toBe(2);
        // Crossing the threshold must present the level-up modal (the
        // combat/achievement fame paths capture the gainFame result and
        // route it to LevelUpManager; spoils must do the same).
        await expect.poll(
            () => page.evaluate(() => getComputedStyle(document.getElementById('level-up-modal')).display !== 'none'),
            { timeout: 5000 },
        ).toBe(true);
    });

    test('dungeon: exploring via the modal option starts combat', async ({ page }) => {
        await setupSite(page, { type: 'dungeon', mp: 5 });
        await visit(page);
        await page.locator('.site-primary-btn', { hasText: 'Verlies erkunden' }).click();
        await expect(page.locator('#site-modal')).toBeHidden();
        await expect.poll(
            () => page.evaluate(() => window.game.combat?.phase ?? null),
            { timeout: 10000 },
        ).toBeTruthy();
    });
});
