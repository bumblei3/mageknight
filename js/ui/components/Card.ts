/**
 * Card Component
 * Compact view for hand + Full preview modal on right-click/long-press
 * (deliberately NOT on hover: a hover-triggered modal intercepts board and
 * card clicks and re-opens after every play while the cursor rests on the
 * hand, which made sequential card play practically impossible)
 * Keyboard accessible, touch-friendly
 */

import './Card.css';
import { Card as CardClass } from '../../card';
import { t } from '../../i18n/index';
import {
    EFFECT_FIELDS,
    EFFECT_FLAGS,
    UNHANDLED_EFFECT_LABELS,
    CONDITION_REPUTATION_LOSS,
    REPUTATION_LOSS_PER_PLAY
} from '../../card/effectMeta';

export interface CardData {
    id: string;
    name: string;
    color: string | null;
    type: string;
    basicEffect: any;
    strongEffect?: any;
    isWound?: () => boolean;
    canPlaySideways?: () => boolean;
    getEffect?: (strong: boolean) => any;
}

export interface CardProps {
    /** Card data */
    card: CardData | CardClass;
    /** Compact mode for hand */
    compact?: boolean;
    /** Show sideways indicator */
    showSideways?: boolean;
    /** Show mana cost badge */
    showManaCost?: boolean;
    /** Wound indicator */
    isWound?: boolean;
    /** Click handler */
    onClick?: (card: CardData, useStrong: boolean) => void;
    /** Right-click / long-press for preview */
    onPreview?: (card: CardData) => void;
    /** Keyboard select handler */
    onKeySelect?: (card: CardData, useStrong: boolean) => void;
    /** Custom CSS classes */
    className?: string;
    /** Element ID */
    id?: string;
    /** Disabled state */
    disabled?: boolean;
    /** Why the card is disabled / dimmed (title + aria) */
    disabledReason?: string;
    /** Soft-dim without blocking clicks (wrong combat phase) */
    dimmed?: boolean;
    /** Highlight as recommended for current phase */
    relevant?: boolean;
    /** Selected state */
    selected?: boolean;
    /** Show as played (in combat) */
    played?: boolean;
    /** Can pay mana for strong effect right now (null = unknown / no strong) */
    strongAffordable?: boolean | null;
}

