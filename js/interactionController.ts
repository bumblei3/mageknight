import { logger } from './logger';
import { isCombatOnlyEffect } from './card/combatOnly';
import { tutorialBlocksCard, tutorialLockMessage } from './tutorial/cardLock';
import { t } from './i18n/index';
import { MageKnightGame } from './game';
import { HexData } from './hexgrid/HexGridLogic';
import { Card } from './card/CardFactory';
import { Enemy } from './enemy';

export class InteractionController {
    private game: MageKnightGame;
    private cachedRect: DOMRect | null;
    private updateRectBound: () => void;
    private initTimeout: any;

    constructor(game: MageKnightGame) {
        this.game = game;
        this.cachedRect = null;
        this.initTimeout = null;

        // Cache rect on resize/scroll to avoid layout thrashing on every frame
        this.updateRectBound = this.updateRect.bind(this);
        if (typeof window !== 'undefined') {
            window.addEventListener('resize', this.updateRectBound);
            window.addEventListener('scroll', this.updateRectBound);
            // Initial cache
            this.initTimeout = setTimeout(this.updateRectBound, 100);
        }
    }

    destroy(): void {
        if (this.initTimeout) clearTimeout(this.initTimeout);
        if (typeof window !== 'undefined') {
            window.removeEventListener('resize', this.updateRectBound);
            window.removeEventListener('scroll', this.updateRectBound);
        }
    }

    updateRect(): void {
        if (this.game && this.game.canvas) {
            this.cachedRect = this.game.canvas.getBoundingClientRect();
        }
    }

    handleCanvasClick(e: MouseEvent): void {
        const rect = this.game.canvas.getBoundingClientRect();

        // Scale coordinates to internal canvas resolution
        const scaleX = this.game.canvas.width / rect.width;
        const scaleY = this.game.canvas.height / rect.height;

        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;

        const hex = this.game.hexGrid.pixelToAxial(x, y);
        if (!hex) {
            logger.warn(`Could not resolve hex at screen: ${x},${y}`);
            return;
        }

        logger.debug(`Grid clicked at screen: ${x},${y} -> grid: ${hex.q},${hex.r}`);

        // Check if hex exists
        if (!this.game.hexGrid.hasHex(hex.q, hex.r)) {
            logger.verbose(`Click outside grid at ${hex.q},${hex.r}`);
            return;
        }

        // A hidden hex: explore it (from next to it, for movement).
        if (this.game.hexGrid.getHex(hex.q, hex.r)?.revealed === false) {
            this.game.explore?.(hex.q, hex.r);
            return;
        }

        // Always show selection feedback
        this.selectHex(hex.q, hex.r);

        if (this.game.movementMode) {
            logger.info(`Attempting move to ${hex.q},${hex.r}`);
            this.game.moveHero(hex.q, hex.r);
        } else if (!this.game.combat) {
            this.explainNoMovement(hex.q, hex.r);
        }
    }

    /** A click on a neighbour without movement used to do nothing: say why. */
    private explainNoMovement(q: number, r: number): void {
        const pos = this.game.hero?.position;
        if (!pos || this.game.hexGrid.distance(pos.q, pos.r, q, r) !== 1) return;
        const isDay = !this.game.timeManager?.isNight?.();
        const cost = this.game.hexGrid.getMovementCost(q, r, !isDay, false);
        if (!(cost > 0) || cost >= 999) return;
        // In the guided tutorial say what is due now, not "play any card".
        const due = tutorialLockMessage(this.game);
        const text = due ? `${t('move.needMovementShort', { cost })} ${due}` : t('move.needMovement', { cost });
        this.game.showToast?.(text, 'info');
    }

    handleMouseMove(e: MouseEvent): void {
        this.handleCanvasMouseMove(e);
    }

