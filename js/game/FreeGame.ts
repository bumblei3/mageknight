/**
 * The free game around the map: counts wounds, notices victory and defeat,
 * keeps the best result, and shows the windows at the start and the end.
 */
import { GAME_EVENTS } from '../constants';
import { eventBus } from '../eventBus';
import { t } from '../i18n/index';
import { FREE_GAME } from '../tutorial/chapters';
import { saveChapterDone } from '../tutorial/progress';

const BEST_KEY = 'mk_free_best';

export interface FreeResult {
    turns: number;
    /** All wounds taken, healed or not. */
    wounds: number;
}

/** Fewer turns win; with the same turns, fewer wounds. */
export const isBetter = (a: FreeResult, b: FreeResult | null): boolean =>
    !b || a.turns < b.turns || (a.turns === b.turns && a.wounds < b.wounds);

export function bestResult(): FreeResult | null {
    try {
        const best = JSON.parse(localStorage.getItem(BEST_KEY) || 'null');
        return Number.isInteger(best?.turns) && Number.isInteger(best?.wounds) ? best : null;
    } catch {
        return null;
    }
}

export class FreeGame {
    private game: any;
    private wounds = 0;
    private modal: HTMLElement | null = null;

    constructor(game: any) {
        this.game = game;
    }

    get active(): boolean {
        return this.game.chapter === FREE_GAME;
    }

    /** Once per page: the event bus outlives a restart. */
    listen(): void {
        eventBus.on(GAME_EVENTS.COMBAT_DAMAGE, (data: any) => {
            if (this.active && data.targetType === 'hero') this.wounds += data.amount || 0;
        });
        eventBus.on(GAME_EVENTS.COMBAT_ENDED, () => {
            if (this.active) this.checkEnd();
        });
    }

    start(): void {
        this.wounds = 0;
        const best = bestResult();
        this.show(t('free.introTitle'), [
            t('free.intro'),
            t('free.rules'),
            ...(best ? [t('free.best', { ...best })] : [])
        ], [{ label: t('free.go'), primary: true }]);
    }

    close(): void {
        this.modal?.remove();
        this.modal = null;
    }

    private checkEnd(): void {
        const hero = this.game.hero;
        const defeated = hero.wounds.length >= hero.handLimit;
        if (!defeated && this.game.enemies.length > 0) return;
        // The result stands: no undo into the last fight.
        this.game.actionManager?.clearHistory?.();
        const again = { label: t('free.again'), primary: true, onClick: () => this.game.showTutorial(FREE_GAME) };
        if (defeated) {
            this.show(t('free.lostTitle'), [t('free.lost', { count: hero.handLimit })], [again]);
            return;
        }
        const result: FreeResult = { turns: (this.game.turnNumber ?? 0) + 1, wounds: this.wounds };
        const best = bestResult();
        const record = isBetter(result, best);
        if (record) {
            try { localStorage.setItem(BEST_KEY, JSON.stringify(result)); } catch { /* no storage available */ }
        }
        saveChapterDone(FREE_GAME);
        this.show(t('free.wonTitle'), [
            t('free.won', { ...result }),
            record ? t('free.record') : t('free.best', { ...best })
        ], [again, { label: t('free.lookAround') }]);
    }

    private show(title: string, lines: string[], buttons: { label: string; primary?: boolean; onClick?: () => void }[]): void {
        this.close();
        const modal = document.createElement('div');
        modal.id = 'free-game-modal';
        modal.className = 'modal active';
        // isUIBlocked() looks at the inline style.
        modal.style.display = 'flex';
        const box = document.createElement('div');
        box.className = 'modal-content free-game-box';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-labelledby', 'free-game-title');
        const heading = document.createElement('h2');
        heading.id = 'free-game-title';
        heading.textContent = title;
        box.appendChild(heading);
        for (const line of lines) {
            const p = document.createElement('p');
            p.textContent = line;
            box.appendChild(p);
        }
        const row = document.createElement('div');
        row.className = 'free-game-buttons';
        for (const { label, primary, onClick } of buttons) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = primary ? 'btn btn-primary' : 'btn';
            button.textContent = label;
            button.addEventListener('click', () => {
                this.close();
                onClick?.();
            });
            row.appendChild(button);
        }
        box.appendChild(row);
        modal.appendChild(box);
        document.body.appendChild(modal);
        this.modal = modal;
        row.querySelector('button')?.focus();
    }
}
