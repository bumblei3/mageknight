import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Artifact equipping (real clicks): the Hero-side equip system
 * (equipArtifact/unequip/useArtifactStrongEffect + getState/loadState
 * persistence) existed with zero callers and no UI — clicking an artifact
 * card just played it as a normal card and discarded it.
 *
 * Expected after the fix:
 *  - clicking an artifact card out of combat equips it (passive effects
 *    applied, card leaves the hand, hero-panel slot shows it)
 *  - "Stark wirken" consumes the artifact to the discard pile with the
 *    strong effect applied (no equip->strong->re-equip loop)
 *  - "Ablegen" returns it to the hand and removes the passives
 *  - equipping a second artifact swaps (old one returns to hand)
 *  - save/load roundtrip restores the equipped artifact exactly once
 *    (saved stats already include the passives — no double application)
 */
test.describe('artifact equipping (real clicks)', () => {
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

    const BANNER = {
        id: 'banner_of_glory', name: 'Banner of Glory', type: 'artifact', color: 'gold',
        basicEffect: { type: 'influence', value: 3 }, advancedEffect: { type: 'influence', value: 6 },
    };
    const BOOTS = {
        id: 'boots_of_flight', name: 'Boots of Flight', type: 'artifact', color: 'gold',
        basicEffect: { type: 'move', value: 4 }, advancedEffect: { type: 'move', value: 8 },
    };

    const giveArtifacts = (page, defs) => page.evaluate((ds) => {
        const g = window.game;
        const CardCls = g.hero.hand[0].constructor;
        for (const def of ds) g.hero.hand.push(new CardCls(structuredClone(def)));
        g.hero.influencePoints = 10;
        g.renderHand();
        g.updateStats();
        return {
            hand: g.hero.hand.length,
            influence: g.hero.influencePoints,
            mp: g.hero.movementPoints,
        };
    }, defs);

    const heroState = (page) => page.evaluate(() => ({
        equipped: window.game.hero.equippedArtifact?.name ?? null,
        hand: window.game.hero.hand.length,
        handNames: window.game.hero.hand.map((c) => c.name),
        discardNames: window.game.hero.discard.map((c) => c.name),
        influence: window.game.hero.influencePoints,
        mp: window.game.hero.movementPoints,
    }));

    const clickCard = (page, name) =>
        page.locator('#hand-cards .mk-card', { hasText: name }).first().click({ timeout: 8000 });

    test('clicking an artifact equips it: passives apply, slot shows, discard untouched', async ({ page }) => {
        const before = await giveArtifacts(page, [BANNER]);
        await clickCard(page, 'Banner of Glory');
        await expect.poll(async () => (await heroState(page)).equipped, { timeout: 5000 }).toBe('Banner of Glory');
        const s = await heroState(page);
        console.log('ARTIFACT equip:', JSON.stringify({ before, after: s }));
        expect(s.hand).toBe(before.hand - 1);
        expect(s.influence).toBe(before.influence + 3);
        expect(s.discardNames).not.toContain('Banner of Glory');
        await expect(page.locator('#equipped-artifact')).toBeVisible();
        await expect(page.locator('#equipped-artifact-name')).toContainText('Banner of Glory');
    });

    test('strong effect consumes the artifact to discard (no re-equip loop)', async ({ page }) => {
        const before = await giveArtifacts(page, [BANNER]);
        await clickCard(page, 'Banner of Glory');
        await expect.poll(async () => (await heroState(page)).equipped).toBe('Banner of Glory');
        await page.locator('#artifact-strong-btn').click();
        await expect.poll(async () => (await heroState(page)).equipped, { timeout: 5000 }).toBeNull();
        const s = await heroState(page);
        console.log('ARTIFACT strong:', JSON.stringify({ before, after: s }));
        // basic +3 removed on unequip, strong +6 applied: baseline+6
        expect(s.influence).toBe(before.influence + 6);
        expect(s.discardNames).toContain('Banner of Glory');
        expect(s.handNames).not.toContain('Banner of Glory');
        await expect(page.locator('#equipped-artifact')).toBeHidden();
    });

    test('unequip returns the artifact to hand and removes passives; equipping another swaps', async ({ page }) => {
        const before = await giveArtifacts(page, [BANNER, BOOTS]);
        await clickCard(page, 'Banner of Glory');
        await expect.poll(async () => (await heroState(page)).equipped).toBe('Banner of Glory');
        await page.locator('#artifact-unequip-btn').click();
        await expect.poll(async () => (await heroState(page)).equipped, { timeout: 5000 }).toBeNull();
        let s = await heroState(page);
        expect(s.influence).toBe(before.influence);
        expect(s.handNames).toContain('Banner of Glory');

        await clickCard(page, 'Banner of Glory');
        await expect.poll(async () => (await heroState(page)).equipped).toBe('Banner of Glory');
        await clickCard(page, 'Boots of Flight');
        await expect.poll(async () => (await heroState(page)).equipped).toBe('Boots of Flight');
        s = await heroState(page);
        console.log('ARTIFACT swap:', JSON.stringify({ before, after: s }));
        expect(s.handNames).toContain('Banner of Glory');
        expect(s.influence).toBe(before.influence); // banner passive removed
        expect(s.mp).toBe(before.mp + 4); // boots move passive
    });

    test('save/load roundtrip restores the equipped artifact without double-counting passives', async ({ page }) => {
        const before = await giveArtifacts(page, [BANNER]);
        await clickCard(page, 'Banner of Glory');
        await expect.poll(async () => (await heroState(page)).equipped).toBe('Banner of Glory');
        const equippedInfluence = (await heroState(page)).influence;
        expect(equippedInfluence).toBe(before.influence + 3);

        await page.keyboard.press('Control+s');
        await expect(page.locator('.save-load-modal-overlay.active')).toBeVisible();
        await page.locator('.save-slot .action-btn').first().click();
        await expect(page.locator('.save-load-modal-overlay.active')).toBeHidden({ timeout: 5000 });

        await page.reload();
        await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 15000 });
        await new GameFlow(page).ensureGameStarted();
        await page.locator('#header-more-btn').click();
        await page.locator('#load-btn').click();
        await expect(page.locator('.save-load-modal-overlay.active')).toBeVisible();
        await page.locator('.save-slot .action-btn').first().click();
        await page.waitForFunction(() => window.game?.hero?.equippedArtifact?.name === 'Banner of Glory', null, { timeout: 10000 });
        const s = await heroState(page);
        console.log('ARTIFACT roundtrip:', JSON.stringify(s));
        expect(s.influence).toBe(equippedInfluence);
    });
});