/** Creates a card element */
export function createCard(props: CardProps): HTMLElement {
    const {
        card,
        compact = true,
        showSideways = true,
        showManaCost = true,
        isWound = false,
        onClick,
        onPreview,
        onKeySelect,
        className = '',
        id,
        disabled = false,
        disabledReason,
        dimmed = false,
        relevant = false,
        selected = false,
        played = false,
        strongAffordable = null
    } = props;

    // Extract card data
    const cardData = card instanceof Object && 'getEffect' in card ? card : card as CardData;
    const name = cardData.name || 'Unknown';
    const color = cardData.color;
    const type = cardData.type || 'action';
    const basicEffect = cardData.basicEffect || {};
    const strongEffect = cardData.strongEffect;
    const canPlaySideways = cardData.canPlaySideways?.() ?? true;
    const wound = isWound || cardData.isWound?.();

    const wrapper = document.createElement('div');
    if (id) wrapper.id = id;
    
    const classes = [
        'mk-card',
        compact ? 'mk-card--compact' : 'mk-card--full',
        wound ? 'mk-card--wound' : '',
        color ? `mk-card--${color}` : '',
        played ? 'mk-card--played' : '',
        selected ? 'mk-card--selected' : '',
        disabled ? 'mk-card--disabled' : '',
        dimmed && !disabled ? 'mk-card--dimmed' : '',
        relevant && !disabled ? 'mk-card--relevant' : '',
        className
    ].filter(Boolean).join(' ');
    wrapper.className = classes;
    wrapper.setAttribute('role', 'button');
    wrapper.setAttribute('tabindex', disabled ? '-1' : '0');
    const reasonSuffix = disabledReason ? `. ${disabledReason}` : '';
    if (disabledReason) {
        wrapper.setAttribute('title', disabledReason);
        wrapper.dataset.reason = disabledReason;
    }
    if (selected) wrapper.setAttribute('aria-pressed', 'true');

    // Build card content
    wrapper.innerHTML = buildCardHTML({
        name,
        color,
        type,
        basicEffect,
        strongEffect,
        wound: wound ?? false,
        canPlaySideways,
        showSideways: compact && showSideways && canPlaySideways && !(wound ?? false),
        showManaCost: compact && showManaCost && !(wound ?? false),
        played,
        strongAffordable,
        disabledReason
    });

    if (strongAffordable === true) wrapper.classList.add('mk-card--strong-ok');
    if (strongAffordable === false && strongEffect && Object.keys(strongEffect).length > 0) {
        wrapper.classList.add('mk-card--strong-no');
    }

    // Event handlers
    if (!disabled) {
        // Click - play card (left) or strong (right)
        wrapper.addEventListener('click', (e) => {
            if (onClick) {
                const useStrong = e.button === 1 || e.ctrlKey || e.metaKey || e.shiftKey;
                onClick(cardData, useStrong);
            }
        });

        // Context menu / Long press for preview
        let pressTimer: number;
        const showPreview = (clientX: number, clientY: number) => {
            if (onPreview) onPreview(cardData);
        };

        // Mouse
        wrapper.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            showPreview(e.clientX, e.clientY);
        });

        // Touch long press
        wrapper.addEventListener('touchstart', (e) => {
            pressTimer = window.setTimeout(() => {
                e.preventDefault(); // Prevent scroll
                const touch = e.touches[0];
                showPreview(touch.clientX, touch.clientY);
                // Haptic feedback
                if ('vibrate' in navigator) navigator.vibrate(10);
            }, 500);
        }, { passive: false });

        wrapper.addEventListener('touchend', () => clearTimeout(pressTimer));
        wrapper.addEventListener('touchmove', () => clearTimeout(pressTimer));

        // Keyboard
        wrapper.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (onClick) onClick(cardData, false); // Normal play
            } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.shiftKey)) {
                e.preventDefault();
                if (onClick) onClick(cardData, true); // Strong play
            } else if (e.key === ' ' && (e.ctrlKey || e.metaKey || e.shiftKey)) {
                e.preventDefault();
                if (onPreview) onPreview(cardData); // Preview modal
            } else if (onKeySelect) {
                onKeySelect(cardData, e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.shiftKey));
            }
        });

        // NOTE: No hover preview. A hover-triggered full-screen modal
        // intercepted clicks on other cards and on the board, and re-opened
        // after each play while the cursor rested on the hand. The compact
        // card already shows its effects inline; the full preview remains
        // available via right-click, long-press and keyboard.
    }

    return wrapper;
}

