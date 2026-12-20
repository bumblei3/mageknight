/**
 * The guided tutorial: steps over the tutorial scenario (js/scenarios/Tutorial.ts,
 * steps in js/tutorial/tutorialSteps.ts). Info steps move on with "Weiter";
 * action steps watch the game state (polled) and move on once the player has
 * done what they ask.
 */
import { t } from './i18n/index';
import { buildGuidedSteps, GuidedStep, TutorialFocus } from './tutorial/tutorialSteps';

// Set by "Nicht mehr zeigen": the tutorial no longer opens by itself on a first visit.
const HIDDEN_KEY = 'mk_tutorial_hidden';
const POLL_MS = 300;

export default class TutorialManager {
    private game: any;
    private currentStep: number;
    private isActive: boolean;
    public overlay: any;
    public tutorialBox: any;
    public spotlight: any;
    public stepIndicator: any;
    public steps: GuidedStep[] = [];
    private highlightedElements: HTMLElement[] = [];
    private boundOnKeyDown: ((e: KeyboardEvent) => void) | null = null;
    private pollTimer: ReturnType<typeof setInterval> | null = null;
    private focusKey = '';

    constructor(game: any) {
        this.game = game;
        this.currentStep = 0;
        this.isActive = false;
        this.steps = buildGuidedSteps();
    }

    isRunning(): boolean {
        return this.isActive;
    }

    start(): void {
        if (this.isActive) return;
        this.createTutorialUI();
        this.isActive = true;
        this.currentStep = 0;
        this.bindKeyboardShortcuts();
        this.showStep(0);
    }

    nextStep(): void {
        if (!this.isActive) return;
        this.showStep(this.currentStep + 1);
    }

    prevStep(): void {
        if (!this.isActive || this.currentStep <= 0) return;
        // Only back to an info step: action steps would skip ahead at once.
        let i = this.currentStep - 1;
        while (i > 0 && this.steps[i].doneWhen) i--;
        this.showStep(i);
    }

    /** Leaves the tutorial for the scenario selection; it opens again with T or the help page. */
    skip(): void {
        this.close();
        this.leaveTutorialGame();
    }

    /** Like skip, and the tutorial no longer opens by itself ("Nicht mehr zeigen"). */
    hideForGood(): void {
        try { localStorage.setItem(HIDDEN_KEY, 'true'); } catch { /* no storage available */ }
        this.skip();
    }

    complete(): void {
        try { localStorage.setItem('mk_tutorial_completed', 'true'); } catch { /* no storage available */ }
        this.close();
        if (this.game.showToast) {
            this.game.showToast(t('tutorial.completed'), 'success');
        }
        this.leaveTutorialGame();
    }

    /** Closes the box without leaving the game (a new game started). */
    stop(): void {
        this.close();
    }

    private leaveTutorialGame(): void {
        if (this.game?.scenarioManager?.getCurrentScenario?.()?.tutorial && typeof this.game.stopGame === 'function') {
            this.game.stopGame();
        }
    }

    private close(): void {
        this.isActive = false;
        this.stopPolling();
        this.clearHighlight();
        this.unbindKeyboardShortcuts();
        if (this.overlay && this.overlay.parentNode) {
            this.overlay.parentNode.removeChild(this.overlay);
        }
        if (this.spotlight && this.spotlight.parentNode) {
            this.spotlight.parentNode.removeChild(this.spotlight);
        }
    }

    private bindKeyboardShortcuts(): void {
        this.boundOnKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
        document.addEventListener('keydown', this.boundOnKeyDown);
    }

    private unbindKeyboardShortcuts(): void {
        if (this.boundOnKeyDown) {
            document.removeEventListener('keydown', this.boundOnKeyDown);
            this.boundOnKeyDown = null;
        }
    }

    private handleKeyDown(e: KeyboardEvent): void {
        if (!this.isActive) return;
        const step = this.steps[this.currentStep];
        // Enter / arrows page through info steps only: on an action step
        // Enter is the game's (confirm movement) and must reach it.
        if (e.key === 'Escape') {
            e.preventDefault();
            this.skip();
            return;
        }
        if (step?.doneWhen) return;
        if (e.key === 'ArrowRight' || e.key === 'Enter') {
            e.preventDefault();
            this.nextStep();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            this.prevStep();
        }
    }

    private stopPolling(): void {
        if (this.pollTimer) {
            clearInterval(this.pollTimer);
            this.pollTimer = null;
        }
    }

    showStep(stepIndex: number): void {
        if (!this.isActive) return;
        this.stopPolling();
        const step = this.steps[stepIndex];
        if (!step) {
            this.complete();
            return;
        }
        this.currentStep = stepIndex;
        // Already done (the player went ahead): straight on.
        if (step.doneWhen && this.safeCheck(step)) {
            this.showStep(stepIndex + 1);
            return;
        }
        this.renderStep(step);
        if (step.doneWhen) {
            this.pollTimer = setInterval(() => this.poll(), POLL_MS);
        }
    }

