/**
 * Hand-drawn terrain for the tutorial's hexes (plains, forest, hills) and
 * board-game style tokens for hero and enemies: drawn on the canvas, no
 * image files and no emoji, so they look the same on every system and scale
 * with the hex size. Muted, board-game colours.
 *
 * Every hex gets its own fixed random layout from its q/r (not its pixel
 * position), so resizing the map does not reshuffle the trees.
 */

export interface TerrainArtStyle {
    base: string;
    light: string;
    dark: string;
}

export const TERRAIN_ART: Record<string, TerrainArtStyle> = {
    plains: { base: '#8fae5a', light: '#b5cc7a', dark: '#6c8a3f' },
    forest: { base: '#4a7a3e', light: '#6b9a52', dark: '#2f5428' },
    hills: { base: '#b8925a', light: '#d6b27a', dark: '#8a6a3a' },
};

/** True when this terrain is drawn here (and gets no emoji icon). */
export function hasTerrainArt(terrain?: string | null): boolean {
    return !!terrain && terrain in TERRAIN_ART;
}

/** Small seeded generator: same q/r, same layout. */
export function seededRandom(q: number, r: number): () => number {
    let s = (Math.imul(q + 1000, 73856093) ^ Math.imul(r + 1000, 19349663)) >>> 0;
    if (s === 0) s = 0x9e3779b9;
    return () => {
        s ^= s << 13; s >>>= 0;
        s ^= s >>> 17;
        s ^= s << 5; s >>>= 0;
        return s / 0x100000000;
    };
}

type Ctx = CanvasRenderingContext2D;

/** ctx.ellipse, or a circle where a stub canvas has no ellipse. */
function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
    if (typeof ctx.ellipse === 'function') ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    else ctx.arc(x, y, (rx + ry) / 2, 0, Math.PI * 2);
}

/** Points spread over the inner hex (radius 0.62), kept apart. */
function scatter(rand: () => number, count: number, size: number, minGap: number): Array<{ x: number; y: number }> {
    const pts: Array<{ x: number; y: number }> = [];
    for (let tries = 0; pts.length < count && tries < count * 30; tries++) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * size * 0.62;
        const p = { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.9 };
        if (pts.every((o) => Math.hypot(o.x - p.x, o.y - p.y) >= minGap)) pts.push(p);
    }
    // Back to front: lower trees overlap the ones behind them.
    return pts.sort((a, b) => a.y - b.y);
}

export function drawPlainsArt(ctx: Ctx, x: number, y: number, size: number, rand: () => number): void {
    const s = TERRAIN_ART.plains;
    // Soft lighter patches of meadow.
    for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(181, 204, 122, 0.35)';
        ctx.beginPath();
        oval(ctx, x + (rand() - 0.5) * size, y + (rand() - 0.5) * size * 0.8, size * (0.25 + rand() * 0.2), size * (0.12 + rand() * 0.08));
        ctx.fill();
    }
    // Grass tufts.
    ctx.strokeStyle = s.dark;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, size * 0.025);
    for (const p of scatter(rand, 11, size, size * 0.16)) {
        const h = size * (0.09 + rand() * 0.06);
        for (const lean of [-1, 0, 1]) {
            ctx.beginPath();
            ctx.moveTo(x + p.x + lean * size * 0.02, y + p.y);
            ctx.quadraticCurveTo(x + p.x + lean * size * 0.03, y + p.y - h * 0.6, x + p.x + lean * size * 0.06, y + p.y - h);
            ctx.stroke();
        }
    }
    // A few flowers.
    for (const p of scatter(rand, 4, size, size * 0.25)) {
        ctx.fillStyle = rand() < 0.5 ? '#f3e6a0' : '#f2f2ea';
        ctx.beginPath();
        ctx.arc(x + p.x, y + p.y, Math.max(1, size * 0.03), 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawPine(ctx: Ctx, x: number, y: number, h: number): void {
    const s = TERRAIN_ART.forest;
    const w = h * 0.55;
    // Shadow on the ground.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    oval(ctx, x + w * 0.15, y + h * 0.04, w * 0.55, h * 0.1);
    ctx.fill();
    // Trunk.
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(x - h * 0.05, y - h * 0.18, h * 0.1, h * 0.2);
    // Three layers of needles, lit from the left.
    for (let i = 0; i < 3; i++) {
        const top = y - h * (0.45 + i * 0.22);
        const bottom = y - h * (0.12 + i * 0.22);
        const half = w * (0.5 - i * 0.12);
        ctx.fillStyle = s.dark;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x + half, bottom);
        ctx.lineTo(x - half, bottom);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = s.light;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x - half, bottom);
        ctx.lineTo(x - half * 0.1, bottom);
        ctx.closePath();
        ctx.fill();
    }
}