function buildCardHTML(params: {
    name: string;
    color: string | null;
    type: string;
    basicEffect: any;
    strongEffect?: any;
    wound: boolean;
    canPlaySideways: boolean;
    showSideways: boolean;
    showManaCost: boolean;
    played: boolean;
    strongAffordable?: boolean | null;
    disabledReason?: string;
}): string {
    const {
        name,
        color,
        type,
        basicEffect,
        strongEffect,
        wound,
        canPlaySideways,
        showSideways,
        showManaCost,
        played,
        strongAffordable = null,
        disabledReason
    } = params;

    if (wound) {
        return `
            <div class="mk-card__art mk-card__art--wound" aria-hidden="true">🩸</div>
            <div class="mk-card__name">Wunde</div>
            <div class="mk-card__type">Wunde</div>
            ${played ? '<div class="mk-card__played-badge">Gesetzt</div>' : ''}
        `;
    }

    const typeLabels: Record<string, string> = {
        action: 'Aktion',
        spell: 'Zauber',
        artifact: 'Artefakt',
        unit: 'Einheit',
        tactic: 'Taktik',
        wound: 'Wunde'
    };
    const typeLabel = typeLabels[type] || type;

    // One-line play preview: always scannable before click
    const effects = appendStrongAffordHint(
        buildPlayPreviewLines(basicEffect, strongEffect, color),
        strongAffordable,
        color
    );

    let html = '';

    // Mana cost badge (compact)
    if (showManaCost && color && color !== 'gold' && color !== 'black') {
        html += `<div class="mk-card__mana-cost mk-card__mana-cost--${color}" aria-hidden="true" aria-label="${color} Mana">${getManaSymbol(color)}</div>`;
    } else if (showManaCost && (color === 'gold' || color === 'black')) {
        html += `<div class="mk-card__mana-cost mk-card__mana-cost--${color}" aria-hidden="true" aria-label="${color} Mana">${color === 'gold' ? '★' : '◆'}</div>`;
    }

    // Art / Icon
    html += `<div class="mk-card__art" aria-hidden="true">${getCardArt(type, color)}</div>`;

    // Name
    html += `<div class="mk-card__name">${escapeHtml(name)}</div>`;

    // Type
    html += `<div class="mk-card__type">${typeLabel}</div>`;

    // Disabled reason badge (intuitive: show why a card can't be played)
    if (disabledReason) {
        html += `<div class="mk-card__disabled-reason" aria-hidden="true">${escapeHtml(disabledReason)}</div>`;
    }

    // Effects (compact play-preview)
    if (effects.length > 0) {
        html += `<div class="mk-card__effects" aria-hidden="true" title="${escapeHtml(effects.join(' · '))}">${effects
            .slice(0, 3)
            .map((e) => `<span class="mk-card__effect">${escapeHtml(e)}</span>`)
            .join('')}</div>`;
    }

    // Compact effect icons strip (always scannable)
    const iconBits: string[] = [];
    if (basicEffect.movement || strongEffect?.movement) iconBits.push('👣');
    if (basicEffect.attack || strongEffect?.attack) iconBits.push('⚔️');
    if (basicEffect.ranged || strongEffect?.ranged || basicEffect.siege || strongEffect?.siege) iconBits.push('🏹');
    if (basicEffect.block || strongEffect?.block) iconBits.push('🛡️');
    if (basicEffect.influence || strongEffect?.influence) iconBits.push('💬');
    if (basicEffect.healing || strongEffect?.healing) iconBits.push('💚');
    if (iconBits.length > 0) {
        html += `<div class="mk-card__icons" aria-hidden="true">${iconBits.join('')}</div>`;
    }

    // Sideways indicator
    if (showSideways && canPlaySideways) {
        html += `<div class="mk-card__sideways" title="Seitlich spielen (+1)" aria-hidden="true" aria-label="Seitlich spielbar">↗</div>`;
    }

    // Played badge
    if (played) {
        html += `<div class="mk-card__played-badge">Gesetzt</div>`;
    }

    // Hover Tooltip (desktop only) - shows effects + shortcuts on card hover
    if (!wound && !played) {
        html += buildCardTooltip({ basicEffect, strongEffect, color });
    }

    return html;
}

/** Compact one-line previews: "+2 🛡 · Stark +4 🛡" + optional mana cue */
function buildPlayPreviewLines(basic: any, strong: any, color: string | null): string[] {
    const lines: string[] = [];
    const pairs: Array<[string, string]> = [
        ['movement', '👣'],
        ['attack', '⚔️'],
        ['ranged', '🏹'],
        ['siege', '🏰'],
        ['block', '🛡️'],
        ['influence', '💬'],
        ['healing', '💚']
    ];
    let hasStrong = false;
    for (const [key, icon] of pairs) {
        const b = basic?.[key];
        const s = strong?.[key];
        if (!b && !s) continue;
        if (b && s && s !== b) {
            lines.push(`+${b}${icon} · Stark +${s}${icon}`);
            hasStrong = true;
        } else if (b) {
            lines.push(`+${b}${icon}`);
            if (s) hasStrong = true;
        } else if (s) {
            lines.push(`Stark +${s}${icon}`);
            hasStrong = true;
        }
    }
    if (basic?.mana || strong?.mana) lines.push('💎 Mana');
    if (hasStrong && color && color !== 'gold') {
        const manaSym: Record<string, string> = {
            red: '🔴',
            blue: '🔵',
            green: '🟢',
            white: '⚪',
            black: '⚫'
        };
        lines.push(`${manaSym[color] || '💎'} stark`);
    }
    return [...new Set(lines)].slice(0, 3);
}