    private safeCheck(step: GuidedStep): boolean {
        try { return !!step.doneWhen?.(this.game); } catch { return false; }
    }

    private poll(): void {
        if (!this.isActive) { this.stopPolling(); return; }
        const step = this.steps[this.currentStep];
        if (!step) return;
        if (this.safeCheck(step)) {
            this.nextStep();
            return;
        }
        this.applyFocus(step);
    }

    private renderStep(step: GuidedStep): void {
        if (!this.tutorialBox) return;
        if (this.stepIndicator) {
            this.stepIndicator.textContent = `${this.currentStep + 1} / ${this.steps.length}`;
        }
        const titleEl = document.getElementById('tutorial-title');
        const contentEl = document.getElementById('tutorial-content');
        const nextBtn = document.getElementById('tutorial-next-btn');
        const prevBtn = document.getElementById('tutorial-prev-btn');
        const shortcutHint = document.getElementById('tutorial-shortcut-hint');
        if (titleEl) titleEl.textContent = t(step.titleKey);
        if (contentEl) contentEl.textContent = t(step.textKey);
        if (shortcutHint) shortcutHint.textContent = step.doneWhen ? t('tutorial.hint.doIt') : '';
        this.positionTutorialBox(step.tutorialBoxPosition || 'top');

        this.focusKey = '';
        this.applyFocus(step);
        if (this.currentStep === 0) this.showWelcomeAnimation();
        if (this.currentStep === this.steps.length - 1) this.showCompletionConfetti();

        // Action steps move on by themselves: no "Weiter" there.
        if (nextBtn) {
            nextBtn.style.display = step.doneWhen ? 'none' : 'inline-block';
            nextBtn.textContent = this.currentStep >= this.steps.length - 1 ? t('tutorial.btn.start') : t('tutorial.btn.next');
        }
        if (prevBtn) {
            prevBtn.style.display = this.currentStep > 0 && !step.doneWhen ? 'inline-block' : 'none';
        }
    }

    /** Lights up what the step points at now; redone only when it changes. */
    private applyFocus(step: GuidedStep): void {
        let focus: TutorialFocus | null = null;
        try { focus = step.focus ? step.focus(this.game) : null; } catch { focus = null; }
        const selector = focus?.card ? this.cardSelector(focus.card) : focus?.selector;
        const key = JSON.stringify([selector || '', focus?.hexes || []]);
        // A re-rendered hand replaces the card element: light it again.
        const el = selector ? document.querySelector(selector) : null;
        if (key === this.focusKey && (!el || (el as HTMLElement).dataset.tutorialHighlight === 'true')) return;
        this.focusKey = key;
        this.clearHighlight();
        if (selector) this.highlightElement(selector);
        if (focus?.hexes?.length) this.game?.hexGrid?.setTutorialHexes?.(focus.hexes);
    }

    private showWelcomeAnimation(): void {
        if (this.tutorialBox) {
            this.tutorialBox.style.animation = 'tutorial-pop-in 0.5s ease-out';
            // Add keyframe if not exists
            if (!document.getElementById('tutorial-animations')) {
                const style = document.createElement('style');
                style.id = 'tutorial-animations';
                style.textContent = `
                    @keyframes tutorial-pop-in {
                        from { opacity: 0; transform: translate(-50%, 20px) scale(0.9); }
                        to { opacity: 1; transform: translate(-50%, 0) scale(1); }
                    }
                    @keyframes tutorial-pulse {
                        0%, 100% { box-shadow: 0 0 0 4px #3b82f6, 0 0 0 8px rgba(59, 130, 246, 0.3); }
                        50% { box-shadow: 0 0 0 6px #3b82f6, 0 0 0 12px rgba(59, 130, 246, 0.5); }
                    }
                `;
                document.head.appendChild(style);
            }
        }
    }

    private showCompletionConfetti(): void {
        if (!this.game.particleSystem) return;
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;
        for (let i = 0; i < 30; i++) {
            const angle = (i / 30) * Math.PI * 2;
            const velocity = 150 + Math.random() * 100;
            this.game.particleSystem.engine.emit('confetti', {
                x: centerX,
                y: centerY,
                count: 1,
                color: ['#3b82f6', '#10b981', '#fbbf24', '#ef4444', '#8b5cf6'][i % 5],
                velocity,
                angle,
                life: 2,
                size: 8,
                gravity: 200
            });
        }
    }

