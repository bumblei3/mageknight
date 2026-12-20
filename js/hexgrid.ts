import { HexGridLogic, HexData } from './hexgrid/HexGridLogic';
import { HexGridRenderer } from './hexgrid/HexGridRenderer';
import { Terrain } from './terrain';
import * as HexUtils from './utils/hexUtils';

/**
 * Facade for HexGrid system, combining Logic and Renderer.
 */
export class HexGrid {
    public logic: HexGridLogic;
    public renderer: HexGridRenderer | null = null;
    public canvas: HTMLCanvasElement;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        this.logic = new HexGridLogic(40); // Default hex size
        if (canvas) {
            this.renderer = new HexGridRenderer(canvas, this.logic);
        }
    }

    setTerrainSystem(terrainSystem: Terrain) {
        this.logic.setTerrainSystem(terrainSystem);
    }

    get hexSize() { return this.logic.hexSize; }

    /** Sets the hex size for logic and renderer alike (both map pixels). */
    setHexSize(size: number): void {
        this.logic.hexSize = size;
        if (this.renderer) this.renderer.hexSize = size;
    }

    /**
     * Picks the hex size so the map fills the free area (canvas minus what
     * the HUD covers on each side, in canvas pixels) and moves the map so its
     * own middle sits in the middle of that area. Size clamped to [min, max].
     */
    fitToMap(reserve: { left: number; right: number; top: number; bottom: number }, min = 40, max = 90): number {
        const w = this.canvas?.width || 0;
        const h = this.canvas?.height || 0;
        const hexes = [...(this.logic.hexes?.keys?.() || [])].map((k) => k.split(',').map(Number));
        if (!w || !h || hexes.length === 0) return this.hexSize;
        // Map bounds at size 1 (corner radius 1, half height sqrt(3)/2).
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [q, r] of hexes) {
            const cx = 1.5 * q;
            const cy = (Math.sqrt(3) / 2) * q + Math.sqrt(3) * r;
            minX = Math.min(minX, cx - 1); maxX = Math.max(maxX, cx + 1);
            minY = Math.min(minY, cy - Math.sqrt(3) / 2); maxY = Math.max(maxY, cy + Math.sqrt(3) / 2);
        }
        const freeW = w - reserve.left - reserve.right;
        const freeH = h - reserve.top - reserve.bottom;
        const size = Math.floor(Math.min(freeW / (maxX - minX), freeH / (maxY - minY)));
        const fitted = Math.max(min, Math.min(max, Number.isFinite(size) ? size : min));
        this.setHexSize(fitted);
        if (this.renderer) {
            const freeCx = reserve.left + freeW / 2;
            const freeCy = reserve.top + freeH / 2;
            this.renderer.offsetX = Math.round(freeCx - (w / 2 + ((minX + maxX) / 2) * fitted));
            this.renderer.offsetY = Math.round(freeCy - (h / 2 + ((minY + maxY) / 2) * fitted));
        }
        return fitted;
    }

    // Proxy methods to Logic
    axialToPixelOffset(q: number, r: number) { return this.logic.axialToPixelOffset(q, r); }
    pixelOffsetToAxial(x: number, y: number) { return this.logic.pixelOffsetToAxial(x, y); }

    // pixelToAxial uses renderer if available (center-relative), otherwise fallback
    pixelToAxial(x: number, y: number) {
        if (this.renderer) {
            return this.renderer.pixelToAxial(x, y);
        }
        // Fallback: assume canvas center is hex (0,0)
        const centerX = this.canvas?.width ? this.canvas.width / 2 : 400;
        const centerY = this.canvas?.height ? this.canvas.height / 2 : 300;
        return this.logic.pixelOffsetToAxial(x - centerX, y - centerY);
    }

    roundAxial(q: number, r: number) { return this.logic.roundAxial(q, r); }

    // Note: Renderer uses center-relative pixel coords, logic uses offset.
    // We expose renderer's helper if available for world coords?
    axialToPixel(q: number, r: number) {
        return this.renderer ? this.renderer.axialToPixel(q, r) : this.logic.axialToPixelOffset(q, r); // Fallback to offset if no renderer?
    }

    getScreenPos(q: number, r: number) {
        return this.axialToPixel(q, r);
    }

    getHexKey(q: number, r: number) { return this.logic.getHexKey(q, r); }
    getNeighbors(q: number, r: number) { return this.logic.getNeighbors(q, r); }
    distance(q1: number, r1: number, q2: number, r2: number) { return this.logic.distance(q1, r1, q2, r2); }
    getHexesInRange(q: number, r: number, range: number) { return this.logic.getHexesInRange(q, r, range); }
    getRing(q: number, r: number, radius: number) { return this.logic.getRing(q, r, radius); } // Added method

    setHex(q: number, r: number, data: Partial<HexData>, site?: any) {
        this.logic.setHex(q, r, data, site);
    }


    getHex(q: number, r: number) { return this.logic.getHex(q, r); }
    hasHex(q: number, r: number) { return this.logic.hasHex(q, r); }

    get hexes() { return this.logic.hexes; }

    getMovementCost(q: number, r: number, isNight: boolean, hasFlight: boolean) {
        return this.logic.getMovementCost(q, r, isNight, hasFlight);
    }

    getReachableHexes(startPos: HexUtils.HexCoord, movementPoints: number, isDay: boolean, hasFlight: boolean) {
        return this.logic.getReachableHexes(startPos, movementPoints, isDay, hasFlight);
    }

    getPathWithinMovement(
        startPos: HexUtils.HexCoord,
        endPos: HexUtils.HexCoord,
        movementPoints: number,
        isDay: boolean,
        hasFlight: boolean = false
    ) {
        return this.logic.getPathWithinMovement(startPos, endPos, movementPoints, isDay, hasFlight);
    }

    findPath(start: HexUtils.HexCoord, end: HexUtils.HexCoord, isFlight: boolean = false) {
        return this.logic.findPath(start, end, isFlight);
    }

    setPathPreview(path: Array<{ q: number; r: number }>, totalCost?: number) {
        if (this.renderer) this.renderer.setPathPreview(path, totalCost);
    }

    clearPathPreview() {
        if (this.renderer) this.renderer.clearPathPreview();
    }

    getState() { return this.logic.getState(); }
    loadState(state: any) { this.logic.loadState(state); }

    exploreAdjacent(pos: HexUtils.HexCoord) {
        return this.logic.exploreAdjacent(pos);
    }

    selectHex(q: number, r: number) {
        if (this.renderer) this.renderer.selectHex(q, r);
    }

    setTimeOfDay(isNight: boolean) {
        if (this.renderer) this.renderer.setTimeOfDay(isNight);
    }

    clearSelection() {
        if (this.renderer) this.renderer.clearSelection();
    }

    // Proxy methods to Renderer
    render(hero: any, enemies: any[]) {
        if (this.renderer) this.renderer.render(hero, enemies);
    }

    highlightHexes(hexes: Array<{ q: number; r: number; cost?: number; danger?: boolean }>) {
        if (this.renderer) this.renderer.highlightHexes(hexes);
    }

    clearHighlights() {
        if (this.renderer) this.renderer.clearHighlights();
    }

    setTutorialHexes(hexes: Array<{ q: number; r: number }>) {
        if (this.renderer) this.renderer.setTutorialHexes(hexes);
    }

    clearTutorialHexes() {
        if (this.renderer) this.renderer.clearTutorialHexes();
    }

    /** Debug coordinate overlay flag — delegates to the renderer (a plain
     *  property here would be written-but-never-read). */
    set debugMode(value: boolean) {
        if (this.renderer) this.renderer.debugMode = value;
    }

    get debugMode(): boolean {
        return this.renderer?.debugMode ?? false;
    }
}
