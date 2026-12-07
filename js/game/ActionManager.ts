/**
 * Manages hero actions: Movement, Exploration, and Site Interactions.
 * Implements Undo/Redo functionality via the Command Pattern (snapshot-based).
 */
import { eventBus } from '../eventBus';
import { GAME_EVENTS } from '../constants';
import { logger } from '../logger';
import { t } from '../i18n/index';

export interface Checkpoint {
    hero: any;
    mana: any;
    timestamp: number;
    combat?: any;
    orchestrator?: {
        attackTotal: number;
        blockTotal: number;
        activeBlocks: any[];
        rangedTotal: number;
        siegeTotal: number;
    };
}

export class ActionManager {
    private game: any;
    private history: Checkpoint[];
    private readonly MAX_HISTORY: number = 20;
    /** Checkpoints undone most recently last, available for redo. */
    private redoStack: Checkpoint[] = [];
    /** Position/MP snapshot taken when a movement sequence starts (for cancel). */
    private movementStartSnapshot: { position: { q: number; r: number }; movementPoints: number } | null = null;

    constructor(game: any) {
        this.game = game;
        this.history = []; // Stack of { heroState, manaState, timestamp }
        // Sync undo/redo button disabled states with the (empty) stacks.
        this.updateUndoUI();
    }

    /**
     * Saves the current game state to the history stack.
     * Should be called BEFORE an action is executed.
     */
    saveCheckpoint(): void {
        // Allow undo in combat but ONLY for safe phases/actions
        // If in combat, we must save combat state too

        logger.debug('Saving checkpoint for undo/redo');

        this.history.push(this.snapshotCurrent());

        // Limit history size
        if (this.history.length > this.MAX_HISTORY) {
            this.history.shift();
        }

        // A new action invalidates anything undone before it.
        this.redoStack = [];

        this.updateUndoUI();
    }

    /** Captures the current hero/mana (+combat) state as a checkpoint. */
    private snapshotCurrent(): Checkpoint {
        const checkpoint: Checkpoint = {
            hero: this.game.hero.getState(),
            mana: this.game.manaSource.getState(),
            timestamp: Date.now()
        };

        if (this.game.combat) {
            checkpoint.combat = this.game.combat.getState();
            if (this.game.combatOrchestrator) {
                checkpoint.orchestrator = {
                    attackTotal: this.game.combatOrchestrator.combatAttackTotal,
                    blockTotal: this.game.combatOrchestrator.combatBlockTotal,
                    activeBlocks: [...this.game.combatOrchestrator.activeBlocks],
                    rangedTotal: this.game.combatOrchestrator.combatRangedTotal,
                    siegeTotal: this.game.combatOrchestrator.combatSiegeTotal
                };
            }
        }
        return checkpoint;
    }

    /** Restores a checkpoint captured by snapshotCurrent(). */
    private restoreCheckpoint(checkpoint: Checkpoint): void {
        this.game.hero.loadState(checkpoint.hero);
        this.game.manaSource.loadState(checkpoint.mana);

        if (checkpoint.combat && this.game.combat) {
            this.game.combat.loadState(checkpoint.combat);

            if (this.game.combatOrchestrator && checkpoint.orchestrator) {
                const orch = this.game.combatOrchestrator;
                orch.combatAttackTotal = checkpoint.orchestrator.attackTotal;
                orch.combatBlockTotal = checkpoint.orchestrator.blockTotal;
                orch.activeBlocks = [...checkpoint.orchestrator.activeBlocks];
                orch.combatRangedTotal = checkpoint.orchestrator.rangedTotal;
                orch.combatSiegeTotal = checkpoint.orchestrator.siegeTotal;

                // Force UI Update
                orch.updateCombatInfo();
                orch.renderUnitsInCombat();
            }
        }
    }

    /** Shared post-restore tail for undo/redo. */
    private afterRestore(): void {
        this.game.render();
        this.game.renderHand();
        this.game.renderMana();
        this.game.updateStats(); // Updates UI buttons etc.

        // If we were in movement mode, we might need to recalculate/exit
        if (this.game.hero.movementPoints > 0 && !this.game.combat) {
            this.enterMovementMode();
        } else if (!this.game.combat) {
            this.exitMovementMode();
        }
        this.updateUndoUI();
    }

