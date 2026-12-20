import { TurnManager } from './turnManager';
import { InteractionController } from './interactionController';
import { ActionBarManager } from './ui/ActionBarManager';

import { HexGrid } from './hexgrid';
import Hero from './hero';
import { ManaSource } from './mana';
import { EnemyAI } from './enemyAI';
import { UI } from './ui';
import Terrain from './terrain';
import TutorialManager from './tutorialManager';
import { setupTutorialGame } from './tutorial/tutorialSetup';
import { GOLDYX } from './game/HeroManager';
import { TimeManager } from './timeManager';
import { MapManager } from './mapManager';
import ParticleSystem from './particles';

import { animator } from './animator';
import SoundManager from './soundManager';
import AccessibilityManager from './ui/AccessibilityManager';
import TouchController from './touchController';
import { eventBus } from './eventBus';
import { GAME_EVENTS, TIME_OF_DAY } from './constants';
import { t } from './i18n/index';
import { logger } from './logger';

import { PhaseManager } from './game/PhaseManager';
import { EntityManager } from './game/EntityManager';
import { ActionManager } from './game/ActionManager';
import { CombatOrchestrator } from './game/CombatOrchestrator';
import { HeroController } from './game/HeroController';
import { InputController } from './game/InputController';
import { RenderController } from './game/RenderController';
import { ShortcutManager } from './game/ShortcutManager';
import { UndoManager } from './game/undo/UndoManager';
import { store } from './store';

import Enemy from './enemy';
import { Combat } from './combat';
import { Card } from './card';
import { SoundManager as SoundManagerType } from './soundManager';

/**
 * Main Game Controller Class
 * Orchestrates the game loop, state management, and interaction between subsystems.
 */
export class MageKnightGame {
    public abortController: AbortController;
    public activeTimeouts: Set<NodeJS.Timeout | number>;
    public gameState: string;
    public isTestEnvironment: boolean;

    // Subsystems & Managers
    public ui: UI;
    public terrain: Terrain;
    public timeManager: TimeManager;
    private _sound: SoundManagerType | null = null;
    private _tutorial: TutorialManager | null = null;
    private _accessibilityManager: AccessibilityManager | null = null;
    public animator: typeof animator;

    // Core Components
    public canvas: HTMLCanvasElement;
    public ctx: CanvasRenderingContext2D | null;
    public hexGrid: HexGrid;
    public hero: Hero;
    public enemies: Enemy[];
    public manaSource: ManaSource;
    public enemyAI: EnemyAI;
    public particleSystem: ParticleSystem;
    public mapManager: MapManager;

    // Refactored Controllers
    public turnManager: TurnManager;
    public interactionController: InteractionController;
    public shortcutManager: ShortcutManager;
    public inputController: InputController;
    public renderController: RenderController;
    public touchController: TouchController;

    // UX Improvements
    public actionBarManager: ActionBarManager;

    // Core Game Managers
    public phaseManager: PhaseManager;
    public entityManager: EntityManager;
    public actionManager: ActionManager;
    public undoManager: UndoManager;
    public combatOrchestrator: CombatOrchestrator;
    public heroController: HeroController;

    // State
    public movementMode: boolean;
    public combat: Combat | null;
    public reachableHexes: { q: number; r: number }[] = [];
    public selectedCard: Card | null = null;

    /**
     * Haptic feedback helper — vibrates on supported devices
     * @param pattern - single duration in ms or array of [vibrate, pause, vibrate, ...]
     */
    public haptics(pattern: number | number[]): void {
        const nav = navigator as any;
        if (nav.vibration) {
            nav.vibration(pattern);
        }
    }