function appendStrongAffordHint(
    lines: string[],
    strongAffordable: boolean | null | undefined,
    color: string | null
): string[] {
    if (strongAffordable === null || strongAffordable === undefined) return lines;
    if (!lines.some((l) => l.includes('Stark') || l.includes('stark'))) return lines;
    const mark = strongAffordable ? '✓' : '✗';
    return lines.map((l) => {
        if (l.includes('stark') || l.includes('Stark')) {
            return `${l} ${mark}`;
        }
        return l;
    });
}

const _effectIcons: Record<string, string> = Object.fromEntries(
    EFFECT_FIELDS.map((f) => [f.key, f.icon])
);

const _effectNames: Record<string, string> = Object.fromEntries(
    EFFECT_FIELDS.map((f) => [f.key, f.label])
);

const _manaCostColors: Record<string, string> = {
    red: 'var(--color-mana-red)',
    blue: 'var(--color-mana-blue)',
    green: 'var(--color-mana-green)',
    white: 'var(--color-mana-white)',
    gold: 'var(--color-mana-gold)',
    black: 'var(--color-mana-black)'
};

/**
 * Rows for the effects the engine really applies. Iterating EFFECT_FIELDS
 * instead of the raw effect object is deliberate: the raw object also carries
 * bookkeeping keys (`type`, `value`, `type2`, …) that must never reach the UI.
 */
function effectRowsHTML(effect: any, strongEffect?: any, showStrongDelta = false): string {
    if (!effect) return '';

    let html = '';
    for (const field of EFFECT_FIELDS) {
        const value = effect[field.key];
        if (typeof value !== 'number' || value === 0) continue;

        const strongValue = strongEffect?.[field.key];
        const delta =
            showStrongDelta && typeof strongValue === 'number' && strongValue !== value
                ? ` <span style="color:#3b82f6">(+${strongValue})</span>`
                : '';

        html += `<div class="effect-row">
                    <span class="effect-label">${field.icon} ${field.label}</span>
                    <span class="effect-value">${value}${delta}</span>
                </div>`;
    }

    for (const flag of EFFECT_FLAGS) {
        const value = effect[flag.key];
        if (!value) continue;
        if (flag.matches && !flag.matches(value)) continue;
        const shown =
            flag.key === 'element'
                ? flagValueLabel(value)
                : typeof value === 'number' && flag.valueUnit
                    ? `${value} ${flag.valueUnit}`
                    : '✓';
        html += `<div class="effect-row">
                    <span class="effect-label">${flag.icon} ${flag.label}</span>
                    <span class="effect-value">${shown}</span>
                </div>`;
    }

    if (effect.condition === CONDITION_REPUTATION_LOSS) {
        html += `<div class="effect-row">
                    <span class="effect-label">⚖️ Ansehen</span>
                    <span class="effect-value">${REPUTATION_LOSS_PER_PLAY}</span>
                </div>`;
    }

    const todo = effect.type ? UNHANDLED_EFFECT_LABELS[effect.type] : undefined;
    if (todo) {
        html += `<div class="effect-row">
                    <span class="effect-label">🚧 ${todo}</span>
                    <span class="effect-value">noch nicht implementiert</span>
                </div>`;
    }

    return html;
}

function buildCardTooltip(params: { basicEffect: any; strongEffect?: any; color: string | null }): string {
    const { basicEffect, strongEffect, color } = params;
    if (!basicEffect || Object.keys(basicEffect).length === 0) return '';

    let tooltip = '<div class="card-tooltip"><div class="card-tooltip-content">';
    tooltip += `<div class="tooltip-title">Kartendetails</div>`;

    const basicRows = effectRowsHTML(basicEffect, strongEffect, true);
    if (basicRows) {
        tooltip += '<div class="tooltip-section"><div class="tooltip-section-title">Basis</div>';
        tooltip += basicRows;
        tooltip += '</div>';
    }

    const strongRows = effectRowsHTML(strongEffect);
    if (strongRows) {
        tooltip += '<div class="tooltip-section"><div class="tooltip-section-title">Stark (Mana)</div>';
        tooltip += strongRows;
        if (color) {
            tooltip += `<div class="effect-row">
                <span class="effect-label">Mana-Kosten</span>
                <span class="effect-value mana-cost" style="color: ${_manaCostColors[color] || 'var(--color-text-primary)'};">1 ${color.charAt(0).toUpperCase() + color.slice(1)}</span>
            </div>`;
        }
        tooltip += '</div>';
    }

    tooltip += '<div class="tooltip-section"><div class="tooltip-section-title">Aktionen</div>';
    tooltip += `<div class="effect-row"><span class="effect-label">Klick</span><span class="effect-value">Basis</span></div>`;
    if (strongEffect && Object.keys(strongEffect).length > 0) {
        tooltip += `<div class="effect-row"><span class="effect-label">Shift+Klick</span><span class="effect-value">Stark</span></div>`;
    }
    tooltip += `<div class="effect-row"><span class="effect-label">Rechtsklick</span><span class="effect-value">Seitlich (+1)</span></div>`;
    tooltip += '</div></div></div>';
    return tooltip;
}

