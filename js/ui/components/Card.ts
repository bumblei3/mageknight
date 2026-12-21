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
import { cardIconFor, CARD_ICONS } from './cardArt';
import {
    EFFECT_FIELDS,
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
        let longPressed = false;
        wrapper.addEventListener('touchstart', (e) => {
            longPressed = false;
            pressTimer = window.setTimeout(() => {
                longPressed = true;
                const touch = e.touches[0];
                showPreview(touch.clientX, touch.clientY);
                // Haptic feedback
                if ('vibrate' in navigator) navigator.vibrate(10);
            }, 500);
        }, { passive: false });

        // Lifting the finger after a long press must not click whatever the
        // preview now shows under it (e.g. "Basis spielen").
        wrapper.addEventListener('touchend', (e) => {
            clearTimeout(pressTimer);
            if (longPressed) {
                longPressed = false;
                if (e.cancelable) e.preventDefault();
            }
        });
        wrapper.addEventListener('touchmove', () => clearTimeout(pressTimer));

        // Keyboard
        wrapper.addEventListener('keydown', (e) => {
            // Only Enter and Space act on the card. Any other key used to
            // play it (a catch-all branch): Tab, and Escape when closing the
            // card window, played the focused card.
            if (e.key === 'Tab') {
                e.preventDefault();
                return;
            }
            // Modifier combinations first: they were unreachable behind the
            // plain Enter/Space branch, so Shift+Enter played basic.
            const mod = e.ctrlKey || e.metaKey || e.shiftKey;
            if (e.key === 'Enter' && mod) {
                e.preventDefault();
                if (onClick) onClick(cardData, true); // Strong play
            } else if (e.key === ' ' && mod) {
                e.preventDefault();
                if (onPreview) onPreview(cardData); // Preview modal
            } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (onClick) onClick(cardData, false); // Normal play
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
        wound: 'Wunde'
    };
    const typeLabel = typeLabels[type] || type;

    // The face says what the card does when clicked, in words; strong and
    // sideways are in the hover tooltip and the right-click window.
    const effects = basicEffectLines(basicEffect);
    void strongAffordable;

    let html = '';

    // Mana cost badge (compact)
    if (showManaCost && color && color !== 'gold' && color !== 'black') {
        html += `<div class="mk-card__mana-cost mk-card__mana-cost--${color}" aria-hidden="true" aria-label="${color} Mana">${getManaSymbol(color)}</div>`;
    } else if (showManaCost && (color === 'gold' || color === 'black')) {
        html += `<div class="mk-card__mana-cost mk-card__mana-cost--${color}" aria-hidden="true" aria-label="${color} Mana">${color === 'gold' ? '★' : '◆'}</div>`;
    }

    // Art: a drawn symbol of what the card does (boot, sword, shield …) on a
    // panel in the card's colour; emoji only where no symbol fits.
    const drawn = cardIconFor(basicEffect);
    html += drawn
        ? `<div class="mk-card__art mk-card__art--drawn" aria-hidden="true">${drawn}</div>`
        : `<div class="mk-card__art" aria-hidden="true">${mainEffectIcon(basicEffect) || getCardArt(type, color)}</div>`;

    // Name
    html += `<div class="mk-card__name">${escapeHtml(name)}</div>`;

    // Type only where it is not the usual action card
    if (type !== 'action') {
        html += `<div class="mk-card__type">${typeLabel}</div>`;
    }

    // Why a card is dimmed stays in the title (hover), not on the face.
    void disabledReason;

    // Effects (compact play-preview)
    if (effects.length > 0) {
        html += `<div class="mk-card__effects" aria-hidden="true" title="${escapeHtml(effects.join(' · '))}">${effects
            .slice(0, 3)
            .map((e) => `<span class="mk-card__effect">${escapeHtml(e)}</span>`)
            .join('')}</div>`;
    }

    // (Every card can go sideways: no extra corner mark for it.)
    void showSideways; void canPlaySideways;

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
const EFFECT_WORDS: Array<[string, string, string]> = [
    ['movement', '👣', 'Bewegung'],
    ['attack', '⚔️', 'Angriff'],
    ['ranged', '🏹', 'Fernkampf'],
    ['siege', '🏰', 'Belagerung'],
    ['block', '🛡️', 'Block'],
    ['influence', '💬', 'Einfluss'],
    ['healing', '💚', 'Heilung']
];

/** "+2 Bewegung" lines for the card face (basic effect only). */
function basicEffectLines(basic: any): string[] {
    const lines = EFFECT_WORDS.filter(([key]) => basic?.[key]).map(([key, , word]) => `+${basic[key]} ${word}`);
    if (basic?.mana) lines.push('+Mana');
    return lines.slice(0, 2);
}

function mainEffectIcon(basic: any): string {
    return EFFECT_WORDS.find(([key]) => basic?.[key])?.[1] || '';
}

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

    if (effect.condition === CONDITION_REPUTATION_LOSS) {
        html += `<div class="effect-row">
                    <span class="effect-label">⚖️ Ansehen</span>
                    <span class="effect-value">${REPUTATION_LOSS_PER_PLAY}</span>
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
export interface CardPreviewChoices {
    /** Sideways bonuses that make sense now (default: movement, attack, block). */
    sideways?: string[];
    /** Basic play allowed (default true). */
    canPlay?: boolean;
    /** Strong play allowed (default true when the card has a strong effect). */
    canPlayStrong?: boolean;
    /** Why strong play is not possible (shown under the buttons). */
    strongReason?: string;
    /** Sideways play allowed (default true). */
    canPlaySideways?: boolean;
    /** Which way is the main one (gold, focused). Default: play. */
    primary?: 'play' | 'sideways';
    /** A line for the player, e.g. what the tutorial step wants. */
    note?: string;
}

export interface CardPreviewOptions {
    card: CardData;
    onPlay?: (useStrong: boolean) => void;
    onClose?: () => void;
    onPlaySideways?: (effectType: string) => void;
    choices?: CardPreviewChoices;
}

let previewModal: HTMLElement | null = null;
let previewOverlay: HTMLElement | null = null;
let previewCleanup: (() => void) | null = null;

export function showCardPreview(options: CardPreviewOptions): void {
    hideCardPreview();

    const { card, onPlay, onClose, onPlaySideways, choices = {} } = options;
    const name = card.name || 'Unknown';
    const color = card.color;
    const basicEffect = card.basicEffect || {};
    const strongEffect = card.strongEffect;
    const hasStrong = !!strongEffect && Object.keys(strongEffect).length > 0;
    const sidewaysPossible = card.canPlaySideways?.() ?? true;

    previewOverlay = document.createElement('div');
    previewOverlay.className = 'mk-card-preview-overlay';
    previewOverlay.setAttribute('role', 'dialog');
    previewOverlay.setAttribute('aria-modal', 'true');
    previewOverlay.setAttribute('aria-labelledby', 'mk-card-preview-title');

    const modal = document.createElement('div');
    previewModal = modal;
    modal.className = `mk-card-preview${color ? ` mk-card-preview--${color}` : ''}`;
    modal.id = 'mk-card-preview-modal';
    modal.innerHTML = buildPreviewHTML({
        name,
        color,
        type: card.type || 'action',
        basicEffect,
        strongEffect: hasStrong ? strongEffect : undefined,
        sideways: sidewaysPossible ? (choices.sideways ?? ['movement', 'attack', 'block']) : [],
        canPlay: choices.canPlay ?? true,
        canPlayStrong: hasStrong && (choices.canPlayStrong ?? true),
        strongReason: choices.strongReason,
        canPlaySideways: choices.canPlaySideways ?? true,
        primary: choices.primary ?? 'play',
        note: choices.note
    });

    const close = () => {
        if (onClose) onClose();
        hideCardPreview();
    };

    previewOverlay.addEventListener('click', (e) => {
        if (e.target === previewOverlay) close();
    });

    // Capture phase, and the key stops here: Escape closes only this window.
    // It used to reach the tutorial as well, which then skipped the tutorial.
    const keyHandler = (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
    };
    document.addEventListener('keydown', keyHandler, true);
    // One cleanup for every way out (button, Escape, backdrop, a new
    // preview): the Escape listener used to stay behind after each window.
    previewCleanup = () => document.removeEventListener('keydown', keyHandler, true);

    modal.querySelectorAll<HTMLButtonElement>('button[data-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;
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

    // Focus the main way (what the player most likely wants), else the first
    // button that can be used.
    const target = (modal.querySelector('button.is-primary:not([disabled])') ||
        modal.querySelector('button:not([disabled])')) as HTMLElement | null;
    target?.focus();
}

export function hideCardPreview(): void {
    previewCleanup?.();
    previewCleanup = null;
    if (previewOverlay?.parentNode) {
        previewOverlay.parentNode.removeChild(previewOverlay);
    }
    previewOverlay = null;
    previewModal = null;
}

/** Label of an effect key in the current language. */
function effectLabel(key: string): string {
    const translated = t(`cards.actions.${key}`);
    if (translated && translated !== `cards.actions.${key}`) return translated;
    return _effectNames[key] || key;
}

function drawnIcon(key: string): string {
    const svg = CARD_ICONS[key];
    return svg ? `<span class="mk-card-preview__icon" aria-hidden="true">${svg}</span>` : '';
}

/** "2 Einfluss" chips for one effect, with the drawn symbol. */
function effectChipsHTML(effect: any): string {
    let html = '';
    for (const field of EFFECT_FIELDS) {
        const value = effect?.[field.key];
        if (typeof value !== 'number' || value === 0) continue;
        html += `<span class="mk-card-preview__chip">${drawnIcon(field.key)}<b>${value}</b> ${escapeHtml(effectLabel(field.key))}</span>`;
    }
    return html;
}

function buildPreviewHTML(params: {
    name: string;
    color: string | null;
    type: string;
    basicEffect: any;
    strongEffect?: any;
    sideways: string[];
    canPlay: boolean;
    canPlayStrong: boolean;
    strongReason?: string;
    canPlaySideways: boolean;
    primary: 'play' | 'sideways';
    note?: string;
}): string {
    const { name, color, basicEffect, strongEffect, sideways, canPlay, canPlayStrong,
        strongReason, canPlaySideways, primary, note } = params;
    const colorName = color ? t(`cards.colors.${color}`) : '';

    let html = `<div class="mk-card-preview__header">
        <h2 id="mk-card-preview-title">${escapeHtml(name)}</h2>
        ${colorName ? `<span class="mk-card-preview__color">${escapeHtml(colorName)}</span>` : ''}
    </div>`;

    html += '<div class="mk-card-preview__body">';
    const basicChips = effectChipsHTML(basicEffect);
    if (basicChips) {
        html += `<div class="mk-card-preview__row"><span class="mk-card-preview__label">${escapeHtml(t('cards.basic'))}</span>${basicChips}</div>`;
    }
    const strongChips = strongEffect ? effectChipsHTML(strongEffect) : '';
    if (strongChips) {
        html += `<div class="mk-card-preview__row"><span class="mk-card-preview__label">${escapeHtml(t('cards.preview.strongLabel'))}</span>${strongChips}</div>`;
    }
    if (note) html += `<p class="mk-card-preview__note">${escapeHtml(note)}</p>`;
    html += '</div>';

    html += '<div class="mk-card-preview__actions">';
    if (sideways.length > 0) {
        const sidePrimary = primary === 'sideways' && canPlaySideways;
        html += `<div class="mk-card-preview__sideways"><span class="mk-card-preview__label">${escapeHtml(t('cards.sideways'))}</span>`;
        html += sideways.map((k) => `<button type="button" data-action="play-sideways" data-effect="${k}"
            class="${sidePrimary ? 'is-primary' : ''}"${canPlaySideways ? '' : ' disabled'}>${drawnIcon(k)}+1 ${escapeHtml(effectLabel(k))}</button>`).join('');
        html += '</div>';
    }
    const playPrimary = primary === 'play' && canPlay;
    html += '<div class="mk-card-preview__buttons">';
    html += `<button type="button" data-action="play" class="${playPrimary ? 'is-primary' : ''}"${canPlay ? '' : ' disabled'}>${escapeHtml(t('cards.preview.playBasic'))}</button>`;
    if (strongEffect && Object.keys(strongEffect).length > 0) {
        const strongOk = canPlay && canPlayStrong;
        html += `<button type="button" data-action="play-strong"${strongOk ? '' : ' disabled'}${strongReason ? ` title="${escapeHtml(strongReason)}"` : ''}>${escapeHtml(t('cards.preview.playStrong'))}</button>`;
    }
    html += `<button type="button" data-action="close" class="is-quiet">${escapeHtml(t('cards.preview.close'))}</button>`;
    html += '</div>';
    if (strongEffect && canPlay && !canPlayStrong && strongReason) {
        html += `<p class="mk-card-preview__hint">${escapeHtml(strongReason)}</p>`;
    }
    html += '</div>';
    return html;
}

/** Kept for callers that inject styles explicitly; the styles live in Card.css. */
export function injectCardPreviewStyles(): void {
    /* no-op: see Card.css (CARD PREVIEW MODAL) */
}