export function drawForestArt(ctx: Ctx, x: number, y: number, size: number, rand: () => number): void {
    for (const p of scatter(rand, 6, size, size * 0.3)) {
        drawPine(ctx, x + p.x, y + p.y + size * 0.15, size * (0.42 + rand() * 0.14));
    }
}

export function drawHillsArt(ctx: Ctx, x: number, y: number, size: number, rand: () => number): void {
    const s = TERRAIN_ART.hills;
    const bumps = [
        { dx: -0.28, dy: 0.12, w: 0.42, h: 0.34 },
        { dx: 0.22, dy: 0.18, w: 0.38, h: 0.28 },
        { dx: -0.02, dy: -0.12, w: 0.46, h: 0.4 },
    ].sort((a, b) => a.dy - b.dy);
    for (const b of bumps) {
        const bx = x + (b.dx + (rand() - 0.5) * 0.08) * size;
        const by = y + (b.dy + (rand() - 0.5) * 0.06) * size + size * 0.12;
        const bw = b.w * size;
        const bh = b.h * size;
        const g = ctx.createLinearGradient(bx - bw, by - bh, bx + bw, by);
        g.addColorStop(0, s.light);
        g.addColorStop(0.55, s.base);
        g.addColorStop(1, s.dark);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - bw, by);
        ctx.bezierCurveTo(bx - bw * 0.6, by - bh * 1.25, bx + bw * 0.6, by - bh * 1.25, bx + bw, by);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(80, 55, 25, 0.45)';
        ctx.lineWidth = Math.max(1, size * 0.02);
        ctx.stroke();
    }
    // Pebbles.
    ctx.fillStyle = 'rgba(120, 110, 95, 0.8)';
    for (const p of scatter(rand, 4, size, size * 0.2)) {
        ctx.beginPath();
        oval(ctx, x + p.x, y + p.y + size * 0.3, size * 0.04, size * 0.025);
        ctx.fill();
    }
}

/** Draws the art for a hex; the caller has already clipped to the hex. */
export function drawTerrainArt(ctx: Ctx, terrain: string, x: number, y: number, size: number, q: number, r: number): boolean {
    const rand = seededRandom(q, r);
    ctx.save();
    switch (terrain) {
        case 'plains': drawPlainsArt(ctx, x, y, size, rand); break;
        case 'forest': drawForestArt(ctx, x, y, size, rand); break;
        case 'hills': drawHillsArt(ctx, x, y, size, rand); break;
        default: ctx.restore(); return false;
    }
    ctx.restore();
    return true;
}

/** Round cardboard-style token: shadow, rim, face. */
function tokenDisc(ctx: Ctx, x: number, y: number, radius: number, face: string, rim: string): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    oval(ctx, x + radius * 0.12, y + radius * 0.2, radius, radius * 0.95);
    ctx.fill();
    const g = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.35, radius * 0.1, x, y, radius);
    g.addColorStop(0, '#fbf6e8');
    g.addColorStop(1, face);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(2, radius * 0.14);
    ctx.strokeStyle = rim;
    ctx.stroke();
}

/** The hero: a wizard with pointed hat, beard and staff. */
export function drawHeroToken(ctx: Ctx, x: number, y: number, radius: number): void {
    ctx.save();
    tokenDisc(ctx, x, y, radius, '#e6dcc2', '#c9a227');
    const u = radius / 10;
    // Staff with orb.
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = Math.max(1.5, u * 0.9);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 5 * u, y + 7 * u);
    ctx.lineTo(x + 5 * u, y - 5 * u);
    ctx.stroke();
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(x + 5 * u, y - 6 * u, 1.6 * u, 0, Math.PI * 2);
    ctx.fill();
    // Robe.
    ctx.fillStyle = '#5b3f8c';
    ctx.beginPath();
    ctx.moveTo(x - 5 * u, y + 7.5 * u);
    ctx.quadraticCurveTo(x - 4 * u, y, x - 2 * u, y - 0.5 * u);
    ctx.lineTo(x + 2 * u, y - 0.5 * u);
    ctx.quadraticCurveTo(x + 4 * u, y, x + 4.5 * u, y + 7.5 * u);
    ctx.closePath();
    ctx.fill();
    // Face.
    ctx.fillStyle = '#f1c9a0';
    ctx.beginPath();
    ctx.arc(x - 0.3 * u, y - 2 * u, 2.3 * u, 0, Math.PI * 2);
    ctx.fill();
    // Beard.
    ctx.fillStyle = '#f5f5f0';
    ctx.beginPath();
    ctx.moveTo(x - 2.3 * u, y - 1.5 * u);
    ctx.lineTo(x + 1.7 * u, y - 1.5 * u);
    ctx.lineTo(x - 0.3 * u, y + 3.5 * u);
    ctx.closePath();
    ctx.fill();
    // Hat: brim and cone with a bent tip.
    ctx.fillStyle = '#4a3275';
    ctx.beginPath();
    oval(ctx, x - 0.3 * u, y - 3.8 * u, 4.2 * u, 1.1 * u);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 3 * u, y - 4 * u);
    ctx.quadraticCurveTo(x - 1 * u, y - 8 * u, x + 2.5 * u, y - 9 * u);
    ctx.quadraticCurveTo(x + 0.5 * u, y - 7 * u, x + 2.4 * u, y - 4 * u);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