    handleCanvasMouseMove(e: MouseEvent): void {
        if (!this.game.hexGrid || !this.game.ui.tooltipManager) return;

        if (!this.cachedRect) this.updateRect();
        const rect = this.cachedRect || this.game.canvas.getBoundingClientRect();

        // Scale coordinates to internal canvas resolution (CRITICAL FIX)
        const scaleX = this.game.canvas.width / rect.width;
        const scaleY = this.game.canvas.height / rect.height;

        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;

        const axial = this.game.hexGrid?.pixelToAxial(x, y);
        if (!axial) {
            this.game.ui.tooltipManager?.hideTooltip();
            return;
        }

        const hex = this.game.hexGrid.getHex(axial.q, axial.r);

        if (hex && hex.revealed) {
            // Priority: Enemy > Site > Terrain
            const enemy = this.game.enemies.find(e =>
                !e.isDefeated() &&
                e.position &&
                e.position.q === axial.q &&
                e.position.r === axial.r
            );

            // Calculate screen position for tooltip (Map back from internal to screen pixels)
            const hexCenter = this.game.hexGrid.axialToPixel(axial.q, axial.r);
            const screenX = rect.left + (hexCenter.x / scaleX);
            const screenY = rect.top + (hexCenter.y / scaleY);

            const fakeElement = {
                getBoundingClientRect: () => ({
                    left: screenX,
                    top: screenY,
                    right: screenX,
                    bottom: screenY,
                    width: 0,
                    height: 0,
                    x: screenX,
                    y: screenY,
                    toJSON: () => { }
                } as DOMRect)
            } as HTMLElement;

            if (enemy) {
                const content = this.game.ui.tooltipManager.createEnemyTooltipHTML(enemy);
                this.game.ui.tooltipManager.showTooltip(fakeElement, content);
            } else if (hex.site) {
                const content = this.game.ui.tooltipManager.createSiteTooltipHTML(hex.site);
                this.game.ui.tooltipManager.showTooltip(fakeElement, content);
            } else if (hex.terrain) {
                const content = this.game.ui.tooltipManager.createTerrainTooltipHTML(hex.terrain, this.game);
                this.game.ui.tooltipManager.showTooltip(fakeElement, content);
            } else {
                this.game.ui.tooltipManager.hideTooltip();
            }
        } else {
            this.game.ui.tooltipManager.hideTooltip();
        }

        // --- Movement path preview (route + total cost) ---
        this.updateMovementPathPreview(axial, hex);
    }

    /**
     * Dashed path + cost HUD when hovering a reachable hex in movement mode.
     */
    updateMovementPathPreview(axial: { q: number; r: number } | null, hex: any): void {
        const previewEl = document.getElementById('movement-preview');
        const previewValueEl = document.getElementById('movement-preview-value');
        const clearPreview = () => {
            if (previewEl) previewEl.style.display = 'none';
            this.game.hexGrid?.clearPathPreview?.();
        };

        if (!this.game.movementMode || !axial || !hex?.revealed || !this.game.hero) {
            clearPreview();
            return;
        }

        const heroPos = this.game.hero.position;
        const mp = this.game.hero.movementPoints ?? 0;
        const isDay = this.game.timeManager?.isDay?.() ?? true;

        // Prefer annotated reachable list (includes danger), fallback to path search
        type ReachHex = { q: number; r: number; cost?: number; danger?: boolean };
        const reachable = (this.game.reachableHexes || []) as ReachHex[];
        const hit: ReachHex | undefined = reachable.find((h) => h.q === axial.q && h.r === axial.r);

        const pathResult =
            this.game.hexGrid.getPathWithinMovement?.(heroPos, axial, mp, isDay, false) || null;

        if (!pathResult && !hit) {
            clearPreview();
            return;
        }

        const path = pathResult?.path || (hit ? [axial] : []);
        const cost: number =
            pathResult?.cost ??
            (typeof hit?.cost === 'number'
                ? hit.cost
                : this.game.hexGrid.getMovementCost(axial.q, axial.r, !isDay, false));

        this.game.hexGrid.setPathPreview?.(path, cost);

        if (previewEl && previewValueEl) {
            const danger = !!hit?.danger;
            const steps = path.length;
            const label =
                steps > 1
                    ? `${cost} (${steps})`
                    : String(cost);
            previewValueEl.textContent = danger ? `${label} ⚔️` : label;
            previewEl.style.display = 'flex';
            previewValueEl.style.color =
                mp < cost ? '#ef4444' : danger ? '#fca5a5' : 'var(--color-accent-secondary, #fbbf24)';
            previewEl.title = danger
                ? `Pfad-Kosten ${cost} · Kampf startet hier`
                : `Pfad-Kosten ${cost}${steps > 1 ? ` · ${steps} Schritte (je angrenzend klicken)` : ''}`;
        }

        // Soft re-render so path shows without full game tick
        if (typeof this.game.render === 'function') {
            this.game.render();
        }
    }