function getManaSymbol(color: string): string {
    const symbols: Record<string, string> = {
        red: '●',
        blue: '▲',
        green: '■',
        white: '◆',
        gold: '★',
        black: '◆'
    };
    return symbols[color] || '?';
}

function getCardArt(type: string, color: string | null): string {
    const art: Record<string, string> = {
        action: '⚡',
        spell: '✨',
        artifact: '💎',
        unit: '👥',
        tactic: '📜',
        wound: '🩸'
    };
    return art[type] || '?';
}

function escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/** Card Preview Modal - shows full card details */
export interface CardPreviewOptions {
    card: CardData;
    onPlay?: (useStrong: boolean) => void;
    onClose?: () => void;
    onPlaySideways?: (effectType: string) => void;
}

let previewModal: HTMLElement | null = null;
let previewOverlay: HTMLElement | null = null;

export function showCardPreview(options: CardPreviewOptions): void {
    hideCardPreview();

    const { card, onPlay, onClose, onPlaySideways } = options;
    const name = card.name || 'Unknown';
    const color = card.color;
    const type = card.type || 'action';
    const basicEffect = card.basicEffect || {};
    const strongEffect = card.strongEffect;
    const canPlaySideways = card.canPlaySideways?.() ?? true;

    // Overlay
    previewOverlay = document.createElement('div');
    previewOverlay.className = 'mk-card-preview-overlay';
    previewOverlay.setAttribute('role', 'dialog');
    previewOverlay.setAttribute('aria-modal', 'true');
    previewOverlay.setAttribute('aria-labelledby', 'mk-card-preview-title');
    previewOverlay.style.cssText = `
        position: fixed; inset: 0; z-index: 10000;
        background: rgba(0, 0, 0, 0.7);
        display: flex; align-items: center; justify-content: center;
        padding: 20px; animation: mk-fade-in 0.15s ease;
    `;

    // Modal
    const modal = document.createElement('div');
    previewModal = modal;
    modal.className = 'mk-card-preview';
    modal.id = 'mk-card-preview-modal';
    modal.style.cssText = `
        background: #1f2937;
        border: 2px solid ${color ? getColorBorder(color) : '#3b82f6'};
        border-radius: 16px;
        max-width: 400px;
        width: 100%;
        max-height: 90vh;
        overflow-y: auto;
        box-shadow: 0 25px 50px rgba(0,0,0,0.5);
        animation: mk-slide-up 0.2s ease;
    `;

    modal.innerHTML = buildPreviewHTML({
        name, color, type, basicEffect, strongEffect, canPlaySideways
    });

    // Event handlers
    const close = () => {
        if (onClose) onClose();
        hideCardPreview();
    };

    // Close on overlay click
    previewOverlay.addEventListener('click', (e) => {
        if (e.target === previewOverlay) close();
    });

    // Close on Escape
    const keyHandler = (e: KeyboardEvent) => {
        if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', keyHandler);

    // Buttons
    modal.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.getAttribute('data-action');
            if (action === 'play') {
                close();
                if (onPlay) onPlay(false);
            } else if (action === 'play-strong') {
                close();
                if (onPlay) onPlay(true);
            } else if (action === 'play-sideways') {
                const effectType = btn.getAttribute('data-effect');
                close();
                if (onPlaySideways && effectType) onPlaySideways(effectType);
            } else if (action === 'close') {
                close();
            }
        });
    });

    previewOverlay.appendChild(modal);
    document.body.appendChild(previewOverlay);

    // Focus first focusable element
    setTimeout(() => {
        const firstBtn = modal.querySelector('button') as HTMLElement;
        firstBtn?.focus();
    }, 50);

    // Cleanup on hide
    const doHide = () => {
        document.removeEventListener('keydown', keyHandler);
        if (previewOverlay?.parentNode) previewOverlay.parentNode.removeChild(previewOverlay);
        previewOverlay = null;
        previewModal = null;
    };
    
    // Temporarily override hideCardPreview for this preview
    const originalHide = hideCardPreview;
    let hideOverride = true;
    const hideWithCleanup = () => {
        if (!hideOverride) return originalHide();
        doHide();
        hideOverride = false;
    };
    
    // Monkey-patch for this session
    (window as any).__hideCardPreviewOverride = hideWithCleanup;
    
    // Restore on next show
    const originalShow = showCardPreview;
    (window as any).showCardPreview = (options: any) => {
        delete (window as any).__hideCardPreviewOverride;
        delete (window as any).showCardPreview;
        return originalShow(options);
    };
}

