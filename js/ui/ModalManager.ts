import { UIElements } from '../ui';

/**
 * Manages game modals (Site Interactions, Level Up, etc.).
 */
export class ModalManager {
    private elements: UIElements;
    private ui: any;
    /** Card choices render as an equal-weight list, without the site CTA ranking. */
    private uniformOptionList = false;

    constructor(elements: UIElements, ui: any) {
        this.elements = elements;
        this.ui = ui; // Reference to main UI for notifications/animations
    }

    /**
     * Show site interaction modal
     * @param {any} interactionData - Data for the interaction
     */
    public showSiteModal(interactionData: any): void {
        if (!this.elements.siteModal) {
            console.warn('Site modal element not found');
            return;
        }

        // Ensure we handle the 'show' class correctly
        this.elements.siteModal.classList.remove('active');

        if (this.elements.siteModalIcon) this.elements.siteModalIcon.textContent = interactionData.icon;
        if (this.elements.siteModalTitle) {
            this.elements.siteModalTitle.textContent = interactionData.name;
            this.elements.siteModalTitle.style.color = interactionData.color;
        }
        if (this.elements.siteModalDescription) this.elements.siteModalDescription.textContent = interactionData.description;

        this.renderSiteOptions(interactionData.options);
        this.elements.siteModal.classList.add('show');
    }

    /**
     * Generic player choice (card effects that need a decision, e.g. Wish or
     * Improvisation). Reuses the site modal markup so the look stays uniform;
     * each option action may return `{ success, message }` like a site action.
     */
    public showCardChoice(config: {
        icon?: string;
        title: string;
        description?: string;
        options: Array<{ label: string; enabled?: boolean; action: () => unknown }>;
    }): void {
        if (!this.elements.siteModal) return;

        this.uniformOptionList = true;
        try {
            this.showSiteModal({
                icon: config.icon || '❔',
                name: config.title,
                description: config.description || '',
                color: 'var(--color-accent-gold)',
                options: config.options
            });
        } finally {
            this.uniformOptionList = false;
        }
    }

    /**
     * Flat option list for player choices: every option has the same weight
     * (no "Empfohlen" primary, nothing hidden behind "Weitere Aktionen").
     */
    private renderUniformOptions(container: HTMLElement, options: any[]): void {
        container.innerHTML = '';
        container.classList.add('site-options--choice');

        (Array.isArray(options) ? options : []).forEach((opt) => {
            if (!opt) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn site-choice-option';
            btn.textContent = opt.label;
            btn.disabled = opt.enabled === false;
            btn.addEventListener('click', () => this.runSiteAction(opt.action));
            container.appendChild(btn);
        });
    }

    /**
     * Hide site interaction modal
     */
    public hideSiteModal(): void {
        if (this.elements.siteModal) {
            this.elements.siteModal.classList.remove('show');
        }
    }

    /**
     * Render options for the current site interaction.
     * First enabled simple action is primary; others under secondary list.
     */
    public renderSiteOptions(options: any[]): void {
        const container = this.elements.siteOptions;
        if (!container) return;

        if (this.uniformOptionList) {
            this.renderUniformOptions(container, options);
            return;
        }

        container.innerHTML = '';
        container.classList.add('site-options--intuition');

        const list = Array.isArray(options) ? [...options] : [];
        // Prefer first enabled non-shop option as primary CTA
        const primaryIdx = list.findIndex(
            (opt) => opt && opt.enabled !== false && !opt.subItems && typeof opt.action === 'function'
        );
        const primary = primaryIdx >= 0 ? list[primaryIdx] : null;
        const rest = list.filter((_, i) => i !== primaryIdx);

        if (primary) {
            const primaryWrap = document.createElement('div');
            primaryWrap.className = 'site-option-primary';

            const hint = document.createElement('div');
            hint.className = 'site-option-primary-hint';
            hint.textContent = 'Empfohlen';
            primaryWrap.appendChild(hint);

            const btn = document.createElement('button');
            btn.className = 'btn btn-primary site-primary-btn';
            btn.type = 'button';
            btn.textContent = primary.label || 'Ausführen';
            btn.disabled = primary.enabled === false;
            btn.addEventListener('click', () => this.runSiteAction(primary.action));
            primaryWrap.appendChild(btn);

            container.appendChild(primaryWrap);
        }

        if (rest.length === 0) return;

        const more = document.createElement('details');
        more.className = 'site-options-more';
        // Open when no primary or only one extra — keep shops visible
        const hasShop = rest.some((o) => o?.subItems?.length);
        more.open = !primary || rest.length <= 2 || hasShop;

        const summary = document.createElement('summary');
        summary.className = 'site-options-more-summary';
        summary.textContent = primary
            ? `Weitere Aktionen (${rest.length})`
            : 'Aktionen';
        more.appendChild(summary);

        const moreBody = document.createElement('div');
        moreBody.className = 'site-options-more-body';

        rest.forEach((opt) => {
            moreBody.appendChild(this.buildSiteOptionGroup(opt));
        });

        more.appendChild(moreBody);
        container.appendChild(more);
    }