    /**
     * Restores the last checkpoint.
     */
    undoLastAction(): void {
        if (this.history.length === 0) {
            this.game.showToast('Nichts zum Rückgängig machen.', 'info');
            return;
        }

        const checkpoint = this.history[this.history.length - 1]; // Peek first to check validity

        // Check if we are trying to undo a non-combat state while in combat, or vice versa
        if (this.game.combat && !checkpoint.combat) {
            this.game.showToast('Kann nicht über Kampf-Grenzen hinweg rückgängig machen.', 'error');
            this.clearHistory();
            return;
        }

        this.history.pop(); // Remove it now

        // Preserve the pre-undo state so redo can replay the action.
        this.redoStack.push(this.snapshotCurrent());
        if (this.redoStack.length > this.MAX_HISTORY) {
            this.redoStack.shift();
        }

        // Restore State
        this.restoreCheckpoint(checkpoint);

        // Visual Feedback
        this.game.addLog('Aktion rückgängig gemacht.', 'info');
        logger.info('Action undone. State restored.');
        this.game.showToast('Rückgängig gemacht', 'info');

        this.afterRestore();
    }

    /**
     * Replays the most recently undone action.
     */
    redoLastAction(): void {
        if (this.redoStack.length === 0) {
            this.game.showToast('Nichts zu wiederholen.', 'info');
            return;
        }

        const checkpoint = this.redoStack[this.redoStack.length - 1];

        // Never redo across a combat boundary (mirrors the undo guard).
        if (!!this.game.combat !== !!checkpoint.combat) {
            this.game.showToast('Kann nicht über Kampf-Grenzen hinweg wiederholen.', 'error');
            this.redoStack = [];
            this.updateUndoUI();
            return;
        }

        this.redoStack.pop();

        // Preserve the pre-redo state so undo can step back again.
        this.history.push(this.snapshotCurrent());
        if (this.history.length > this.MAX_HISTORY) {
            this.history.shift();
        }

        this.restoreCheckpoint(checkpoint);

        this.game.addLog('Aktion wiederholt.', 'info');
        this.game.showToast('Wiederholt', 'info');

        this.afterRestore();
    }

    /**
     * Clears history (called when irreversible actions happen, e.g. revealing new tiles)
     */
    clearHistory(): void {
        this.history = [];
        this.redoStack = [];
        this.updateUndoUI();
    }

    updateUndoUI(): void {
        // Update Undo button availability if it exists
        const undoBtn = document.getElementById('undo-btn') as HTMLButtonElement | null;
        if (undoBtn) {
            undoBtn.disabled = this.history.length === 0;
            if (this.history.length === 0) {
                undoBtn.classList.add('disabled');
            } else {
                undoBtn.classList.remove('disabled');
            }
        }
        const redoBtn = document.getElementById('redo-btn') as HTMLButtonElement | null;
        if (redoBtn) {
            redoBtn.disabled = this.redoStack.length === 0;
            if (this.redoStack.length === 0) {
                redoBtn.classList.add('disabled');
            } else {
                redoBtn.classList.remove('disabled');
            }
        }
    }

    /**
     * Enters movement mode
     */
    enterMovementMode(): void {
        if (this.game.gameState !== 'playing' || this.game.combat) return;
        if (!this.game.movementMode) {
            // Snapshot once per movement sequence so Cancel can restore the
            // start position/MP even if movement mode is re-entered mid-way
            // (e.g. by playing another movement card).
            this.movementStartSnapshot = {
                position: { ...this.game.hero.position },
                movementPoints: this.game.hero.movementPoints ?? 0
            };
        }
        this.game.movementMode = true;
        this.calculateReachableHexes();
        this.game.updatePhaseIndicator();
        eventBus.emit('movement:modeChanged', { active: true });
    }

    /**
     * Confirms the movement steps taken this sequence: keeps the new
     * position/MP and leaves movement mode. (Steps already applied
     * immediately per hex click; confirm finalizes the sequence.)
     */
    confirmMovement(): void {
        if (!this.game.movementMode) return;
        this.movementStartSnapshot = null;
        this.exitMovementMode();
        this.game.addLog?.('Bewegung bestätigt.', 'info');
    }

    /**
     * Cancels the movement sequence: restores position/MP from the snapshot
     * taken when movement mode was entered, then leaves movement mode.
     */
    cancelMovement(): void {
        if (!this.game.movementMode) return;
        const snapshot = this.movementStartSnapshot;
        this.movementStartSnapshot = null;
        if (snapshot) {
            this.game.hero.position = { ...snapshot.position };
            this.game.hero.displayPosition = { ...snapshot.position };
            this.game.hero.movementPoints = snapshot.movementPoints;
        }
        this.exitMovementMode();
        this.game.addLog?.('Bewegung abgebrochen.', 'info');
        this.game.updateStats?.();
        this.game.render?.();
    }