export function hideCardPreview(): void {
    if (previewOverlay?.parentNode) {
        previewOverlay.parentNode.removeChild(previewOverlay);
    }
    previewOverlay = null;
    previewModal = null;
}

function buildPreviewHTML(params: {
    name: string;
    color: string | null;
    type: string;
    basicEffect: any;
    strongEffect?: any;
    canPlaySideways: boolean;
}): string {
    const { name, color, type, basicEffect, strongEffect, canPlaySideways } = params;

    const typeLabels: Record<string, string> = {
        action: 'Aktion',
        spell: 'Zauber',
        artifact: 'Artefakt',
        unit: 'Einheit',
        tactic: 'Taktik',
        wound: 'Wunde'
    };

    let html = '';

    // Header with color bar
    html += `<div class="mk-card-preview__header" style="background: ${color ? getColorBorder(color) : '#3b82f6'}; border-radius: 14px 14px 0 0; padding: 16px 20px;">
        <h2 id="mk-card-preview-title" style="margin: 0; color: white; font-size: 1.25rem;">${escapeHtml(name)}</h2>
        <div style="font-size: 0.8rem; opacity: 0.9;">${typeLabels[type] || type}${color ? ` • ${color}` : ''}</div>
    </div>`;

    // Effects
    html += '<div class="mk-card-preview__effects" style="padding: 20px;">';
    
    if (Object.keys(basicEffect).length > 0) {
        html += '<h3 style="margin: 0 0 12px; font-size: 0.9rem; color: #9ca3af; text-transform: uppercase;">Basiseffekt</h3>';
        html += '<div class="mk-card-preview__effect-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px;">';
        
        html += effectTilesHTML(basicEffect, strongEffect);
        html += '</div>';
    }

    // Strong effect
    if (strongEffect && Object.keys(strongEffect).length > 0) {
        html += '<h3 style="margin: 20px 0 12px; font-size: 0.9rem; color: #9ca3af; text-transform: uppercase;">Starker Effekt (Mana)</h3>';
        html += '<div class="mk-card-preview__effect-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px;">';
        html += effectTilesHTML(strongEffect, undefined, true);
        html += '</div>';
    }

    // Sideways (labels in German like the rest of this dialog)
    const SIDEWAYS_LABELS: Record<string, string> = { movement: 'Bewegung', attack: 'Angriff', block: 'Block', influence: 'Einfluss' };
    if (canPlaySideways) {
        html += `
            <div style="margin-top: 20px; padding: 16px; background: #374151; border-radius: 12px; border-left: 4px solid #fbbf24;">
                <div style="font-weight: 600; color: #fbbf24; margin-bottom: 8px;">↗ Seitlich spielen</div>
                <div style="font-size: 0.85rem; color: #d1d5db;">Wähle einen Bonus (+1):</div>
                <div style="display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap;">
                    ${['movement', 'attack', 'block', 'influence'].map(k => `
                        <button data-action="play-sideways" data-effect="${k}" style="flex: 1; min-width: 80px; padding: 8px 12px; background: #1f2937; border: 1px solid #4b5563; border-radius: 8px; color: white; font-size: 0.8rem; cursor: pointer; transition: all 0.15s;">
                            ${getEffectIcon(k)} +1 ${SIDEWAYS_LABELS[k]}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }

    html += '</div>';

    // Action buttons
    html += `
        <div class="mk-card-preview__actions" style="display: flex; gap: 12px; padding: 16px 20px 20px; border-top: 1px solid #374151; flex-wrap: wrap;">
            <button data-action="play" style="flex: 1; min-width: 100px; padding: 12px 20px; background: #3b82f6; border: none; border-radius: 10px; color: white; font-weight: 600; font-size: 0.95rem; cursor: pointer; transition: background 0.15s;">Spielen</button>
            ${strongEffect && Object.keys(strongEffect).length > 0 ? `
                <button data-action="play-strong" style="flex: 1; min-width: 100px; padding: 12px 20px; background: #1e3a5f; border: 2px solid #3b82f6; border-radius: 10px; color: #60a5fa; font-weight: 600; font-size: 0.95rem; cursor: pointer;">Stark (Mana)</button>
            ` : ''}
            <button data-action="close" style="padding: 12px 20px; background: transparent; border: 1px solid #4b5563; border-radius: 10px; color: #d1d5db; font-weight: 600; font-size: 0.95rem; cursor: pointer;">Schließen</button>
        </div>
    `;

    return html;
}

