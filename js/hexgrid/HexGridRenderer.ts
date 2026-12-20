/**
 * HexGridRenderer - Rendering functions for hex grid
 * Handles all canvas drawing, textures, highlighting, and visual effects
 */
import { HexGridLogic, HexData } from './HexGridLogic';
import { SITE_INFO } from '../sites';
import { TERRAIN_VISUALS, TERRAIN_TYPES } from '../constants';

interface HexDrawOptions {
    fillColor?: string;
    strokeColor?: string;
    lineWidth?: number;
    highlight?: boolean;
    /** Tutorial pulse outline (separate channel from gameplay highlight) */
    tutorial?: boolean;
    revealed?: boolean;
    terrain?: string;
    /** Enemy on hex — combat if you move here */
    danger?: boolean;
}

export class HexGridRenderer {
    public canvas: HTMLCanvasElement;
    public ctx: CanvasRenderingContext2D;
    public logic: HexGridLogic;
    public hexSize: number;
    public selectedHex: { q: number; r: number } | null;
    public highlightedHexes: Set<string>;
    /** Path cost for highlighted reachable hexes (key → cost) */
    public hexCosts: Map<string, number>;
    /** Hexes that start combat if entered (enemy present) */
    public dangerHexes: Set<string>;
    /** Tutorial pulse-outline hexes — independent channel, never cleared by gameplay highlight churn */
    public tutorialHexes: Set<string>;
    /** Hover path preview (ordered hexes from first step to target) */
    public pathPreview: Array<{ q: number; r: number }>;
    public pathPreviewCost: number | null;
    public animationFrame: number;
    public ambientLight: number;
    public heroPosition: { q: number; r: number } | null;
    public visionRadius: number;
    public debugMode: boolean;

    constructor(canvas: HTMLCanvasElement, logic: HexGridLogic) {
        this.canvas = canvas;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not get 2D context');
        this.ctx = context;
        this.logic = logic;
        this.hexSize = logic.hexSize;
        this.selectedHex = null;
        this.highlightedHexes = new Set();
        this.hexCosts = new Map();
        this.dangerHexes = new Set();
        this.tutorialHexes = new Set();
        this.pathPreview = [];
        this.pathPreviewCost = null;
        this.animationFrame = 0;
        this.ambientLight = 1.0;
        this.heroPosition = null;
        this.visionRadius = 2;
        this.debugMode = false;
    }

    // ========== Coordinate Helpers (delegate to logic with canvas offset) ==========

    axialToPixel(q: number, r: number) {
        // Guard against invalid coordinates (e.g., from corrupted save state)
        if (!Number.isFinite(q) || !Number.isFinite(r)) {
            console.warn('[HexGridRenderer] Invalid coordinates for axialToPixel:', q, r);
            return { x: this.canvas.width / 2, y: this.canvas.height / 2 };
        }
        const offset = this.logic.axialToPixelOffset(q, r);
        return {
            x: offset.x + this.canvas.width / 2,
            y: offset.y + this.canvas.height / 2
        };
    }

    pixelToAxial(x: number, y: number) {
        const offsetX = x - this.canvas.width / 2;
        const offsetY = y - this.canvas.height / 2;
        return this.logic.pixelOffsetToAxial(offsetX, offsetY);
    }

    // ========== State ==========

    setTimeOfDay(isNight: boolean) {
        this.ambientLight = isNight ? 0.6 : 1.0;
    }

    highlightHexes(hexList: Array<{ q: number; r: number; cost?: number; danger?: boolean }>) {
        this.highlightedHexes.clear();
        this.hexCosts.clear();
        this.dangerHexes.clear();
        hexList.forEach(hex => {
            const key = this.logic.getHexKey(hex.q, hex.r);
            this.highlightedHexes.add(key);
            if (typeof hex.cost === 'number') {
                this.hexCosts.set(key, hex.cost);
            }
            if (hex.danger) {
                this.dangerHexes.add(key);
            }
        });
    }

