
/**
 * HeroController - Manages hero-related game logic.
 * Extracted from MageKnightGame to improve separation of concerns.
 */
export class HeroController {
    private game: any;

    constructor(game: any) {
        this.game = game;
    }

    /**
     * Award fame (no level-ups in the tutorial: the first comes at 10 fame).
     */
    gainFame(amount: number): void {
        if (!this.game.hero) return;
        this.game.hero.gainFame(amount);
    }

    /**
     * Heal a wound if healing points and wounds are available.
     */
    applyHealing(): boolean {
        if (!this.game.hero) {
            return false;
        }

        if (this.game.hero.healingPoints <= 0) {
            this.game.addLog('Keine Heilungspunkte verfügbar.', 'info');
            return false;
        }

        if (this.game.hero.wounds.length === 0) {
            this.game.addLog('Keine Verletzungen zum Heilen.', 'info');
            return false;
        }

        const success = this.game.hero.healWound(true);
        if (success) {
            this.game.addLog('Verletzung geheilt!', 'success');
            if (this.game.sound) this.game.sound.heal();
            this.game.updateStats();
            this.game.renderHand();
            // The "Heal" button goes with the last wound, and its tooltip with it.
            this.game.actionBarManager?.render?.();
            this.game.ui?.tooltipManager?.hideTooltip?.();
            return true;
        }
        return false;
    }

    /**
     * Update hero mana display.
     */
    updateHeroMana(): void {
        if (this.game.ui && this.game.hero) {
            this.game.ui.renderHeroMana(this.game.hero.getManaInventory());
        }
    }

    /**
     * Get emoji representation for mana color.
     */
    getManaEmoji(color: string): string {
        const emojis: Record<string, string> = {
            red: '🔥',
            blue: '💧',
            white: '✨',
            green: '🌿',
            gold: '💰',
            black: '🌑'
        };
        return emojis[color] || '⬛';
    }
}