/** German label for an element flag value (fire / ice / cold_fire). */
function flagValueLabel(value: unknown): string {
    const labels: Record<string, string> = {
        fire: 'Feuer',
        ice: 'Eis',
        cold_fire: 'Frostfeuer',
        physical: 'Physisch'
    };
    return labels[String(value)] || String(value);
}

function effectTilesHTML(effect: any, strongEffect?: any, strong = false): string {
    if (!effect) return '';

    let html = '';
    for (const field of EFFECT_FIELDS) {
        const value = effect[field.key];
        if (typeof value !== 'number' || value === 0) continue;

        const strongValue = strong ? undefined : strongEffect?.[field.key];
        const delta =
            typeof strongValue === 'number' && strongValue !== value
                ? ` <span style="color:#3b82f6">(+${strongValue})</span>`
                : '';
        const background = strong ? '#1e3a5f' : '#374151';
        const border = strong ? ' border: 1px solid #3b82f6;' : '';
        const valueColor = strong ? '#60a5fa' : 'white';

        html += `
            <div style="background: ${background};${border} border-radius: 8px; padding: 12px; text-align: center;">
                <div style="font-size: 1.5rem;">${field.icon}</div>
                <div style="font-weight: 600; color: ${valueColor};">${value}${delta}</div>
                <div style="font-size: 0.7rem; color: #9ca3af;">${field.label}</div>
            </div>
        `;
    }
    return html;
}

function getColorBorder(color: string | null): string {
    const colors: Record<string, string> = {
        red: '#ef4444',
        blue: '#3b82f6',
        green: '#10b981',
        white: '#f9fafb',
        gold: '#fbbf24',
        black: '#374151'
    };
    return colors[color || ''] || '#3b82f6';
}

function getEffectIcon(key: string): string {
    return _effectIcons[key] || '•';
}

/** Inject preview styles once */
let previewStylesInjected = false;
export function injectCardPreviewStyles(): void {
    if (previewStylesInjected) return;
    previewStylesInjected = true;

    const style = document.createElement('style');
    style.textContent = `
        @keyframes mk-fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        @keyframes mk-slide-up {
            from { opacity: 0; transform: translateY(20px) scale(0.95); }
            to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .mk-card-preview__effect-grid button {
            transition: all 0.15s;
        }
        .mk-card-preview__effect-grid button:hover {
            background: #374151 !important;
            border-color: #3b82f6 !important;
            transform: translateY(-2px);
        }
        .mk-card-preview__actions button:hover {
            filter: brightness(1.1);
            transform: translateY(-1px);
        }
        .mk-card-preview__actions button[data-action="close"]:hover {
            background: #374151 !important;
            border-color: #6b7280 !important;
        }
    `;
    document.head.appendChild(style);
}