    handleMouseLeave(): void {
        this.game.hexGrid?.clearPathPreview?.();
        const previewEl = document.getElementById('movement-preview');
        if (previewEl) previewEl.style.display = 'none';
        if (this.game.movementMode && typeof this.game.render === 'function') {
            this.game.render();
        }
    }

    selectHex(q: number, r: number): void {
        this.game.hexGrid.selectHex(q, r);

        const enemy = this.game.enemies.find(e => e.position && e.position.q === q && e.position.r === r);

        if (enemy) {
            this.game.addLog(t('log.enemyFound', { name: enemy.name, armor: enemy.armor, attack: enemy.attack }), 'combat');

            const distance = this.game.hexGrid.distance(this.game.hero.position.q, this.game.hero.position.r, q, r);
            if (distance === 0) {
                this.game.combatOrchestrator.initiateCombat(enemy);
            }
        }

        const hexData = this.game.hexGrid.getHex(q, r);
        if (hexData && hexData.terrain) {
            const terrainName = this.game.terrain.getName(hexData.terrain as string);
            this.game.addLog(t('log.hexSelected', { q, r, terrain: terrainName }), 'info');
        }

        this.game.render();
    }

    /**
     * A click on a hand card. useStrong (Shift+click, "Stark spielen")
     * plays the strong effect at once; without the matching mana it says
     * so and plays nothing (it used to fall back to the basic effect).
     */
    handleCardClick(index: number, card: Card, useStrong = false): void {
        logger.debug(`handleCardClick called for ${card.name} (index: ${index})`);
        const isWound = typeof card.isWound === 'function' ? card.isWound() : !!(card as any).isWound;
        if (isWound) {
            this.game.sound.error();
            this.game.addLog(t('log.woundNotPlayable'), 'warning');
            return;
        }

        // Guided tutorial: only the card the step asks for.
        if (tutorialBlocksCard(this.game, card, 'play')) return;

        // --- MANA AMPLIFICATION CHECK ---
        const isNight = this.game.timeManager.isNight();
        const canAffordStrong = this.game.hero.canAffordMana(card, isNight);
        const hasStrongEffect = Object.keys(card.strongEffect || {}).length > 0;

        if (useStrong && hasStrongEffect) {
            if (!canAffordStrong) {
                this.game.sound.error();
                const color = t(`cards.colors.${card.color}`) || String(card.color || '');
                this.game.showToast(t('cards.preview.needMana', { color }), 'info');
                return;
            }
            if (this.game.combat) {
                this.game.combatOrchestrator.playCardInCombat(index, card, true);
            } else {
                this.finishCardPlay(index, true, isNight);
            }
            return;
        }

        // If card has strong effect AND player can afford it, SHOW MODAL
        if (hasStrongEffect && canAffordStrong) {
            this.showCardPlayModal(index, card);
            return;
        }

        // Otherwise finish play
        if (this.game.combat) {
            this.game.combatOrchestrator.playCardInCombat(index, card, false);
        } else {
            this.finishCardPlay(index, false, isNight);
        }
    }

    handleCardDrop(index: number, x: number, y: number): void {
        const axial = this.game.hexGrid.pixelToAxial(x, y);
        const card = this.game.hero.hand[index];
        if (!card || !axial) return;

        logger.info(`Card dropped at ${axial.q},${axial.r}: ${card.name}`);

        // For now, dragging to a hex just plays the card normally
        // Future improvement: if it's a movement card, move to that hex immediately if possible
        this.handleCardClick(index, card);
    }

