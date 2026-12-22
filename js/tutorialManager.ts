/**
 * The guided tutorial: runs the steps of the game's chapter
 * (js/tutorial/chapters.ts). Info steps move on with "Weiter";
 * action steps watch the game state (polled) and move on once the player has
 * done what they ask.
 */
import { t } from './i18n/index';
import { tutorialCardUsable } from './tutorial/cardLock';
import { CHAPTERS, chapterNumber } from './tutorial/chapters';
import { markChaptersDone, saveChapterDone } from './tutorial/progress';
import { GuidedStep, TutorialFocus, StepEntry } from './tutorial/tutorialSteps';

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
    private chapter = 1;
    private highlightedElements: HTMLElement[] = [];
    private boundOnKeyDown: ((e: KeyboardEvent) => void) | null = null;
    private pollTimer: ReturnType<typeof setInterval> | null = null;
    private focusKey = '';
    private stepEntry: StepEntry = { hand: [] };
    private glowTimer: ReturnType<typeof setInterval> | null = null;

    constructor(game: any) {
        this.game = game;
        this.currentStep = 0;
        this.isActive = false;
        this.steps = CHAPTERS[this.chapter].steps();
    }

    isRunning(): boolean {
        return this.isActive;
    }

    /** Which cards the current step lets the player use (null = all). */
    currentAllow(): import('./tutorial/cardLock').CardAllow | null {
        if (!this.isActive) return null;
        return this.steps[this.currentStep]?.allow ?? null;
    }

    /** Dim the hand cards the current step does not use. */
    private markLockedCards(): void {
        const hand: any[] = this.game?.hero?.hand || [];
        // A step about the hand itself shows the cards in colour (clicks are
        // still refused through currentAllow, the class is only the look).
        const showCards = !!this.steps[this.currentStep]?.showCards;
        document.querySelectorAll<HTMLElement>('#hand-cards .mk-card[data-index]').forEach((el) => {
            const card = hand[Number(el.dataset.index)];
            el.classList.toggle('mk-card--locked', !showCards && !!card && !tutorialCardUsable(this.game, card));
        });
    }

    private clearLockedCards(): void {
        document.querySelectorAll('.mk-card--locked').forEach((el) => el.classList.remove('mk-card--locked'));
    }

    start(): void {
        if (this.isActive) return;
        // The game starts the tutorial on a delay; a page (or test
        // environment) torn down meanwhile has no document left.
        if (typeof document === 'undefined') return;
        const chapter = chapterNumber(this.game?.chapter);
        if (chapter !== this.chapter) {
            this.chapter = chapter;
            this.steps = CHAPTERS[chapter].steps();
        }
        this.createTutorialUI();
        this.isActive = true;
        this.currentStep = 0;
        // While the box is open it is the one voice: css/tutorial.css hides
        // the coach strip, the action-bar hints and the log.
        document.body.classList.add('tutorial-running');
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

    /** Closes the guide; the game stays and can be played on freely. T starts over. */
    skip(): void {
        this.freeDice();
        this.close();
    }

    /** Free play after the guide: the source rolls again. */
    private freeDice(): void {
        this.game?.manaSource?.fixDice?.(null);
    }

    private markCompleted(): void {
        // First, so that an old mark is not read as chapter 1 done.
        saveChapterDone(this.chapter);
        try { localStorage.setItem('mk_tutorial_completed', 'true'); } catch { /* no storage available */ }
    }

    /** The last step's second button: on to the next chapter, a fresh game. */
    startNextChapter(): void {
        const next = this.steps[this.currentStep]?.nextChapter;
        if (!next) return;
        this.markCompleted();
        this.game?.showTutorial?.(next);
    }

    complete(): void {
        this.markCompleted();
        this.freeDice();
        this.close();
        if (this.game.showToast) {
            this.game.showToast(t('tutorial.completed'), 'success');
        }
    }

    /** Closes the box (a new game started). */
    stop(): void {
        this.close();
    }

    private close(): void {
        this.isActive = false;
        document.body.classList.remove('tutorial-running');
        this.stopPolling();
        this.clearHighlight();
        this.clearLockedCards();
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
        this.stepEntry = { hand: (this.game?.hero?.hand || []).map((c: any) => c.id) };
        this.renderStep(step);
        if (step.doneWhen) {
            this.pollTimer = setInterval(() => this.poll(), POLL_MS);
        }
    }

    /** Language changed: same step, new words. */
    refreshTexts(): void {
        const step = this.steps[this.currentStep];
        if (this.isActive && step) this.renderStep(step);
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
        this.showOffTrack(step);
        this.showProgress(step);
        this.markLockedCards();
        this.publishBoxBottom();
        this.placeSpotlight();
    }

    /**
     * Phone and tablet: the right drawer opens below the box
     * (css/tutorial.css), so it needs to know where the box ends.
     */
    private publishBoxBottom(): void {
        const bottom = this.tutorialBox?.getBoundingClientRect?.().bottom;
        if (bottom > 0) document.body.style.setProperty('--tutorial-bottom', `${Math.round(bottom)}px`);
    }

    /**
     * Phone and tablet: the mana source and the fight sit in a drawer. Open
     * it when the step points into it or a fight is on, else out of the way.
     */
    private moveDrawer(selector?: string): void {
        if (typeof window === 'undefined' || window.innerWidth >= 1100) return;
        const drawer = document.querySelector('.hud-right');
        if (!drawer) return;
        const open = !!this.game?.combat || !!(selector && document.querySelector(selector)?.closest('.hud-right'));
        drawer.classList.toggle('expanded', open);
        document.getElementById('hud-right-toggle')?.setAttribute('aria-expanded', String(open));
    }

    /** Live count for fight steps: "Block: 1 von 2", ✓ once enough. */
    private showProgress(step: GuidedStep): void {
        const el = document.getElementById('tutorial-progress');
        if (!el) return;
        let p = null;
        try { p = step.progress?.(this.game) ?? null; } catch { p = null; }
        if (!p) {
            el.style.display = 'none';
            el.textContent = '';
            return;
        }
        const done = p.have >= p.need;
        el.textContent = `${t(p.key, { have: p.have, need: p.need })}${done ? ' ✓' : ''}`;
        el.style.color = done ? '#4ade80' : '#fbbf24';
        el.style.display = 'block';
    }

    /**
     * Off the planned path: say so and offer to undo. If undo cannot help
     * any more (nothing left to take back, or the step says it is stuck),
     * offer to start the tutorial over instead.
     */
    private showOffTrack(step: GuidedStep): void {
        const box = document.getElementById('tutorial-offtrack');
        if (!box) return;
        let off = false;
        let stuck = false;
        try { off = !!step.offTrack?.(this.game, this.stepEntry); } catch { off = false; }
        try { stuck = !!step.stuck?.(this.game); } catch { stuck = false; }
        const am = this.game?.actionManager;
        const canUndo = typeof am?.canUndo === 'function' ? am.canUndo() : true;
        if (off && !canUndo) stuck = true;
        const text = document.getElementById('tutorial-offtrack-text');
        const undoBtn = document.getElementById('tutorial-undo-btn');
        const restartBtn = document.getElementById('tutorial-restart-btn');
        if (text) text.textContent = t(stuck ? 'tutorial.stuck.text' : 'tutorial.offTrack.text');
        if (undoBtn) undoBtn.style.display = stuck ? 'none' : 'inline-block';
        if (restartBtn) restartBtn.style.display = stuck ? 'inline-block' : 'none';
        const show = off || stuck;
        if (show && box.style.display !== 'block') {
            box.classList.remove('mk-attention');
            void box.offsetWidth; // restart the animation
            box.classList.add('mk-attention');
        }
        box.style.display = show ? 'block' : 'none';
    }

    /** The stuck box's button: this chapter again from step 1. */
    restartTutorial(): void {
        try { this.game?.showTutorial?.(this.chapter); } catch { /* keep the page usable */ }
    }

    /** The off-track box's button: undo the last move or card. */
    undoLast(): void {
        try { this.game?.actionManager?.undoLastAction?.(); } catch { /* nothing to undo */ }
        const step = this.steps[this.currentStep];
        if (step) this.showOffTrack(step);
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
        // "Do it in the game" once, at the first step that waits for the player.
        const firstAction = this.steps.findIndex((s) => s.doneWhen);
        if (shortcutHint) shortcutHint.textContent = step.doneWhen && this.currentStep === firstAction ? t('tutorial.hint.doIt') : '';
        this.positionTutorialBox(step.tutorialBoxPosition || 'top');

        this.showChapterChoice();
        this.focusKey = '';
        this.showOffTrack(step);
        this.showProgress(step);
        this.publishBoxBottom();
        this.applyFocus(step);
        this.markLockedCards();
        if (this.currentStep === 0) this.showWelcomeAnimation();
        if (this.currentStep === this.steps.length - 1) this.showCompletionConfetti();

        // Action steps move on by themselves: no "Weiter" there.
        if (nextBtn) {
            nextBtn.style.display = step.doneWhen ? 'none' : 'inline-block';
            nextBtn.textContent = this.currentStep >= this.steps.length - 1 ? t('tutorial.btn.start') : t('tutorial.btn.next');
        }
        const chapterBtn = document.getElementById('tutorial-chapter-btn');
        if (chapterBtn) {
            chapterBtn.style.display = step.nextChapter ? 'inline-block' : 'none';
            if (step.nextChapter) {
                chapterBtn.dataset.i18n = `tutorial.btn.chapter${step.nextChapter}`;
                chapterBtn.textContent = t(chapterBtn.dataset.i18n);
            }
        }
        // The next chapter is the way on; "Fertig" steps back beside it.
        nextBtn?.classList.toggle('is-secondary', !!step.nextChapter);
        // Nothing left to skip on the last step.
        const skipBtn = document.getElementById('tutorial-skip-btn');
        if (skipBtn) skipBtn.style.display = this.currentStep >= this.steps.length - 1 ? 'none' : 'inline-block';
        if (prevBtn) {
            prevBtn.style.display = this.currentStep > 0 && !step.doneWhen ? 'inline-block' : 'none';
        }
    }

    /** The first step offers all chapters; the running one is marked. */
    private showChapterChoice(): void {
        const row = document.getElementById('tutorial-chapters');
        if (!row) return;
        row.style.display = this.currentStep === 0 ? 'flex' : 'none';
        row.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
            if (Number(btn.dataset.chapter) === this.chapter) btn.setAttribute('aria-current', 'true');
            else btn.removeAttribute('aria-current');
        });
        markChaptersDone();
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
        this.moveDrawer(selector);
        this.clearHighlight();
        if (selector) this.highlightElement(selector);
        if (focus?.hexes?.length) {
            this.game?.hexGrid?.setTutorialHexes?.(focus.hexes);
            this.startGlow();
        }
    }

    /** Redraw the map while a hex glows, so it shows at once and pulses. */
    private startGlow(): void {
        this.redrawMap();
        if (this.glowTimer) return;
        this.glowTimer = setInterval(() => this.redrawMap(), 50);
    }

    private stopGlow(): void {
        if (!this.glowTimer) return;
        clearInterval(this.glowTimer);
        this.glowTimer = null;
        this.redrawMap();
    }

    private redrawMap(): void {
        try { this.game?.hexGrid?.render?.(this.game.hero, this.game.enemies); } catch { /* no canvas */ }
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
                        from { opacity: 0; translate: 0 20px; }
                        to { opacity: 1; translate: 0 0; }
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
        // The page's particle system (UI overlay) has effects, no raw emit.
        try {
            this.game.particleSystem?.victoryRainEffect?.(window.innerWidth, window.innerHeight);
        } catch { /* effects are optional */ }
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

        // First step: pick a chapter
        const chapters = document.createElement('div');
        chapters.id = 'tutorial-chapters';
        for (const n of Object.keys(CHAPTERS)) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.chapter = n;
            btn.dataset.i18n = `page.chapter${n}`;
            btn.textContent = t(btn.dataset.i18n);
            btn.onclick = () => {
                if (Number(n) !== this.chapter) this.game?.showTutorial?.(Number(n));
            };
            chapters.appendChild(btn);
        }
        this.tutorialBox.appendChild(chapters);

        // Shortcut hint
        const shortcutHint = document.createElement('div');
        shortcutHint.id = 'tutorial-shortcut-hint';
        shortcutHint.style.fontSize = '0.8rem';
        shortcutHint.style.color = '#9ca3af';
        shortcutHint.style.marginTop = '8px';
        shortcutHint.style.fontStyle = 'italic';
        shortcutHint.style.minHeight = '1.2em';
        this.tutorialBox.appendChild(shortcutHint);

        // Fight steps: live count (block 1 of 2)
        const progress = document.createElement('div');
        progress.id = 'tutorial-progress';
        progress.setAttribute('aria-live', 'polite');
        progress.style.display = 'none';
        progress.style.marginTop = '8px';
        progress.style.fontWeight = '700';
        progress.style.fontSize = '1rem';
        this.tutorialBox.appendChild(progress);

        // Off the planned path: a short note and an undo button
        const offTrack = document.createElement('div');
        offTrack.id = 'tutorial-offtrack';
        offTrack.setAttribute('role', 'alert');
        offTrack.style.display = 'none';
        offTrack.style.marginTop = '10px';
        offTrack.style.padding = '8px 10px';
        offTrack.style.borderRadius = '8px';
        offTrack.style.background = 'rgba(251, 191, 36, 0.12)';
        offTrack.style.border = '1px solid rgba(251, 191, 36, 0.5)';
        offTrack.style.fontSize = '0.9rem';
        const offText = document.createElement('div');
        offText.id = 'tutorial-offtrack-text';
        offText.textContent = t('tutorial.offTrack.text');
        offTrack.appendChild(offText);
        const undoBtn = document.createElement('button');
        undoBtn.id = 'tutorial-undo-btn';
        undoBtn.textContent = t('tutorial.offTrack.undo');
        this.styleButton(undoBtn, '#d97706');
        undoBtn.style.marginTop = '8px';
        undoBtn.onclick = () => this.undoLast();
        offTrack.appendChild(undoBtn);
        const restartBtn = document.createElement('button');
        restartBtn.id = 'tutorial-restart-btn';
        restartBtn.textContent = t('tutorial.stuck.restart');
        this.styleButton(restartBtn, '#d97706');
        restartBtn.style.marginTop = '8px';
        restartBtn.style.display = 'none';
        restartBtn.onclick = () => this.restartTutorial();
        offTrack.appendChild(restartBtn);
        this.tutorialBox.appendChild(offTrack);

        // Button container
        const btnContainer = document.createElement('div');
        btnContainer.style.display = 'flex';
        btnContainer.style.gap = '8px';
        btnContainer.style.marginTop = '20px';
        btnContainer.style.justifyContent = 'center';
        btnContainer.style.flexWrap = 'wrap';

        const prevBtn = document.createElement('button');
        prevBtn.innerText = t('tutorial.btn.prev');
        prevBtn.dataset.i18n = 'tutorial.btn.prev';
        prevBtn.id = 'tutorial-prev-btn';
        prevBtn.style.display = 'none';
        prevBtn.onclick = () => this.prevStep();
        this.styleButton(prevBtn, '#6b7280');

        const nextBtn = document.createElement('button');
        nextBtn.innerText = t('tutorial.btn.next');
        nextBtn.dataset.i18n = 'tutorial.btn.next';
        nextBtn.id = 'tutorial-next-btn';
        nextBtn.onclick = () => this.nextStep();
        this.styleButton(nextBtn, '#3b82f6');

        const skipBtn = document.createElement('button');
        skipBtn.innerText = t('tutorial.btn.skip');
        skipBtn.dataset.i18n = 'tutorial.btn.skip';
        skipBtn.id = 'tutorial-skip-btn';
        skipBtn.onclick = () => this.skip();
        this.styleButton(skipBtn, '#ef4444');


        const chapterBtn = document.createElement('button');
        chapterBtn.innerText = t('tutorial.btn.chapter2');
        chapterBtn.dataset.i18n = 'tutorial.btn.chapter2';
        chapterBtn.id = 'tutorial-chapter-btn';
        chapterBtn.style.display = 'none';
        chapterBtn.onclick = () => this.startNextChapter();
        this.styleButton(chapterBtn, '#3b82f6');

        btnContainer.appendChild(chapterBtn);
        btnContainer.appendChild(prevBtn);
        btnContainer.appendChild(nextBtn);
        btnContainer.appendChild(skipBtn);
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
        // A glow around the focus only: the rest of the screen stays readable.
        this.spotlight.style.boxShadow = '0 0 0 3px #fbbf24, 0 0 24px 4px rgba(251, 191, 36, 0.55)';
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

            this.placeSpotlight();
        }
    }

    /** The glow follows its element (the drawer and the hand can move). */
    private placeSpotlight(): void {
        const element = this.highlightedElements[0];
        if (element?.isConnected && this.spotlight) {
            const rect = element.getBoundingClientRect();
            this.spotlight.style.display = rect.width > 0 ? 'block' : 'none';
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
        this.stopGlow();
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
        this.tutorialBox.style.left = '50%';
        this.tutorialBox.style.maxWidth = '420px';
        this.tutorialBox.style.maxHeight = '';
        this.tutorialBox.style.overflowY = '';
        this.tutorialBox.style.transform = 'translateX(-50%)';
        this.tutorialBox.classList.remove('tutorial-box--docked');
        if (this.dockBox()) return;

        if (position === 'top') {
            this.tutorialBox.style.top = '20px';
        } else if (position === 'bottom') {
            this.tutorialBox.style.bottom = '20px';
        } else if (position === 'center') {
            this.tutorialBox.style.top = '50%';
            this.tutorialBox.style.transform = 'translate(-50%, -50%)';
        }
    }

    /**
     * On a desktop-sized screen the box sits in the left column: below the
     * hero and movement panels where there is room, else over them (lower
     * screens). The header, the map, the hand and the combat panel stay
     * visible. Returns false on small or mobile screens, which keeps the
     * top/bottom/center placement.
     */
    private dockBox(): boolean {
        if (typeof window === 'undefined' || window.innerWidth < 1100 || window.innerHeight < 600) return false;
        const box = this.tutorialBox;
        const rectOf = (sel: string) => {
            const r = document.querySelector(sel)?.getBoundingClientRect();
            return r && r.height > 0 ? r : null;
        };
        const below = rectOf('.movement-panel');
        const column = rectOf('.hud-left');
        if (!below || !column) return false;
        // Only what lies under the left column limits the box.
        const roomFrom = (top: number) => {
            let bottom = window.innerHeight;
            for (const sel of ['#action-bar', '#played-cards', '#hand-cards']) {
                const r = rectOf(sel);
                if (r && r.top > top && r.left < column.right) bottom = Math.min(bottom, r.top);
            }
            return bottom - 12 - top;
        };
        let top = below.bottom + 12;
        let room = roomFrom(top);
        if (room < 220) {
            top = column.top + 8;
            room = roomFrom(top);
        }
        if (room < 220) return false;
        box.classList.add('tutorial-box--docked');
        // Same width as the hero window above it.
        box.style.left = `${Math.round(below.left)}px`;
        box.style.top = `${top}px`;
        box.style.transform = 'none';
        box.style.maxWidth = `${Math.round(below.width)}px`;
        box.style.maxHeight = `${room}px`;
        box.style.overflowY = 'auto';
        return true;
    }

    static reset(): void {
        localStorage.removeItem('mk_tutorial_completed');
        localStorage.removeItem('mk_chapters_done');
    }

    static hasCompleted(): boolean {
        if (typeof localStorage === 'undefined') return false;
        return localStorage.getItem('mk_tutorial_completed') === 'true';
    }
}