    /**
     * Exits movement mode
     */
    exitMovementMode(): void {
        this.game.movementMode = false;
        if (this.game.hexGrid) {
            this.game.hexGrid.clearSelection();
        }
        this.game.updatePhaseIndicator();
        // ActionBarManager subscribes to this; without the emit its movement
        // buttons stayed stale (e.g. Confirm Move shown during combat).
        eventBus.emit('movement:modeChanged', { active: false });
    }

    /**
     * Calculates which hexes the hero can reach.
     * Annotates path cost and combat-danger (enemy on hex) for map UI.
     */
    calculateReachableHexes(): void {
        if (!this.game.hero || !this.game.hexGrid) return;

        const reachable = this.game.hexGrid.getReachableHexes(
            this.game.hero.position,
            this.game.hero.movementPoints,
            this.game.timeManager.isDay(),
            this.game.hero.hasSkill('flight')
        );

        const enemies = this.game.enemies || [];
        const annotated = reachable.map((hex: { q: number; r: number; cost?: number }) => {
            const enemy = enemies.find(
                (e: any) =>
                    e &&
                    !e.isDefeated?.() &&
                    e.position &&
                    e.position.q === hex.q &&
                    e.position.r === hex.r
            );
            return {
                q: hex.q,
                r: hex.r,
                cost: hex.cost,
                danger: !!enemy,
                enemyName: enemy?.name
            };
        });

        this.game.reachableHexes = annotated;
        this.game.hexGrid.highlightHexes(annotated);
    }

    /**
     * Moves the hero to a target hex
     */
    async moveHero(q: number, r: number): Promise<void> {
        logger.debug(`moveHero called for ${q},${r} | mode: ${this.game.movementMode}, state: ${this.game.gameState}`);
        if (!this.game.movementMode || this.game.gameState !== 'playing') {
            logger.warn(`moveHero ignored: movementMode=${this.game.movementMode}, state=${this.game.gameState}`);
            return;
        }

        const distance = this.game.hexGrid.distance(
            this.game.hero.position.q,
            this.game.hero.position.r,
            q, r
        );

        if (distance !== 1) {
            logger.warn(`moveHero failed: distance is ${distance}, not 1`);
            this.game.showToast('Du kannst dich nur auf angrenzende Felder bewegen!', 'warning');
            return;
        }

        const cost = this.game.hexGrid.getMovementCost(
            q, r,
            !this.game.timeManager.isDay(),
            this.game.hero.hasSkill('flight')
        );

        if (this.game.hero.movementPoints < cost) {
            this.game.showToast('Nicht genug Bewegungspunkte!', 'warning');
            return;
        }

        // SAVE STATE BEFORE ACTION
        this.saveCheckpoint();

        // Perform move
        const oldPos = { ...this.game.hero.position };
        this.game.hero.position = { q, r };
        this.game.hero.movementPoints -= cost;
        logger.info(`Hero moved from ${oldPos.q},${oldPos.r} to ${q},${r} (Cost: ${cost}, Points left: ${this.game.hero.movementPoints})`);

        // Animation
        if (this.game.animator) {
            await this.game.animator.animateHeroMove(
                this.game.hero,
                oldPos,
                { q, r }
            );
        }

        // Sync display position
        this.game.hero.displayPosition = { q, r };

        if (this.game.statisticsManager) {
            this.game.statisticsManager.increment('tilesExplored');
        }
        if (this.game.checkAndShowAchievements) {
            this.game.checkAndShowAchievements();
        }

        eventBus.emit(GAME_EVENTS.HERO_MOVED, { from: oldPos, to: { q, r }, cost });

        // Visual Polish Override
        eventBus.emit(GAME_EVENTS.HERO_MOVE_STEP, { from: oldPos, to: { q, r } });

        this.game.updateStats();

        // Check for enemies/sites - IF TRIGGERED, CLEAR HISTORY
        const enemy = this.game.enemies.find((e: any) => !e.isDefeated() && e.position.q === q && e.position.r === r);
        if (enemy) {
            this.clearHistory(); // Combat started, cannot undo movement
            if (typeof this.game.showToast === 'function') {
                this.game.showToast(
                    t('ui.coach.combatStarts', { enemy: enemy.name }) || `Kampf gegen ${enemy.name}!`,
                    'warning'
                );
            }
            this.game.combatOrchestrator.initiateCombat(enemy);
            this.exitMovementMode();
            this.game.render();
            return;
        }

        // Check for interactions at the new position
        this.visitSite();

        if (this.game.hero.movementPoints > 0 && !this.game.combat) {
            this.calculateReachableHexes();
        } else {
            this.exitMovementMode();
        }

        this.game.render();
    }

