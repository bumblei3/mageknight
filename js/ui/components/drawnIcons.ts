/**
 * Drawn icons for the HUD, in the style of the drawn map and cards: the
 * enemy token (same drawing as on the map), a mana crystal for the dice,
 * and the card symbols for small labels. No emoji next to drawn things.
 */
import { drawEnemyToken, drawHeroToken } from '../../hexgrid/terrainArt';
import { CARD_ICONS } from './cardArt';

/** A faceted crystal in currentColor, for mana dice. */
export const MANA_GEM_SVG =
    '<svg class="mana-gem" viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" focusable="false">' +
    '<path d="M24 4l14 12-14 28L10 16z" fill="currentColor"/>' +
    '<path d="M10 16h28M24 4l-6 12 6 28 6-28z" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M18 16l6-12 6 12z" fill="rgba(255,255,255,.45)"/>' +
    '</svg>';

/** Small inline version of a card symbol (shield, sword, boot …). */
export function inlineIcon(key: string): string {
    const svg = CARD_ICONS[key];
    return svg ? `<span class="mk-inline-icon" aria-hidden="true">${svg}</span>` : '';
}

const tokenCache = new Map<string, string>();

/**
 * The enemy's map token as an <img>, drawn once per type. '' when the
 * browser cannot draw (then the caller keeps its emoji).
 */
export function enemyTokenImg(enemy: any, px = 56): string {
    const key = `${enemy?.type || enemy?.id || enemy?.name}:${px}`;
    let url = tokenCache.get(key);
    if (url === undefined) {
        url = '';
        try {
            const canvas = document.createElement('canvas');
            const scale = 2; // crisp on high-DPI screens
            canvas.width = canvas.height = px * scale;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                drawEnemyToken(ctx, px, px, px * 0.92, enemy, { badges: false });
                url = String(canvas.toDataURL('image/png') || '');
            }
        } catch { url = ''; }
        if (!url.startsWith('data:image/png')) url = '';
        tokenCache.set(key, url);
    }
    return url ? `<img class="enemy-token" src="${url}" width="${px}" height="${px}" alt="">` : '';
}

/**
 * The hero as the same drawn token the map shows, as a PNG data URL for the
 * hero panel. '' when there is no canvas (the caller keeps its fallback).
 */
export function heroTokenUrl(px = 48): string {
    const key = `hero:${px}`;
    let url = tokenCache.get(key);
    if (url === undefined) {
        url = '';
        try {
            const canvas = document.createElement('canvas');
            const scale = 2;
            canvas.width = canvas.height = px * scale;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                drawHeroToken(ctx, px, px, px * 0.92);
                url = String(canvas.toDataURL('image/png') || '');
            }
        } catch { url = ''; }
        if (!url.startsWith('data:image/png')) url = '';
        tokenCache.set(key, url);
    }
    return url;
}

/** Fill every [data-icon="…"] placeholder with its drawn symbol. */
export function applyDrawnIcons(root: ParentNode = document): void {
    root.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
        const svg = CARD_ICONS[el.dataset.icon || ''];
        if (svg && !el.querySelector('svg')) el.innerHTML = svg;
    });
}