    clearHighlights() {
        this.highlightedHexes.clear();
        this.hexCosts.clear();
        this.dangerHexes.clear();
        this.clearPathPreview();
    }

    /** Tutorial-only pulse outlines; independent from gameplay highlights above. */
    setTutorialHexes(hexList: Array<{ q: number; r: number }>) {
        this.tutorialHexes.clear();
        hexList.forEach(hex => {
            this.tutorialHexes.add(this.logic.getHexKey(hex.q, hex.r));
        });
    }

    clearTutorialHexes() {
        this.tutorialHexes.clear();
    }

    setPathPreview(path: Array<{ q: number; r: number }>, totalCost?: number) {
        this.pathPreview = path ? [...path] : [];
        this.pathPreviewCost = typeof totalCost === 'number' ? totalCost : null;
    }

    clearPathPreview() {
        this.pathPreview = [];
        this.pathPreviewCost = null;
    }

    selectHex(q: number, r: number) {
        this.selectedHex = { q, r };
    }

    clearSelection() {
        this.selectedHex = null;
    }

    // ========== Core Rendering ==========

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    render(hero: any = null, enemies: any[] = []) {
        this.animationFrame++;
        this.clear();

        if (hero) {
            this.heroPosition = hero.position;
        }

        // Draw all hexes
        for (const [key, hexData] of this.logic.hexes) {
            const isHighlighted = this.highlightedHexes.has(key);
            const isDanger = this.dangerHexes.has(key);
            const isSelected = this.selectedHex &&
                this.selectedHex.q === hexData.q &&
                this.selectedHex.r === hexData.r;

            const fillColor = this.getTerrainColor(hexData.terrain);

            this.drawHex(hexData.q, hexData.r, {
                fillColor,
                highlight: isHighlighted || (isSelected || false),
                revealed: hexData.revealed,
                terrain: hexData.terrain,
                danger: isDanger
            });

            if (!hexData.revealed) continue;

            if (hexData.terrain) {
                if (hexData.site) {
                    const icon = typeof hexData.site.getIcon === 'function'
                        ? hexData.site.getIcon()
                        : (SITE_INFO[hexData.site.type]?.icon || '❓');
                    this.drawHexIcon(hexData.q, hexData.r, icon, -10);
                } else {
                    this.drawHexIcon(hexData.q, hexData.r, this.getTerrainIcon(hexData.terrain), -10);
                }
            }

            // Movement cost on reachable hexes (bottom of hex)
            if (isHighlighted && this.hexCosts.has(key)) {
                const cost = this.hexCosts.get(key)!;
                this.drawMovementCost(hexData.q, hexData.r, cost, isDanger);
            }

            if (this.debugMode) {
                this.drawHexText(hexData.q, hexData.r, `${hexData.q},${hexData.r}`, { fontSize: 10 });
            }
        }

        // Tutorial target glow on top of all hexes, so neighbours drawn
        // later cannot paint over it.
        this.tutorialHexes.forEach((key) => {
            const hex = this.logic.hexes.get(key);
            if (hex) this.drawTutorialGlow(hex.q, hex.r);
        });

        // Draw path preview under entities
        if (this.pathPreview.length > 0 && this.heroPosition) {
            this.drawPathPreview(this.heroPosition, this.pathPreview);
        }

        // Hero and enemy on one hex (a fight): draw them apart, the enemy up
        // right and the hero down left, so neither hides the other.
        const heroPos = hero ? (hero.displayPosition || hero.position) : null;
        const shared = (p: any) => !!heroPos && !!p && p.q === heroPos.q && p.r === heroPos.r;
        const apart = this.hexSize * 0.32;

        // Draw enemies
        enemies.forEach(enemy => {
            if (enemy.position) {
                const dx = shared(enemy.position) ? apart : 0;
                this.drawEnemy(enemy.position.q, enemy.position.r, enemy, dx, -dx);
            }
        });

        // Draw hero
        if (heroPos) {
            const pixel = this.axialToPixel(heroPos.q, heroPos.r);
            const dx = enemies.some((e) => e.position && shared(e.position)) ? apart : 0;
            this.drawHeroAt(pixel.x - dx, pixel.y + dx);
        }
    }