    // New helper to finalize play (Basic or Strong)
    finishCardPlay(index: number, useStrong: boolean, isNight: boolean): void {
        const card = this.game.hero.hand[index];
        logger.info(`Finalizing card play: ${card.name} (${useStrong ? 'Strong' : 'Basic'})`);
        if (this.game.combat) {
            this.game.combatOrchestrator.playCardInCombat(index, card, useStrong);
            return;
        }

        // Attack and block only count in a fight: do not let the card go to waste.
        const effect = useStrong ? card.strongEffect : card.basicEffect;
        if (isCombatOnlyEffect(effect as any)) {
            this.game.sound?.error?.();
            this.game.showToast(t('cards.combatOnly', { name: card.name }), 'warning');
            return;
        }

        // Use ActionManager for Undo support
        const result = this.game.actionManager.playCard(index, useStrong, isNight);

        if (result) {
            this.game.sound.cardPlay();
            this.game.addLog(t(useStrong ? 'log.cardPlayedStrong' : 'log.cardPlayed', { name: result.card.name, effect: this.game.ui.formatEffect(result.effect) }), 'info');
            this.game.ui.addPlayedCard(result.card, result.effect);
            this.game.ui.showPlayArea();

            if (this.game.particleSystem && this.game.ui.elements.playedCards) {
                const rect = this.game.ui.elements.playedCards.getBoundingClientRect();
                const x = rect.right - 50;
                const y = rect.top + 75;
                this.game.particleSystem.playCardEffect(x, y, result.card.color);
            }

            if (result.effect.movement && result.effect.movement > 0) {
                this.game.enterMovementMode();
            }

            this.game.renderHand();
            this.game.updateStats();
        }
    }

    showCardPlayModal(index: number, card: Card): void {
        logger.debug(`showCardPlayModal called for ${card.name}`);
        const isNight = this.game.timeManager.isNight();
        const modal = document.getElementById('card-play-modal');
        if (!modal) {
            logger.error('Card Play Modal not found in DOM');
            return;
        }
        const basicBtn = document.getElementById('play-basic-btn');
        const strongBtn = document.getElementById('play-strong-btn') as HTMLButtonElement | null;
        const basicDesc = document.getElementById('basic-effect-desc');
        const strongDesc = document.getElementById('strong-effect-desc');
        const strongCost = document.getElementById('strong-cost-desc');
        const closeBtn = document.getElementById('card-play-close');
        const preview = document.getElementById('card-play-preview');

        if (!basicBtn || !strongBtn || !basicDesc || !strongDesc || !strongCost || !closeBtn || !preview) {
            logger.error(`Missing modal elements: basicBtn=${!!basicBtn}, strongBtn=${!!strongBtn}, basicDesc=${!!basicDesc}, strongDesc=${!!strongDesc}, strongCost=${!!strongCost}, closeBtn=${!!closeBtn}, preview=${!!preview}`);
            return;
        }

        logger.debug('Card Play Modal elements found, populating content...');

        // Populate Content
        basicDesc.textContent = this.game.ui.formatEffect(card.basicEffect);
        strongDesc.textContent = this.game.ui.formatEffect(card.strongEffect);
        const color = card.color || 'white';
        strongCost.textContent = `-1 ${color.charAt(0).toUpperCase() + color.slice(1)} Mana`;

        // Check affordability again just for UI state
        const canAfford = this.game.hero.canAffordMana(card, isNight);
        strongBtn.disabled = !canAfford;

        // Event Handlers
        const close = () => {
            modal.style.display = 'none';
            cleanup();
        };

        const playBasic = () => {
            this.finishCardPlay(index, false, isNight);
            close();
        };

        const playStrong = () => {
            this.finishCardPlay(index, true, isNight);
            close();
        };

        // Remove previous listeners (not efficient but safe for simple usage)
        const cleanup = () => {
            basicBtn.removeEventListener('click', playBasic);
            strongBtn.removeEventListener('click', playStrong);
            closeBtn.removeEventListener('click', close);
            modal.onclick = null;
        };

        basicBtn.addEventListener('click', playBasic);
        strongBtn.addEventListener('click', playStrong);
        closeBtn.addEventListener('click', close);

        modal.onclick = (e) => {
            if ((e.target as HTMLElement).id === 'card-play-modal') close();
        };

        modal.style.display = 'flex';
    }