    private cardSelector(cardId: string): string | undefined {
        const index = (this.game?.hero?.hand || []).findIndex((c: any) => c.id === cardId);
        return index >= 0 ? `#hand-cards [data-index="${index}"]` : undefined;
    }

    createTutorialUI(): void {
        if (document.getElementById('tutorial-overlay')) {
            this.overlay = document.getElementById('tutorial-overlay');
            this.tutorialBox = document.getElementById('tutorial-box');
            this.spotlight = document.getElementById('tutorial-spotlight');
            this.stepIndicator = document.getElementById('tutorial-step-indicator');
            return;
        }

        this.overlay = document.createElement('div');
        this.overlay.id = 'tutorial-overlay';
        this.overlay.style.position = 'fixed';
        this.overlay.style.top = '0';
        this.overlay.style.left = '0';
        this.overlay.style.width = '100%';
        this.overlay.style.height = '100%';
        this.overlay.style.pointerEvents = 'none';
        this.overlay.style.zIndex = '9999';

        this.tutorialBox = document.createElement('div');
        this.tutorialBox.id = 'tutorial-box';
        this.tutorialBox.className = 'tutorial-box';
        this.tutorialBox.style.position = 'absolute';
        this.tutorialBox.style.bottom = '20px';
        this.tutorialBox.style.left = '50%';
        this.tutorialBox.style.transform = 'translateX(-50%)';
        this.tutorialBox.style.backgroundColor = 'rgba(0, 0, 0, 0.95)';
        this.tutorialBox.style.color = 'white';
        this.tutorialBox.style.padding = '24px';
        this.tutorialBox.style.borderRadius = '12px';
        this.tutorialBox.style.pointerEvents = 'auto';
        this.tutorialBox.style.maxWidth = '420px';
        this.tutorialBox.style.boxShadow = '0 10px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(59, 130, 246, 0.3)';
        this.tutorialBox.style.border = '2px solid #3b82f6';
        this.tutorialBox.style.fontFamily = 'inherit';

        // Title
        const title = document.createElement('h3');
        title.id = 'tutorial-title';
        title.style.margin = '0 0 12px 0';
        title.style.fontSize = '1.25rem';
        title.style.color = '#3b82f6';
        this.tutorialBox.appendChild(title);

        // Content
        const content = document.createElement('div');
        content.id = 'tutorial-content';
        content.style.lineHeight = '1.7';
        content.style.fontSize = '1rem';
        this.tutorialBox.appendChild(content);

        // Shortcut hint
        const shortcutHint = document.createElement('div');
        shortcutHint.id = 'tutorial-shortcut-hint';
        shortcutHint.style.fontSize = '0.8rem';
        shortcutHint.style.color = '#9ca3af';
        shortcutHint.style.marginTop = '8px';
        shortcutHint.style.fontStyle = 'italic';
        shortcutHint.style.minHeight = '1.2em';
        this.tutorialBox.appendChild(shortcutHint);

        // Button container
        const btnContainer = document.createElement('div');
        btnContainer.style.display = 'flex';
        btnContainer.style.gap = '8px';
        btnContainer.style.marginTop = '20px';
        btnContainer.style.justifyContent = 'center';
        btnContainer.style.flexWrap = 'wrap';

        const prevBtn = document.createElement('button');
        prevBtn.innerText = t('tutorial.btn.prev');
        prevBtn.id = 'tutorial-prev-btn';
        prevBtn.style.display = 'none';
        prevBtn.onclick = () => this.prevStep();
        this.styleButton(prevBtn, '#6b7280');

        const nextBtn = document.createElement('button');
        nextBtn.innerText = t('tutorial.btn.next');
        nextBtn.id = 'tutorial-next-btn';
        nextBtn.onclick = () => this.nextStep();
        this.styleButton(nextBtn, '#3b82f6');

        const skipBtn = document.createElement('button');
        skipBtn.innerText = t('tutorial.btn.skip');
        skipBtn.id = 'tutorial-skip-btn';
        skipBtn.onclick = () => this.skip();
        this.styleButton(skipBtn, '#ef4444');

        const neverBtn = document.createElement('button');
        neverBtn.innerText = t('tutorial.btn.never');
        neverBtn.id = 'tutorial-never-btn';
        neverBtn.onclick = () => this.hideForGood();
        this.styleButton(neverBtn, '#374151');

        btnContainer.appendChild(prevBtn);
        btnContainer.appendChild(nextBtn);
        btnContainer.appendChild(skipBtn);
        btnContainer.appendChild(neverBtn);
        this.tutorialBox.appendChild(btnContainer);

        // Step indicator
        this.stepIndicator = document.createElement('div');
        this.stepIndicator.id = 'tutorial-step-indicator';
        this.stepIndicator.style.textAlign = 'center';
        this.stepIndicator.style.marginTop = '12px';
        this.stepIndicator.style.fontSize = '0.85rem';
        this.stepIndicator.style.color = '#9ca3af';
        this.tutorialBox.appendChild(this.stepIndicator);

        // Spotlight element
        this.spotlight = document.createElement('div');
        this.spotlight.id = 'tutorial-spotlight';
        this.spotlight.style.position = 'fixed';
        this.spotlight.style.display = 'none';
        this.spotlight.style.pointerEvents = 'none';
        this.spotlight.style.zIndex = '9998';
        this.spotlight.style.boxShadow = '0 0 0 9999px rgba(0, 0, 0, 0.7)';
        this.spotlight.style.borderRadius = '8px';
        this.spotlight.style.transition = 'all 0.3s ease';
        document.body.appendChild(this.spotlight);

        document.body.appendChild(this.overlay);
        this.overlay.appendChild(this.tutorialBox);
    }