    /**
     * Initializes the game engine and subsystems.
     */
    constructor() {
        eventBus.clear();
        if (store) {
            (store as any).clearListeners();
            (store as any).reset();
        }

        this.abortController = new AbortController();
        this.activeTimeouts = new Set();
        this.gameState = 'playing';
        this.isTestEnvironment = !!(
            (typeof window !== 'undefined' && ((window as any).isTest || (window as any).__playwright__ || navigator.webdriver)) ||
            (globalThis as any).isTestEnvironment
        );

        // Managers
        this.ui = new UI();
        this.terrain = new Terrain();
        this.timeManager = new TimeManager();
        this._sound = null;
        this._tutorial = null;
        this.animator = animator; // Initialize animator reference

        // Core Components
        const board = document.getElementById('game-board');
        if (board instanceof HTMLCanvasElement) {
            this.canvas = board;
        } else {
            console.warn('Game canvas not found, creating fallback.');
            this.canvas = document.createElement('canvas');
            this.canvas.width = 800;
            this.canvas.height = 600;
            this.canvas.id = 'game-board';
        }
        this.ctx = this.canvas.getContext('2d');
        this.hexGrid = new HexGrid(this.canvas);
        this.hexGrid.setTerrainSystem(this.terrain); // Link terrain to hexGrid
        this.hero = new Hero('GOLDYX');
        this.enemies = [];
        this.manaSource = new ManaSource();
        this.enemyAI = new EnemyAI(this);
        this.particleSystem = new ParticleSystem(this.canvas);

        this.mapManager = new MapManager(this);

        // New Refactored Controllers
        this.turnManager = new TurnManager(this);
        this.interactionController = new InteractionController(this);
        this.shortcutManager = new ShortcutManager();
        this.inputController = new InputController(this);
        this.renderController = new RenderController(this);

        // UI Helpers
        this.touchController = new TouchController(this);

        // UX Improvements
        this.actionBarManager = new ActionBarManager(this);

        // Core Game Managers
        this.phaseManager = new PhaseManager(this);
        this.entityManager = new EntityManager(this);
        this.actionManager = new ActionManager(this);
        this.undoManager = new UndoManager(this);
        this.combatOrchestrator = new CombatOrchestrator(this);
        this.heroController = new HeroController(this);

        // State
        this.movementMode = false;
        this.combat = null;

        this.ui.setGame(this);
        this.init();
    }

    /**
     * Bootstraps the system and starts the tutorial: the game is the tutorial.
     */
    init(): void {
        this.initializeSystem();
        this.startNewGame();
    }

    /**
     * Safe wrapper for setTimeout that tracks active timeouts for cleanup.
     */
    setGameTimeout(callback: () => void, delay: number): number | NodeJS.Timeout {
        const id = setTimeout(() => {
            this.activeTimeouts.delete(id);
            callback();
        }, delay);
        this.activeTimeouts.add(id);
        return id;
    }

    /**
     * @returns {number} The current turn number.
     */
    get turnNumber(): number { return this.turnManager ? this.turnManager.turnNumber : 1; }
    /**
     * @param {number} value The turn number to set.
     */
    set turnNumber(value: number) {
        if (this.turnManager) this.turnManager.turnNumber = value;
    }

    // Lazy Getters for heavy systems
    get sound(): SoundManagerType {
        if (!this._sound) {
            this._sound = new SoundManager();
            console.log('[Lazy] SoundManager initialized');
        }
        return this._sound;
    }

    set sound(value: SoundManagerType) {
        this._sound = value;
    }

    get tutorial(): TutorialManager {
        if (!this._tutorial) {
            this._tutorial = new TutorialManager(this);
            console.log('[Lazy] TutorialManager initialized');
        }
        return this._tutorial;
    }

    set tutorial(value: TutorialManager) {
        this._tutorial = value;
    }

    get accessibilityManager(): AccessibilityManager {
        if (!this._accessibilityManager) {
            this._accessibilityManager = new AccessibilityManager();
            this._accessibilityManager.init();
            console.log('[Lazy] AccessibilityManager initialized');
        }
        return this._accessibilityManager;
    }

    set accessibilityManager(value: AccessibilityManager) {
        this._accessibilityManager = value;
    }

    // Combat Totals compatibility getters for UI and Tests
    get combatAttackTotal(): number { return this.combatOrchestrator ? this.combatOrchestrator.combatAttackTotal : 0; }
    set combatAttackTotal(v: number) { if (this.combatOrchestrator) this.combatOrchestrator.combatAttackTotal = v; }
    get combatBlockTotal(): number { return this.combatOrchestrator ? this.combatOrchestrator.combatBlockTotal : 0; }
    set combatBlockTotal(v: number) { if (this.combatOrchestrator) this.combatOrchestrator.combatBlockTotal = v; }
    get combatRangedTotal(): number { return this.combatOrchestrator ? this.combatOrchestrator.combatRangedTotal : 0; }
    set combatRangedTotal(v: number) { if (this.combatOrchestrator) this.combatOrchestrator.combatRangedTotal = v; }
    get combatSiegeTotal(): number { return this.combatOrchestrator ? this.combatOrchestrator.combatSiegeTotal : 0; }
    set combatSiegeTotal(v: number) { if (this.combatOrchestrator) this.combatOrchestrator.combatSiegeTotal = v; }

