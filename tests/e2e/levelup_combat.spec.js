import { test, expect } from '@playwright/test';
import { GameFlow } from './utils/GameFlow.js';

/**
 * Level-up earned in combat must actually happen: killing an enemy for the
 * fame that crosses the threshold logs "Level 2 erreicht" - but the combat
 * path (CombatOrchestrator -> LevelUpManager -> SkillSelectionModal)
 * returned early in test environments and never presented the card choice
 * at all, so the hero stayed level 1 with no skill/card reward. The combat
 * path now uses the same modal as HeroController.gainFame
 * (ModalManager.showLevelUpModal), and the reward is granted.
 */
test.describe('Level-up from combat (real UI)', () => {
    test.setTimeout(120000);
    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        const gameFlow = new GameFlow(page);
        await gameFlow.ensureGameStarted();
    });

    test('kill crossing the fame threshold opens level-up and grants rewards', async ({ page }) => {
        const gf = new GameFlow(page);

        // Setup: fame 9 (1 below level 2), block+attack cards, weak enemy.
        await page.evaluate(() => {
            const g = window.game;
            const pool = [...(g.hero.deck || []), ...g.hero.hand];
            const byEffect = (key) => pool.find((c) => {
                const e = (() => { try { return c.getEffect ? c.getEffect(false) : c.basicEffect; } catch { return c.basicEffect; } })() || {};
                return e[key] > 0;
            });
            const block = byEffect('block');
            const attack = byEffect('attack');
            const rest = pool.filter((c) => c !== block && c !== attack).slice(0, 3);
            const chosen = [block, attack, ...rest].filter(Boolean);
            const removed = new Set(chosen);
            g.hero.hand = chosen;
            g.hero.deck = (g.hero.deck || []).filter((c) => !removed.has(c));
            g.hero.fame = 9;
            g.hero.level = 1;
            const enemy = g.enemyAI.generateEnemy('plains', 1);
            enemy.name = 'Fame Orc';
            enemy.position = { q: 0, r: -1 };
            enemy.armor = 1; enemy.health = 1; enemy.attack = 1; enemy.fame = 2;
            g.enemies.push(enemy);
            g.hero.position = { q: 0, r: 0 };
            g.hero.movementPoints = 5;
            g.renderHand();
            g.updateStats();
            g.enterMovementMode();
            g.render();
        });
        const before = await page.evaluate(() => ({
            level: window.game.hero.level,
            skills: window.game.hero.skills.length,
            totalCards: window.game.hero.hand.length + (window.game.hero.deck?.length || 0) + (window.game.hero.discard?.length || 0),
        }));

        const clickCardByEffect = async (key) => {
            const idx = await page.evaluate((k) => window.game.hero.hand.findIndex((c) => {
                const e = (() => { try { return c.getEffect ? c.getEffect(false) : c.basicEffect; } catch { return c.basicEffect; } })() || {};
                return e[k] > 0;
            }), key);
            expect(idx).toBeGreaterThanOrEqual(0);
            await page.locator('#hand-cards .card, #hand-cards .mk-card').nth(idx).click();
            await page.waitForTimeout(800);
            const basicBtn = page.locator('#play-basic-btn');
            if (await basicBtn.isVisible({ timeout: 800 }).catch(() => false)) {
                await basicBtn.click().catch(() => {});
                await page.waitForTimeout(500);
            }
        };

        // Move in (real canvas click), block, then attack to kill.
        const pos = await gf.getHexScreenPos(0, -1);
        await page.mouse.click(pos.x, pos.y);
        await expect.poll(async () => page.evaluate(() => window.game.combat?.phase), { timeout: 12000 }).toBe('block');

        await clickCardByEffect('block');
        await page.locator('#execute-attack-btn').click();
        await page.waitForTimeout(1000);
        const phaseAfterBlock = await page.evaluate(() => window.game.combat?.phase ?? null);
        if (phaseAfterBlock === 'damage') {
            await page.locator('#execute-attack-btn').click();
            await page.waitForTimeout(1000);
        }
        await clickCardByEffect('attack');
        await page.locator('#execute-attack-btn').click();
        await page.waitForTimeout(1500);
        for (let i = 0; i < 3; i++) {
            if (await page.evaluate(() => !window.game.combat)) break;
            if (await page.locator('#execute-attack-btn').isVisible({ timeout: 1200 }).catch(() => false)) {
                await page.locator('#execute-attack-btn').click();
            }
            await page.waitForTimeout(1000);
        }
        await expect.poll(async () => page.evaluate(() => !!window.game.combat), { timeout: 10000 }).toBe(false);

        // Level-up modal must appear and be completable by keyboard.
        const modal = page.locator('#level-up-modal');
        await expect(modal).toBeVisible({ timeout: 8000 });

        const skillBtn = page.locator('button.skill-choice').first();
        await skillBtn.focus();
        await page.keyboard.press('Enter');
        await expect(skillBtn).toHaveClass(/selected/);

        const cardEl = page.locator('.card-choice').first();
        await cardEl.focus();
        await page.keyboard.press('Enter');
        await expect(cardEl).toHaveClass(/selected/);

        const confirmBtn = page.locator('#confirm-level-up');
        await expect(confirmBtn).toBeEnabled();
        await confirmBtn.click();
        await page.waitForTimeout(1000);

        const after = await page.evaluate(() => ({
            level: window.game.hero.level,
            fame: window.game.hero.fame,
            skills: window.game.hero.skills.length,
            totalCards: window.game.hero.hand.length + (window.game.hero.deck?.length || 0) + (window.game.hero.discard?.length || 0),
            gameState: window.game.gameState,
        }));
        expect(after.level).toBe(before.level + 1);
        // 9 (setup) + 2 (enemy fame, awarded once) + 1 (First Blood) + 3
        // (Perfect Combat). COMBAT_ENDED now emits before the achievement
        // check, so all stats reflect this combat (enemiesDefeated used to
        // be direct-incremented for timeliness while combatsWon/
        // perfectCombats lagged one combat behind).
        expect(after.fame).toBe(15);
        expect(after.skills).toBe(before.skills + 1);
        expect(after.totalCards).toBe(before.totalCards + 1);
        expect(after.gameState).toBe('playing');
    });
});