    handleCardRightClick(index: number, card: Card): void {
        logger.debug(`handleCardRightClick called for index ${index}, card ${card.name}`);
        if (card.isWound()) {
            logger.debug(`handleCardRightClick early return: isWound=${card.isWound()}`);
            return;
        }
        // In combat, sideways is the +1 block/attack fallback (handled by
        // CombatOrchestrator.playCardSidewaysInCombat below).

        // --- NEW SIDEWAYS MODAL ---
        const modal = document.getElementById('sideways-modal');
        const cancelBtn = document.getElementById('sideways-cancel');
        const closeBtn = document.getElementById('sideways-close');

        if (!modal || !cancelBtn || !closeBtn) {
            logger.error(`Sideways modal elements missing: modal=${!!modal}, cancelBtn=${!!cancelBtn}, closeBtn=${!!closeBtn}`);
            return;
        }

        // Populate Preview (Optional visual enhancement)
        const previewContainer = document.getElementById('sideways-card-preview');
        if (previewContainer) {
            previewContainer.innerHTML = '';
            // We can clone the card visual or create a simple preview
            const cardEl = this.game.ui.createCardElement(card);
            cardEl.style.transform = 'scale(0.8)';
            cardEl.style.position = 'static';
            previewContainer.appendChild(cardEl);
        }

        const cleanup = () => {
            modal.style.display = 'none';
            modal.classList.remove('show');
            // Remove event listeners
            document.querySelectorAll('.sideways-options button').forEach(btn => {
                const newBtn = btn.cloneNode(true);
                if (btn.parentNode) btn.parentNode.replaceChild(newBtn, btn);
            });
            cancelBtn.onclick = null;
            closeBtn.onclick = null;
        };

        const handleChoice = (type: string) => {
            // Combat sideways (+1 block/attack by phase) goes through the
            // CombatOrchestrator; exploration sideways through ActionManager.
            const result = this.game.combat
                ? this.game.combatOrchestrator.playCardSidewaysInCombat(index, type)
                : this.game.actionManager.playCardSideways(index, type);

            if (result) {
                this.game.sound.cardPlaySideways();

                if (this.game.particleSystem && this.game.ui.elements.handCards) {
                    const rect = this.game.ui.elements.handCards.getBoundingClientRect();
                    const x = rect.left + (rect.width / 2);
                    const y = rect.top + 50;
                    this.game.particleSystem.playCardEffect(x, y, result.card.color);
                }

                if (!this.game.combat) {
                    this.game.addLog(t('log.cardSideways', { name: result.card.name, effect: this.game.ui.formatEffect(result.effect) }), 'info');
                }
                this.game.renderHand();
                this.game.updateStats();

                if (result.effect.movement) {
                    this.game.enterMovementMode();
                }
            }
            cleanup();
        };

        // Bind buttons
        document.querySelectorAll('.sideways-options button').forEach(btn => {
            const type = (btn as HTMLElement).dataset.type || '';
            // In combat only the phase-appropriate sideways type is offered.
            if (this.game.combat) {
                const phase = String(this.game.combat.phase || '').toLowerCase();
                const allowed =
                    phase === 'block' ? 'block' : phase === 'ranged' || phase === 'attack' || phase === 'damage' ? 'attack' : null;
                (btn as HTMLElement).style.display = type === allowed ? '' : 'none';
            } else {
                (btn as HTMLElement).style.display = '';
            }
            (btn as HTMLElement).onclick = () => {
                handleChoice(type);
            };
        });

        cancelBtn.onclick = cleanup;
        closeBtn.onclick = cleanup;

        modal.onclick = (e) => {
            if (e.target === modal) cleanup();
        };

        modal.style.display = 'flex';
        // Add timeout for fade-in class if we use CSS transitions
        setTimeout(() => modal.classList.add('show'), 10);
    }

    handleManaClick(index: number, color: string): void {
        // Use ActionManager for Undo support
        const mana = this.game.actionManager.takeMana(index, color);

        if (mana) {
            this.game.addLog(`Mana genommen: ${color}`, 'info');

            // Particle Effect
            if (this.game.particleSystem) {
                const heroPixel = this.game.hexGrid.axialToPixel(this.game.hero.position.q, this.game.hero.position.r);
                this.game.particleSystem.manaEffect(heroPixel.x, heroPixel.y, color);
            }

            // Update UI
            this.game.renderMana();
        }
    }
}