    private styleButton(btn: HTMLButtonElement, color: string): void {
        btn.style.padding = '10px 20px';
        btn.style.border = 'none';
        btn.style.borderRadius = '6px';
        btn.style.cursor = 'pointer';
        btn.style.fontSize = '0.95rem';
        btn.style.fontWeight = '600';
        btn.style.color = 'white';
        btn.style.backgroundColor = color;
        btn.style.transition = 'background-color 0.2s, transform 0.1s';
        btn.onmouseenter = () => { btn.style.transform = 'scale(1.02)'; btn.style.filter = 'brightness(1.1)'; };
        btn.onmouseleave = () => { btn.style.transform = 'scale(1)'; btn.style.filter = 'brightness(1)'; };
    }

    highlightElement(selector: string): void {
        const element = document.querySelector(selector) as HTMLElement;
        if (element) {
            element.style.zIndex = '10000';
            element.dataset.tutorialHighlight = 'true';
            element.style.boxShadow = '0 0 0 4px #3b82f6, 0 0 0 8px rgba(59, 130, 246, 0.3)';
            element.style.transition = 'box-shadow 0.3s ease';
            this.highlightedElements.push(element);

            const rect = element.getBoundingClientRect();
            this.spotlight.style.display = 'block';
            this.spotlight.style.top = `${rect.top - 8}px`;
            this.spotlight.style.left = `${rect.left - 8}px`;
            this.spotlight.style.width = `${rect.width + 16}px`;
            this.spotlight.style.height = `${rect.height + 16}px`;
            this.spotlight.style.borderRadius = '8px';
        }
    }

    clearHighlight(): void {
        // Canvas tutorial outlines (reachable-hex pulse) live outside the
        // DOM highlightedElements tracking — clear them here too. This runs
        // in renderStep() before onEnter, so same-step highlights survive.
        this.game?.hexGrid?.clearTutorialHexes?.();
        // Clear elements tracked in array
        this.highlightedElements.forEach(el => {
            el.style.zIndex = '';
            el.style.boxShadow = '';
            el.style.animation = '';
            delete el.dataset.tutorialHighlight;
        });
        // Also clear any elements that might have been highlighted outside our tracking
        const highlighted = document.querySelectorAll('[data-tutorial-highlight="true"]');
        highlighted.forEach(el => {
            const htmlEl = el as HTMLElement;
            htmlEl.style.zIndex = '';
            htmlEl.style.boxShadow = '';
            htmlEl.style.animation = '';
            delete htmlEl.dataset.tutorialHighlight;
        });
        this.highlightedElements = [];
        if (this.spotlight) {
            this.spotlight.style.display = 'none';
        }
    }

    positionTutorialBox(position: 'top' | 'bottom' | 'center'): void {
        if (!this.tutorialBox) return;
        this.tutorialBox.style.top = '';
        this.tutorialBox.style.bottom = '';
        this.tutorialBox.style.transform = 'translateX(-50%)';

        if (position === 'top') {
            this.tutorialBox.style.top = '20px';
        } else if (position === 'bottom') {
            this.tutorialBox.style.bottom = '20px';
        } else if (position === 'center') {
            this.tutorialBox.style.top = '50%';
            this.tutorialBox.style.transform = 'translate(-50%, -50%)';
        }
    }

    static reset(): void {
        localStorage.removeItem('mk_tutorial_completed');
        localStorage.removeItem(HIDDEN_KEY);
    }

    /** True once the player chose "Nicht mehr zeigen": no automatic start then. */
    static isHidden(): boolean {
        if (typeof localStorage === 'undefined') return false;
        return localStorage.getItem(HIDDEN_KEY) === 'true';
    }

    static hasCompleted(): boolean {
        if (typeof localStorage === 'undefined') return false;
        return localStorage.getItem('mk_tutorial_completed') === 'true';
    }
}