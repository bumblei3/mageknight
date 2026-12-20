/**
 * Drawn card symbols (inline SVG, no image files, no emoji): one per basic
 * effect, in the style of the drawn map. They use currentColor, so the
 * card's CSS decides the colour.
 */

const svg = (body: string): string =>
    `<svg class="mk-card__icon" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false">${body}</svg>`;

export const CARD_ICONS: Record<string, string> = {
    // A boot: cuffed shaft, laces, rounded toe, heel and sole; dust behind.
    movement: svg(
        '<path d="M15 5h13l-1 4v15l8 3c5 2 8 5 8 9v2H12l1-6V9z" fill="currentColor"/>' +
        '<path d="M14 5h15v5H14z" fill="rgba(0,0,0,.25)"/>' +
        '<path d="M20 15h6M20 19h6M20 23h6" stroke="rgba(0,0,0,.35)" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M11 38h33v4H11z" fill="rgba(0,0,0,.4)"/>' +
        '<circle cx="6" cy="40" r="1.8" fill="currentColor" opacity=".55"/><circle cx="3" cy="35" r="1.3" fill="currentColor" opacity=".35"/>'
    ),
    // A sword, point up.
    attack: svg(
        '<path d="M24 3l4 6v21h-8V9z" fill="currentColor"/>' +
        '<path d="M14 30h20v4H14z" fill="currentColor"/>' +
        '<path d="M22 34h4v8h-4z" fill="currentColor" opacity=".85"/>' +
        '<circle cx="24" cy="44" r="2.5" fill="currentColor"/>' +
        '<path d="M24 6v22" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/>'
    ),
    // A heater shield with a cross band.
    block: svg(
        '<path d="M24 4l16 5v12c0 11-7 19-16 23C15 40 8 32 8 21V9z" fill="currentColor"/>' +
        '<path d="M24 9v30M13 20h22" stroke="rgba(0,0,0,.3)" stroke-width="3"/>'
    ),
    // A speech bubble with three dots.
    influence: svg(
        '<path d="M6 10h36v22H22l-9 8v-8H6z" fill="currentColor"/>' +
        '<circle cx="16" cy="21" r="2.5" fill="rgba(0,0,0,.35)"/><circle cx="24" cy="21" r="2.5" fill="rgba(0,0,0,.35)"/><circle cx="32" cy="21" r="2.5" fill="rgba(0,0,0,.35)"/>'
    ),
    // A heart with a plus.
    healing: svg(
        '<path d="M24 42S6 31 6 18a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 13-18 24-18 24z" fill="currentColor"/>' +
        '<path d="M24 17v12M18 23h12" stroke="rgba(0,0,0,.35)" stroke-width="3.5" stroke-linecap="round"/>'
    ),
    // A drawn bow with an arrow.
    ranged: svg(
        '<path d="M14 4c14 6 14 34 0 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M14 4v40" stroke="currentColor" stroke-width="1.5" opacity=".7"/>' +
        '<path d="M10 24h30" stroke="currentColor" stroke-width="3"/><path d="M40 24l-7-5v10z" fill="currentColor"/>'
    ),
    // A tower with battlements.
    siege: svg(
        '<path d="M12 8h6v5h4V8h4v5h4V8h6v12l-3 3v19H15V23l-3-3z" fill="currentColor"/>' +
        '<path d="M21 42v-8a3 3 0 0 1 6 0v8z" fill="rgba(0,0,0,.35)"/>'
    ),
    // A mana drop.
    mana: svg(
        '<path d="M24 4C18 14 11 21 11 29a13 13 0 0 0 26 0c0-8-7-15-13-25z" fill="currentColor"/>' +
        '<path d="M18 30a6 6 0 0 0 5 6" stroke="rgba(255,255,255,.6)" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    ),
};

/** The order a card's basic effect is looked at for its main symbol. */
const ORDER = ['movement', 'attack', 'ranged', 'siege', 'block', 'influence', 'healing', 'mana'];

/** Drawn symbol for the card's main basic effect, or '' if none fits. */
export function cardIconFor(basic: any): string {
    const key = ORDER.find((k) => basic?.[k]);
    return key ? CARD_ICONS[key] : '';
}