    /**
     * Explores adjacent unknown hexes
     */
    explore(): void {
        if (this.game.gameState !== 'playing' || this.game.combat) return;

        const cost = 2; // Fixed cost of 2 Regardless of time (Rule alignment)
        if (this.game.hero.movementPoints < cost) {
            this.game.showToast('Nicht genug Bewegungspunkte zum Erkunden!', 'warning');
            return;
        }

        // Exploration reveals new info -> IRREVERSIBLE
        this.clearHistory();

        // Use MapManager to potentially place new tiles or just reveal
        const result = this.game.mapManager.explore(this.game.hero.position.q, this.game.hero.position.r);

        // Also reveal existing fog of war
        const newHexes = this.game.hexGrid.exploreAdjacent(this.game.hero.position);

        if (result.success || newHexes.length > 0) {
            this.game.hero.movementPoints -= cost;
            const count = (result.success ? 7 : 0) + newHexes.length; // Approx 7 for a new tile

            const discovered = result.siteName
                ? `Neues Gebiet entdeckt: ${result.siteName}!`
                : 'Neues Gebiet entdeckt!';
            this.game.addLog(discovered, 'discovery');
            if (this.game.statisticsManager) {
                this.game.statisticsManager.increment('tilesExplored', count);
            }

            // Visual Feedback
            if (this.game.particleSystem) {
                const screenPos = this.game.hexGrid.getScreenPos(this.game.hero.position.q, this.game.hero.position.r);
                this.game.particleSystem.discoveryEffect(screenPos.x, screenPos.y);
                this.game.particleSystem.triggerShake(4, 0.4);
                this.game.particleSystem.freeze(0.05);
                if (this.game.haptics) this.game.haptics(30);
            }

            if (Array.isArray(result.enemies)) {
                this.game.entityManager.spawnTileEnemies(result.enemies);
            } else {
                this.game.entityManager.createEnemies();
            }

            // Handle World Event
            if (result.event && this.game.ui) {
                this.game.ui.showEventModal(result.event);
            }

            this.game.updateStats();
            this.game.render();
        } else {
            this.game.showToast('Hier gibt es nichts mehr zu entdecken.', 'info');
        }
    }

    /**
     * Helper to play a card via ActionManager (centralized)
     */
    playCard(index: number, useStrong: boolean, isNight: boolean): any {
        if (this.game.combat) {
            // Combat actions are handled by CombatOrchestrator
            this.game.combatOrchestrator.playCardInCombat(index, this.game.hero.hand[index]);
            return;
        }

        this.saveCheckpoint();

        const result = this.game.hero.playCard(index, useStrong, isNight);
        if (result) {
            // Success logic (Particles, UI)
            eventBus.emit(GAME_EVENTS.CARD_PLAYED, {});
            return result;
        } else {
            // Failed, undo the save? No, state didn't change.
            this.history.pop();
            this.updateUndoUI();
            return null;
        }
    }

    playCardSideways(index: number, effectType: string): any {
        if (this.game.combat) return null;

        this.saveCheckpoint();

        const result = this.game.hero.playCardSideways(index, effectType);
        if (result) {
            eventBus.emit(GAME_EVENTS.CARD_PLAYED, { sideways: true });
            return result;
        } else {
            this.history.pop();
            this.updateUndoUI();
            return null;
        }
    }

    takeMana(index: number, _color: string): string | null {
        this.saveCheckpoint();

        const mana = this.game.manaSource.takeDie(index, this.game.timeManager.isNight());
        if (mana) {
            this.game.hero.takeManaFromSource(mana);
            return mana;
        } else {
            this.history.pop();
            this.updateUndoUI();
            return null;
        }
    }

    /**
     * Interaction with the current site
     */
    visitSite(): void {
        if (this.game.combat) return;

        const currentHex = this.game.hexGrid.getHex(this.game.hero.position.q, this.game.hero.position.r);
        if (!currentHex || !currentHex.site) return;

        const site = currentHex.site;
        this.game.addLog(`Besuche ${site.getName()}...`, 'info');

        const interactionData = this.game.siteManager.visitSite(currentHex, site);
        if (this.game.ui) {
            this.game.ui.showSiteModal(interactionData);
        }
    }
}