    /**
     * Dashed route from hero through path hexes (hover movement preview).
     */
    drawPathPreview(start: { q: number; r: number }, path: Array<{ q: number; r: number }>) {
        if (!path.length) return;
        const points = [start, ...path].map((h) => this.axialToPixel(h.q, h.r));
        if (points.length < 2) return;

        this.ctx.save();
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.strokeStyle = 'rgba(251, 191, 36, 0.95)';
        this.ctx.lineWidth = 3.5;
        if (typeof this.ctx.setLineDash === 'function') {
            this.ctx.setLineDash([8, 6]);
        }
        this.ctx.beginPath();
        this.ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            this.ctx.lineTo(points[i].x, points[i].y);
        }
        this.ctx.stroke();
        if (typeof this.ctx.setLineDash === 'function') {
            this.ctx.setLineDash([]);
        }

        // Target marker
        const end = points[points.length - 1];
        this.ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
        this.ctx.beginPath();
        this.ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();

        // Total cost bubble near target
        if (this.pathPreviewCost != null) {
            const label = String(this.pathPreviewCost);
            this.ctx.font = 'bold 12px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            const tw =
                typeof this.ctx.measureText === 'function'
                    ? this.ctx.measureText(label).width + 10
                    : label.length * 8 + 10;
            const bx = end.x;
            const by = end.y - this.hexSize * 0.55;
            this.ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
            this.ctx.fillRect(bx - tw / 2, by - 9, tw, 18);
            this.ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
            this.ctx.strokeRect(bx - tw / 2, by - 9, tw, 18);
            this.ctx.fillStyle = '#fde68a';
            this.ctx.fillText(label, bx, by);
        }
        this.ctx.restore();
    }

    // ========== Hex Drawing ==========

    drawMovementCost(q: number, r: number, cost: number, danger: boolean = false) {
        const pos = this.axialToPixel(q, r);
        const y = pos.y + this.hexSize * 0.45;
        const label = String(cost);
        const padX = 6;

        this.ctx.save();
        this.ctx.font = `bold ${Math.max(11, Math.floor(this.hexSize * 0.28))}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        const metrics =
            typeof this.ctx.measureText === 'function'
                ? this.ctx.measureText(label)
                : { width: label.length * 7 };
        const w = (metrics.width || label.length * 7) + padX * 2;
        const h = Math.max(14, this.hexSize * 0.32);

        // Pill background (rounded if arcTo exists; plain rect in test mocks / old ctx)
        this.ctx.fillStyle = danger ? 'rgba(185, 28, 28, 0.92)' : 'rgba(15, 23, 42, 0.88)';
        this.ctx.strokeStyle = danger ? 'rgba(252, 165, 165, 0.9)' : 'rgba(167, 139, 250, 0.85)';
        this.ctx.lineWidth = 1.5;
        const rx = pos.x - w / 2;
        const ry = y - h / 2;
        const radius = 6;
        this.ctx.beginPath();
        if (typeof this.ctx.arcTo === 'function') {
            this.ctx.moveTo(rx + radius, ry);
            this.ctx.arcTo(rx + w, ry, rx + w, ry + h, radius);
            this.ctx.arcTo(rx + w, ry + h, rx, ry + h, radius);
            this.ctx.arcTo(rx, ry + h, rx, ry, radius);
            this.ctx.arcTo(rx, ry, rx + w, ry, radius);
            this.ctx.closePath();
        } else if (typeof this.ctx.roundRect === 'function') {
            this.ctx.roundRect(rx, ry, w, h, radius);
        } else {
            this.ctx.rect(rx, ry, w, h);
        }
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.fillStyle = danger ? '#fecaca' : '#e9d5ff';
        this.ctx.fillText(label, pos.x, y);
        this.ctx.restore();
    }

    drawHex(q: number, r: number, options: HexDrawOptions = {}) {
        const pos = this.axialToPixel(q, r);
        const {
            fillColor = '#1a1a2e',
            strokeColor = '#374151',
            lineWidth = 2,
            highlight = false,
            revealed = true,
            terrain = null,
            danger = false
        } = options;

        // Draw hex path
        this.ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = 2 * Math.PI / 6 * i;
            const x = pos.x + this.hexSize * Math.cos(angle);
            const y = pos.y + this.hexSize * Math.sin(angle);
            if (i === 0) this.ctx.moveTo(x, y);
            else this.ctx.lineTo(x, y);
        }
        this.ctx.closePath();

        // Fill
        this.ctx.fillStyle = fillColor;
        this.ctx.fill();

        // Apply lighting
        let effectiveLight = this.ambientLight;
        if (this.ambientLight < 1.0 && this.heroPosition) {
            const dist = this.logic.distance(q, r, this.heroPosition.q, this.heroPosition.r);
            if (dist <= this.visionRadius) {
                const t = dist / (this.visionRadius + 1);
                effectiveLight = 1.0 - t * (1.0 - this.ambientLight);
            }
        }

        if (effectiveLight < 1.0) {
            this.ctx.fillStyle = `rgba(0, 0, 20, ${1 - effectiveLight})`;
            this.ctx.fill();
        }

        // 3D gradient effect
        const gradient = this.ctx.createRadialGradient(
            pos.x, pos.y - this.hexSize * 0.3, 0,
            pos.x, pos.y, this.hexSize
        );
        const baseColor = this.applyLighting(fillColor, effectiveLight);
        gradient.addColorStop(0, this.lightenColor(baseColor, 20 * effectiveLight));
        gradient.addColorStop(0.6, baseColor);
        gradient.addColorStop(1, this.darkenColor(baseColor, 20));

        this.ctx.fillStyle = gradient;
        this.ctx.fill();

        // Terrain texture
        if (revealed && terrain) {
            this.drawTerrainTexture(pos, terrain);
        }

        // Fog of War
        if (!revealed) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            this.ctx.fill();
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            this.ctx.font = '20px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('?', pos.x, pos.y);
        }

        // Inner shadow
        this.ctx.save();
        this.ctx.clip();
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.shadowBlur = 10;
        this.ctx.shadowOffsetY = 3;
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        this.ctx.restore();

        // Outer border
        this.ctx.strokeStyle = strokeColor;
        this.ctx.lineWidth = lineWidth;
        this.ctx.stroke();

        // Highlight (purple) or combat-danger (red)
        if (highlight) {
            this.ctx.save();
            if (danger) {
                this.ctx.shadowColor = '#ef4444';
                this.ctx.shadowBlur = 16;
                this.ctx.strokeStyle = '#ef4444';
                this.ctx.lineWidth = 3.5;
                this.ctx.stroke();
                this.ctx.globalAlpha = 0.35;
                this.ctx.strokeStyle = '#fca5a5';
                this.ctx.lineWidth = 6;
                this.ctx.stroke();
            } else {
                this.ctx.shadowColor = '#8b5cf6';
                this.ctx.shadowBlur = 15;
                this.ctx.strokeStyle = '#8b5cf6';
                this.ctx.lineWidth = 3;
                this.ctx.stroke();
                this.ctx.globalAlpha = 0.3;
                this.ctx.strokeStyle = '#ec4899';
                this.ctx.lineWidth = 5;
                this.ctx.stroke();
            }
            this.ctx.restore();
            this.ctx.globalAlpha = 1.0;
        }

    }

    /** Pulsing gold glow and tint for the hex the tutorial points at. */
    drawTutorialGlow(q: number, r: number) {
        const pos = this.axialToPixel(q, r);
        const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 260);
        this.ctx.save();
        this.ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            const x = pos.x + this.hexSize * Math.cos(angle);
            const y = pos.y + this.hexSize * Math.sin(angle);
            if (i === 0) this.ctx.moveTo(x, y); else this.ctx.lineTo(x, y);
        }
        this.ctx.closePath();
        this.ctx.fillStyle = `rgba(251, 191, 36, ${0.12 + 0.18 * pulse})`;
        this.ctx.fill();
        this.ctx.shadowColor = '#fbbf24';
        this.ctx.shadowBlur = 12 + 18 * pulse;
        this.ctx.strokeStyle = `rgba(253, 224, 71, ${0.75 + 0.25 * pulse})`;
        this.ctx.lineWidth = Math.max(4, this.hexSize * 0.08);
        this.ctx.stroke();
        this.ctx.restore();
    }

    drawHexText(q: number, r: number, text: string, options: any = {}) {
        const pos = this.axialToPixel(q, r);
        const { fontSize = 14, color = '#f9fafb', align = 'center' } = options;
        this.ctx.fillStyle = color;
        this.ctx.font = `${fontSize}px sans-serif`;
        this.ctx.textAlign = align;
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, pos.x, pos.y);
    }

    /** Icons grow with the hexes (sizes below are for the default 40). */
    private get iconScale(): number {
        return Math.max(1, (this.hexSize || 40) / 40);
    }

    drawHexIcon(q: number, r: number, icon: string, offsetY: number = 0) {
        const pos = this.axialToPixel(q, r);
        const s = this.iconScale;
        offsetY *= s;
        this.ctx.font = `${Math.round(24 * s)}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(icon, pos.x, pos.y + offsetY);
    }

    // ========== Entity Rendering ==========

    drawEnemy(q: number, r: number, enemy: any, dx: number = 0, dy: number = 0) {
        const at = this.axialToPixel(q, r);
        const pos = { x: at.x + dx, y: at.y + dy };
        const s = this.iconScale;
        const radius = 18 * s;

        this.ctx.save();
        this.ctx.shadowColor = enemy.color || '#ef4444';
        this.ctx.shadowBlur = 10;

        const gradient = this.ctx.createRadialGradient(
            pos.x - radius * 0.3, pos.y - radius * 0.3, 0,
            pos.x, pos.y, radius
        );
        const baseColor = enemy.color || '#ef4444';
        gradient.addColorStop(0, this.lightenColor(baseColor, 40));
        gradient.addColorStop(0.6, baseColor);
        gradient.addColorStop(1, this.darkenColor(baseColor, 20));

        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y + 10 * s, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = gradient;
        this.ctx.fill();
        this.ctx.strokeStyle = this.lightenColor(baseColor, 60);
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        this.ctx.restore();

        this.ctx.font = `${Math.round(28 * s)}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(enemy.icon || '👹', pos.x, pos.y + 10 * s);

        if (enemy.armor) {
            const barWidth = 30 * s, barHeight = 3 * s;
            const barX = pos.x - barWidth / 2, barY = pos.y - 12 * s;
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(barX, barY, barWidth, barHeight);
            this.ctx.fillStyle = '#3b82f6';
            this.ctx.fillRect(barX, barY, barWidth * Math.min(1, enemy.armor / 10), barHeight);
        }
    }

    drawHeroAt(x: number, y: number) {
        this.ctx.save();
        const s = this.iconScale;
        const pulse = Math.sin(Date.now() * 0.003) * 0.5 + 0.5;
        const gradient = this.ctx.createRadialGradient(x, y, 5 * s, x, y, (40 + pulse * 10) * s);
        gradient.addColorStop(0, 'rgba(168, 85, 247, 0.4)');
        gradient.addColorStop(1, 'rgba(168, 85, 247, 0)');
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(x, y, 50 * s, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 10 + pulse * 10;
        this.ctx.shadowColor = '#a855f7';
        this.ctx.font = `${Math.round(34 * s)}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('🧙', x, y);
        this.ctx.restore();
    }

    // ========== Textures ==========

    drawTerrainTexture(pos: { x: number; y: number }, terrain: string) {
        this.ctx.save();
        this.ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = 2 * Math.PI / 6 * i;
            const x = pos.x + this.hexSize * Math.cos(angle);
            const y = pos.y + this.hexSize * Math.sin(angle);
            if (i === 0) this.ctx.moveTo(x, y);
            else this.ctx.lineTo(x, y);
        }
        this.ctx.clip();

        switch (terrain) {
            case 'water': this.drawWaterTexture(pos); break;
            case 'forest': this.drawForestTexture(pos); break;
            case 'mountains': this.drawMountainTexture(pos); break;
            case 'desert': this.drawDesertTexture(pos); break;
            case 'plains': this.drawPlainsTexture(pos); break;
            case 'hills': this.drawHillsTexture(pos); break;
            case 'wasteland': this.drawWastelandTexture(pos); break;
        }
        this.ctx.restore();
    }

    drawWaterTexture(pos: { x: number; y: number }) {
        const wave = Math.sin(this.animationFrame * 0.05 + pos.x * 0.01) * 0.1;
        this.ctx.globalAlpha = 0.15 + wave * 0.1;
        this.ctx.fillStyle = '#60a5fa';
        this.ctx.fillRect(pos.x - this.hexSize, pos.y - this.hexSize, this.hexSize * 2, this.hexSize * 2);
        this.ctx.globalAlpha = 1.0;
    }

    drawForestTexture(pos: { x: number; y: number }) {
        const seed = pos.x * 7 + pos.y * 13;
        this.ctx.globalAlpha = 0.15;
        for (let i = 0; i < 6; i++) {
            const offsetX = (((seed + i * 37) % 80) - 40) * 0.6;
            const offsetY = (((seed + i * 53) % 80) - 40) * 0.6;
            const treeSize = 4 + ((seed + i) % 4);
            this.ctx.fillStyle = '#166534';
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x + offsetX, pos.y + offsetY - treeSize);
            this.ctx.lineTo(pos.x + offsetX - treeSize, pos.y + offsetY);
            this.ctx.lineTo(pos.x + offsetX + treeSize, pos.y + offsetY);
            this.ctx.closePath();
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1.0;
    }

    drawMountainTexture(pos: { x: number; y: number }) {
        const seed = pos.x * 11 + pos.y * 19;
        this.ctx.globalAlpha = 0.2;
        for (let i = 0; i < 3; i++) {
            const offsetX = (((seed + i * 23) % 60) - 30) * 0.5;
            const offsetY = (((seed + i * 17) % 40) - 20) * 0.4;
            const peakHeight = 8 + ((seed + i) % 6);
            const peakWidth = 6 + ((seed + i * 3) % 5);
            this.ctx.fillStyle = '#78716c';
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x + offsetX, pos.y + offsetY - peakHeight);
            this.ctx.lineTo(pos.x + offsetX - peakWidth, pos.y + offsetY + 4);
            this.ctx.lineTo(pos.x + offsetX + peakWidth, pos.y + offsetY + 4);
            this.ctx.closePath();
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1.0;
    }

    drawDesertTexture(pos: { x: number; y: number }) {
        this.ctx.globalAlpha = 0.1;
        this.ctx.fillStyle = '#f59e0b';
        const seed = pos.x * 11 + pos.y * 17;
        for (let i = 0; i < 8; i++) {
            const y = pos.y - this.hexSize / 2 + i * 5;
            const offset = Math.sin((seed + i) * 0.5) * 3;
            this.ctx.fillRect(pos.x - this.hexSize + offset, y, this.hexSize * 1.5, 1);
        }
        this.ctx.globalAlpha = 1.0;
    }

    drawPlainsTexture(pos: { x: number; y: number }) {
        const seed = pos.x * 5 + pos.y * 11;
        this.ctx.globalAlpha = 0.12;
        this.ctx.strokeStyle = '#15803d';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < 18; i++) {
            const x = pos.x + (((seed + i * 5) % 100) - 50) * 0.5;
            const y = pos.y + (((seed + i * 7) % 100) - 50) * 0.5;
            const height = 3 + ((seed + i) % 4);
            const sway = Math.sin((seed + i) * 0.3) * 2;
            for (let j = -1; j <= 1; j++) {
                this.ctx.beginPath();
                this.ctx.moveTo(x + j, y);
                this.ctx.quadraticCurveTo(x + j + sway * 0.5, y - height * 0.6, x + sway + j * 0.5, y - height);
                this.ctx.stroke();
            }
        }
        this.ctx.globalAlpha = 1.0;
    }

    drawHillsTexture(pos: { x: number; y: number }) {
        const seed = pos.x * 13 + pos.y * 7;
        this.ctx.globalAlpha = 0.2;
        this.ctx.fillStyle = '#78350f';
        for (let i = 0; i < 4; i++) {
            const offsetX = (((seed + i * 19) % 60) - 30) * 0.6;
            const offsetY = (((seed + i * 11) % 40) - 20) * 0.5;
            this.ctx.beginPath();
            this.ctx.arc(pos.x + offsetX, pos.y + offsetY, 6 + (i % 3), 0, Math.PI, true);
            this.ctx.fill();
        }
        this.ctx.globalAlpha = 1.0;
    }

    drawWastelandTexture(pos: { x: number; y: number }) {
        const seed = pos.x * 9 + pos.y * 14;
        this.ctx.globalAlpha = 0.15;
        this.ctx.strokeStyle = '#4b5563';
        if (typeof this.ctx.setLineDash === 'function') {
            this.ctx.setLineDash([2, 2]);
        }
        for (let i = 0; i < 6; i++) {
            const x1 = pos.x + (((seed + i * 23) % 80) - 40) * 0.5;
            const y1 = pos.y + (((seed + i * 17) % 80) - 40) * 0.5;
            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x1 + 10, y1 + 10);
            this.ctx.stroke();
        }
        if (typeof this.ctx.setLineDash === 'function') {
            this.ctx.setLineDash([]);
        }
        this.ctx.globalAlpha = 1.0;
    }

    // ========== Color Helpers ==========

    getTerrainColor(terrain?: string) {
        if (!terrain) return '#1a1a2e';
        return TERRAIN_VISUALS[terrain as keyof typeof TERRAIN_VISUALS]?.color || '#1a1a2e';
    }

    getTerrainIcon(terrain?: string) {
        if (!terrain) return '';
        return TERRAIN_VISUALS[terrain as keyof typeof TERRAIN_VISUALS]?.icon || '';
    }

    applyLighting(color: string, lightLevel: number) {
        const num = parseInt(color.replace('#', ''), 16);
        const R = Math.floor(((num >> 16) & 0xFF) * lightLevel);
        const G = Math.floor(((num >> 8) & 0xFF) * lightLevel);
        const B = Math.floor((num & 0xFF) * lightLevel);
        return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
    }

    lightenColor(color: string, percent: number) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.min(255, (num >> 16) + amt);
        const G = Math.min(255, (num >> 8 & 0x00FF) + amt);
        const B = Math.min(255, (num & 0x0000FF) + amt);
        return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
    }

    darkenColor(color: string, percent: number) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max(0, (num >> 16) - amt);
        const G = Math.max(0, (num >> 8 & 0x00FF) - amt);
        const B = Math.max(0, (num & 0x0000FF) - amt);
        return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
    }
}