    private buildSiteOptionGroup(opt: any): HTMLElement {
        const group = document.createElement('div');
        group.className = 'site-option-group';

        const title = document.createElement('span');
        title.className = 'site-option-title';
        title.textContent = opt.label;
        group.appendChild(title);

        if (opt.subItems) {
            const grid = document.createElement('div');
            grid.className = 'shop-grid';

            (opt.subItems as any[]).forEach((item) => {
                // Real <button>: focusable, keyboard-activatable, and it
                // actually looks clickable (previously plain-text divs).
                const itemEl = document.createElement('button');
                itemEl.type = 'button';
                itemEl.className = 'shop-item';
                if (item.enabled === false) {
                    itemEl.classList.add('shop-item--disabled');
                    itemEl.disabled = true;
                }

                if (item.type === 'unit') {
                    itemEl.innerHTML = `
                        <div class="shop-item-icon">${item.data.icon}</div>
                        <div class="shop-item-name">${item.data.name}</div>
                        <div class="shop-item-cost">${item.cost} Einfluss</div>
                        <div class="shop-item-stats">🛡️ ${item.data.armor}</div>
                    `;
                } else if (item.type === 'card') {
                    const cardIcon =
                        item.data.color === 'red' ? '⚔️' : item.data.color === 'green' ? '👣' : '✨';
                    itemEl.innerHTML = `
                        <div class="shop-item-icon">${cardIcon}</div>
                        <div class="shop-item-name">${item.data.name}</div>
                        <div class="shop-item-cost">${item.cost} Einfluss</div>
                    `;
                } else {
                    itemEl.innerHTML = `<div class="shop-item-name">${item.label || item.data?.name || 'Aktion'}</div>`;
                }

                if (item.enabled === false && item.reason) {
                    itemEl.title = item.reason;
                }

                itemEl.addEventListener('click', () => {
                    if (item.enabled === false) {
                        this.ui.showNotification?.(item.reason || 'Nicht verfügbar', 'error');
                        return;
                    }
                    this.runSiteAction(item.action);
                });

                grid.appendChild(itemEl);
            });

            group.appendChild(grid);
        } else {
            const btn = document.createElement('button');
            btn.className = 'btn btn-secondary';
            btn.type = 'button';
            btn.textContent = opt.label || 'Ausführen';
            btn.disabled = opt.enabled === false;
            if (opt.enabled === false && opt.reason) btn.title = opt.reason;
            btn.addEventListener('click', () => this.runSiteAction(opt.action));
            group.appendChild(btn);
        }

        return group;
    }

    private runSiteAction(action?: () => any): void {
        if (typeof action !== 'function') return;
        if (this.ui.game?.sound) this.ui.game.sound.click();
        const result = action();
        if (result?.success) {
            this.ui.showNotification(result.message, 'success');
            this.hideSiteModal();
        } else {
            this.ui.showNotification(result?.message || 'Fehlgeschlagen', 'error');
        }
    }

}