    /**
     * Sets up event listeners, managers, and system components.
     * @private
     */
    private initializeSystem(): void {
        this.updateStats();
        this.renderHand();
        this.renderMana();

        // Initial translation refresh
        if (this.ui && this.ui.refreshTranslations) {
            this.ui.refreshTranslations();
        }

        this.phaseManager.setupTimeListener();

        this.setupVisualEffectsListeners();
        this.inputController.setup();

        // TouchController is created exactly once in the constructor;
        // instantiating it again here registered a second set of touch
        // handlers on #game-board (both instances panned/zoomed per touch).
        if (TouchController.isTouchDevice()) {
            this.addLog('Touch-Steuerung aktiviert', 'info');
        }

        // Delegate UI setup to UI manager
        this.ui.setupHelpSystem(this.abortController);
        const overlayParticles = this.ui.setupParticleSystem(this.canvas);
        if (overlayParticles) this.particleSystem = overlayParticles;

        // Handle Window Resize - Debounced to prevent layout thrashing
        let resizeTimeout: number | NodeJS.Timeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout as any);
            resizeTimeout = setTimeout(() => this.handleResize(), 100);
        });
        this.handleResize(); // Initial resize
    }

    /**
     * Handles window resize for full-screen canvas
     */
    handleResize(): void {
        const canvas = document.getElementById('game-board') as HTMLCanvasElement;
        if (canvas) {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            this.fitMap();
            // Re-render
            this.render();
        }
    }

    /**
     * The small tutorial map fills the free middle: on desktop the tutorial
     * box (left), the combat/mana column (right), the header and the hand
     * dock cover the edges; on small screens only header and dock.
     */
    fitMap(): void {
        const grid: any = this.hexGrid;
        if (!grid?.fitToMap || typeof window === 'undefined') return;
        const desktop = window.innerWidth >= 1100;
        grid.fitToMap({
            left: desktop ? 400 : 16,
            right: desktop ? 280 : 16,
            top: 80,
            bottom: 240,
        });
    }

    /**
     * Cleans up resources and listeners when the game instance is destroyed.
     */
    destroy(): void {
        this.activeTimeouts.forEach(id => clearTimeout(id as any));
        this.activeTimeouts.clear();
        this.abortController.abort();
        if (this.ui) this.ui.destroy();
        if (this.touchController) this.touchController.destroy();
        if (this.interactionController) this.interactionController.destroy();
    }

    /**
     * Starts (or restarts) the tutorial game: fixed map, Goldyx with the
     * tutorial hand, one orc, and the guided steps on top.
     */
    startNewGame(): void {
        logger.info('Starting the tutorial game');
        // Reset Game State
        this.turnNumber = 0;
        this.gameState = 'playing';
        this.selectedCard = null;
        this.movementMode = false;
        this.reachableHexes = [];

        // Reset Time
        this.timeManager.loadState({ round: 1, timeOfDay: TIME_OF_DAY.DAY });
        this.phaseManager.updateTimeUI();

        // Clear particles
        if (this.particleSystem) {
            this.particleSystem.clear();
        }

        // Create initial game board
        this.mapManager = new MapManager(this);
        this.mapManager.createStartingMap();
        this.fitMap();

        this.hero = new Hero(GOLDYX, { q: 0, r: 0 });
        this.hero.drawCards();

        // A restart must not keep undo checkpoints of the previous hero or
        // a combat of the previous game.
        this.actionManager?.clearHistory();
        this.combatOrchestrator?.reset();

        // Create mana source
        this.manaSource = new ManaSource(1);

        // One orc, the tutorial hand and draw order.
        this.enemies = [];
        setupTutorialGame(this);

        // Initial render
        this.render();
        logger.debug('Initial game state rendered.');

        // The guided steps on top.
        this.tutorial.stop?.();
        this.setGameTimeout(() => this.tutorial.start(), 600);

        this.addLog(t('game.welcome'), 'info');
        this.addLog(t('tutorial.objective'), 'info');
        this.updatePhaseIndicator();
    }

    /**
     * T, the help button and "Nochmal spielen": a fresh tutorial game.
     */
    showTutorial(): void {
        this.startNewGame();
    }

    /**
     * Helper to add a log entry via event bus
     */
    addLog(message: string, type: string = 'info', details: any = null): void {
        if (!message) return;
        logger.info(`Game Log: ${message}`);
        eventBus.emit(GAME_EVENTS.LOG_ADDED, { message, type, details, timestamp: Date.now() });
    }

    /**
     * Helper to show a toast notification via event bus
     */
    showToast(message: string, type: string = 'info'): void {
        eventBus.emit(GAME_EVENTS.TOAST_SHOW, { message, type });
    }

    /**
     * Helper to show a notification via event bus
     */
    showNotification(message: string, type: string = 'info'): void {
        eventBus.emit(GAME_EVENTS.NOTIFICATION_SHOW, { message, type });
    }

    /**
     * Compatibility wrapper for UI help system setup.
     */
    setupHelpSystem(): void { this.ui.setupHelpSystem(this.abortController); }

    /**
     * Compatibility wrapper for UI particle system setup.
     */
    setupParticleSystem(): void { this.particleSystem = this.ui.setupParticleSystem(this.canvas); }

    /**
     * Updates the phase indicator in the UI.
     */
    updatePhaseIndicator(): void { this.renderController.updatePhaseIndicator(); }

    /**
     * Enables movement mode for the hero.
     */
    enterMovementMode(): void { this.actionManager.enterMovementMode(); }
    explore(q: number, r: number): boolean { return this.actionManager.explore(q, r); }
    /**
     * Disables movement mode.
     */
    exitMovementMode(): void { this.actionManager.exitMovementMode(); }
    /**
     * Confirms the movement sequence (keeps steps taken, exits mode).
     */
    confirmMovement(): void { this.actionManager.confirmMovement(); }
    /**
     * Cancels the movement sequence (restores pre-movement position/MP).
     */
    cancelMovement(): void { this.actionManager.cancelMovement(); }

    /**
     * Calculates and highlights reachable hexes for the hero.
     */
    calculateReachableHexes(): void { this.actionManager.calculateReachableHexes(); }

    /**
     * Moves the hero to the target hex.
     */
    moveHero(q: number, r: number): Promise<void> { return this.actionManager.moveHero(q, r); }

    /**
     * Initiates combat with the given enemy.
     */
    initiateCombat(enemy: any): void {
        this.combatOrchestrator.initiateCombat(enemy);
        try { this.accessibilityManager.announce(`Kampf gegen ${enemy?.name || 'Feind'} begonnen`, true); } catch (e) { /* ignore */ }
    }

    /**
     * Plays a card in combat.
     */
    playCardInCombat(index: number, card: any, useStrong: boolean = false): void {
        this.combatOrchestrator.playCardInCombat(index, card, useStrong);
    }

    /**
     * Renders units available for combat.
     */
    renderUnitsInCombat(): void { this.combatOrchestrator.renderUnitsInCombat(); }

    /**
     * Activates a unit's ability in combat.
     */
    activateUnitInCombat(unit: any): void { this.combatOrchestrator.activateUnitInCombat(unit); }

    /**
     * Ends the block phase of combat.
     */
    endBlockPhase(): void { this.combatOrchestrator.endBlockPhase(); }

    /**
     * Ends combat (usually on retreat or defeat).
     */
    endCombat(): void {
        this.combatOrchestrator.onCombatEnd({ victory: false, enemy: this.combat ? this.combat.enemy : null });
    }

    /**
     * Updates combat totals display in UI.
     */
    updateCombatTotals(): void { this.combatOrchestrator.updateCombatTotals(); }

    /**
     * Handles clicking an enemy in the combat panel.
     */
    handleEnemyClick(enemy: any): void { this.combatOrchestrator.handleEnemyClick(enemy); }

    /**
     * Executes a ranged attack against the target enemy.
     */
    executeRangedAttack(enemy: any): void { this.combatOrchestrator.executeRangedAttack(enemy); }

    /**
     * Ends the ranged attack phase.
     */
    endRangedPhase(): void { this.combatOrchestrator.endRangedPhase(); }

    /**
     * Grants fame to the hero.
     */
    gainFame(amount: number): void { this.heroController.gainFame(amount); }

    /**
     * Gets the emoji representation of a mana color.
     */
    getManaEmoji(color: string): string { return this.heroController.getManaEmoji(color); }
    /**
     * Updates hero's mana inventory display.
     */
    updateHeroMana(): void { this.heroController.updateHeroMana(); }
    /**
     * Applies healing effect to the hero.
     */
    applyHealing(): boolean { return this.heroController.applyHealing(); }

    /**
     * Executes the rest action.
     */
    rest(): void { this.phaseManager.rest(); }

    /**
     * Count how many hand cards are playable with current mana
     * Delegates to ManaSource.getPlayableCardsCount()
     */
    getPlayableCardsCount(): { playable: number; total: number } {
        return this.manaSource?.getPlayableCardsCount(this.hero?.hand || []) ?? { playable: 0, total: 0 };
    }

    /**
     * Ends the current turn.
     */
    endTurn(): void { this.phaseManager.endTurn(); try { this.accessibilityManager.announce('Zug beendet', false); } catch (e) { /* ignore */ } }

    /**
     * Renders the hero's hand in the UI.
     */
    renderHand(): void {
        this.renderController.renderHand();
    }

    /**
     * Renders the mana source and current mana inventory in the UI.
     */
    renderMana(): void {
        this.renderController.renderMana();
    }

    /**
     * Updates all HUD stats, movement points, and unit displays.
     */
    updateStats(): void { this.renderController.updateStats(); }

    /**
     * Renders the entire game state (map, heroes, enemies).
     */
    render(): void {
        if (this.hexGrid && typeof this.hexGrid.render === 'function') {
            this.hexGrid.render(this.hero, this.enemies);
        }
        this.updateStats();
    }


    /**
     * Set up listeners for visual effects (Game Juice)
     */
    private setupVisualEffectsListeners(): void {
        eventBus.on(GAME_EVENTS.LOG_ADDED, (data: any) => {
            if (data.type === 'error' && (data.message.includes('Verletzung') || data.message.includes('Damage'))) {
                this.particleSystem.triggerShake(5, 0.4);
                this.haptics(50);
            }
        });

        eventBus.on(GAME_EVENTS.HERO_MOVE_STEP, (data: any) => {
            const pixel = this.hexGrid.axialToPixel(data.from.q, data.from.r);
            this.particleSystem.dustCloudEffect(pixel.x, pixel.y);
            const newPixel = this.hexGrid.axialToPixel(data.to.q, data.to.r);
            this.particleSystem.trailEffect(newPixel.x, newPixel.y, '#8b5cf6');
        });

        eventBus.on(GAME_EVENTS.COMBAT_BLOCK, (data: any) => {
            const pixel = this.hexGrid.axialToPixel(data.enemyPos.q, data.enemyPos.r);
            this.particleSystem.shieldBlockEffect(pixel.x, pixel.y);
            this.particleSystem.createFloatingText(pixel.x, pixel.y - 30, 'BLOCK!', '#60a5fa');
        });

        eventBus.on(GAME_EVENTS.COMBAT_DAMAGE, (data: any) => {
            const pixel = this.hexGrid.axialToPixel(data.targetPos.q, data.targetPos.r);
            this.particleSystem.damageSplatter(pixel.x, pixel.y, data.amount);
            this.particleSystem.createDamageNumber(pixel.x, pixel.y, data.amount, data.amount >= 5);
            if (data.amount >= 3) {
                this.particleSystem.triggerShake(data.amount, 0.3);
                this.haptics(Math.min(100, data.amount * 20));
            }
        });
    }

    /**
     * Triggers visual feedback for damage
     */
    triggerDamageFeedback(x: number, y: number, amount: number): void {
        if (this.particleSystem) {
            this.particleSystem.createDamageNumber(x, y, amount, amount > 3);
            this.particleSystem.triggerShake(amount * 2, 0.3);
        }
    }

}
