import { t } from '../i18n/index';

/**
 * Orchestrates rendering of game state into the UI.
 * Acts as a bridge between the core Game class and specialized UI renderers.
 */
export class RenderController {
    private game: any;

    constructor(game: any) {
        this.game = game;
    }

    /**
     * Renders the hero's hand cards.
     */
    renderHand(): void {
        if (this.game.ui) {
            this.game.ui.renderHandCards(
                this.game.hero.hand,
                (index: number, card: any, useStrong?: boolean) => this.game.interactionController.handleCardClick(index, card, !!useStrong),
                (index: number, card: any) => this.game.interactionController.handleCardRightClick(index, card)
            );
        }
    }

    /**
     * Renders the mana source (dice).
     */
    renderMana(): void {
        if (this.game.ui) {
            this.game.ui.renderManaSource(
                this.game.manaSource,
                (index: number, color: string) => this.game.interactionController.handleManaClick(index, color)
            );
        }
    }

    /**
     * Updates the phase indicator text and hint.
     */
    updatePhaseIndicator(): void {
        // The turn number in the top bar ("Zug N") follows every update.
        this.game.phaseManager?.updateTurnUI?.();
        const phaseText = document.querySelector('.phase-text') as HTMLElement;
        const phaseHint = document.getElementById('phase-hint') as HTMLElement;

        if (!phaseText || !phaseHint) return; // Guard

        // Hints
        const hints: Record<string, string> = {
            block: t('ui.hints.block'),
            damage: t('ui.hints.damage'),
            attack: t('ui.hints.attack'),
            end: t('ui.hints.end')
        };

        const phaseNames: Record<string, string> = {
            block: t('ui.phases.block'),
            damage: t('ui.phases.damage'),
            attack: t('ui.phases.attack'),
            end: t('combat.combatEnded')
        };

        if (this.game.combat) {
            // Combat Phases
            phaseText.textContent = phaseNames[this.game.combat.phase] || t('ui.phases.combat');
            phaseHint.textContent = hints[this.game.combat.phase] || '';
        } else if (this.game.movementMode) {
            // Movement Mode
            phaseText.textContent = t('ui.labels.movement');
            phaseHint.textContent = t('ui.hints.movement', { points: this.game.hero.movementPoints });
        } else {
            // Standard
            phaseText.textContent = t('ui.phases.exploration');
            phaseHint.textContent = t('ui.hints.exploration');
        }
    }

    /**
     * Orchestrates the update of all HUD stats and contextual buttons.
     */
    updateStats(): void {
        if (!this.game.ui) return;

        this.game.ui.updateHeroStats(this.game.hero);
        this.game.ui.updateMovementPoints(this.game.hero.movementPoints);

        const actionPanel = document.getElementById('action-panel');
        if (actionPanel) {
            const healBtn = document.getElementById('heal-btn');
            const healVisible = !!healBtn && healBtn.style.display === 'block';
            actionPanel.classList.toggle('is-visible', healVisible);
        }
    }
}