/** An orc face: green skin, tusks, angry brows. */
function drawOrcFace(ctx: Ctx, x: number, y: number, u: number): void {
    ctx.fillStyle = '#6f8f3a';
    ctx.beginPath();
    oval(ctx, x, y + 0.5 * u, 5.2 * u, 5.6 * u);
    ctx.fill();
    // Ears.
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + side * 4.5 * u, y - 1 * u);
        ctx.lineTo(x + side * 7.5 * u, y - 3 * u);
        ctx.lineTo(x + side * 4.8 * u, y + 1.5 * u);
        ctx.closePath();
        ctx.fill();
    }
    // Brows and eyes.
    ctx.strokeStyle = '#2d3a16';
    ctx.lineWidth = Math.max(1.5, u * 0.8);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + side * 3.4 * u, y - 2.6 * u);
        ctx.lineTo(x + side * 0.8 * u, y - 1.4 * u);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(x + side * 2 * u, y - 0.6 * u, 0.9 * u, 0, Math.PI * 2);
        ctx.fill();
    }
    // Mouth and tusks.
    ctx.strokeStyle = '#2d3a16';
    ctx.beginPath();
    ctx.moveTo(x - 2.4 * u, y + 3 * u);
    ctx.quadraticCurveTo(x, y + 2.2 * u, x + 2.4 * u, y + 3 * u);
    ctx.stroke();
    ctx.fillStyle = '#f5f0dc';
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + side * 1.9 * u, y + 3 * u);
        ctx.lineTo(x + side * 1.4 * u, y + 0.9 * u);
        ctx.lineTo(x + side * 1.0 * u, y + 2.9 * u);
        ctx.closePath();
        ctx.fill();
    }
}

/** A small round value badge (armor blue, attack red). */
function badge(ctx: Ctx, x: number, y: number, r: number, color: string, text: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.18);
    ctx.strokeStyle = '#f8f5ea';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(r * 1.25)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + r * 0.05);
}

/**
 * Enemy token: drawn orc face for orcs, the enemy's icon otherwise; armor
 * (blue) and attack (red) badges at the bottom.
 */
export function drawEnemyToken(ctx: Ctx, x: number, y: number, radius: number, enemy: any, opts: { badges?: boolean } = {}): void {
    ctx.save();
    tokenDisc(ctx, x, y, radius, '#d9cdb0', '#9b2c2c');
    const u = radius / 10;
    if (String(enemy?.type || enemy?.id || '').toLowerCase().includes('orc')) {
        drawOrcFace(ctx, x, y - 0.8 * u, u);
    } else {
        ctx.font = `${Math.round(radius * 1.1)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(enemy?.icon || '👹', x, y);
    }
    const br = Math.max(6, radius * 0.32);
    if (opts.badges === false) { ctx.restore(); return; }
    if (enemy?.armor) badge(ctx, x - radius * 0.72, y + radius * 0.72, br, '#2b5fa8', String(enemy.armor));
    if (enemy?.attack) badge(ctx, x + radius * 0.72, y + radius * 0.72, br, '#a83232', String(enemy.attack));
    ctx.restore();
}


/**
 * The back of a map tile, for hexes not explored yet: a parchment-blue
 * face with a compass-rose pattern and a large "?", clearly brighter than
 * the dark table so the player sees where to explore.
 */
export function drawTileBack(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
    const g = ctx.createRadialGradient(x, y - size * 0.3, size * 0.1, x, y, size);
    g.addColorStop(0, '#4f6d8f');
    g.addColorStop(1, '#2c4260');
    ctx.fillStyle = g;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);

    // Compass rose: thin rays and two rings.
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 214, 170, 0.28)';
    ctx.lineWidth = Math.max(1, size * 0.02);
    for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * size * 0.18, y + Math.sin(a) * size * 0.18);
        ctx.lineTo(x + Math.cos(a) * size * 0.85, y + Math.sin(a) * size * 0.85);
        ctx.stroke();
    }
    for (const r of [0.5, 0.72]) {
        ctx.beginPath();
        ctx.arc(x, y, size * r, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();

    // The "?" in parchment colour with a soft shadow.
    ctx.save();
    ctx.font = `bold ${Math.round(size * 0.62)}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillText('?', x + size * 0.03, y + size * 0.05);
    ctx.fillStyle = '#efe3c2';
    ctx.fillText('?', x, y);
    ctx.restore();
}
