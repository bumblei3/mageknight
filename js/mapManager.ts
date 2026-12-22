import { HexGridLogic } from './hexgrid/HexGridLogic';
import { MapHex, TUTORIAL_MAP, TUTORIAL_UNKNOWN } from './scenarios/Tutorial';

/**
 * Lays a chapter's map: its fixed hexes (revealed) and the unknown tile to
 * explore (hidden). The previous chapter's hexes go.
 */
export class MapManager {
    private hexGrid: HexGridLogic;

    constructor(game: any) {
        this.hexGrid = game.hexGrid;
    }

    createStartingMap(hexes: MapHex[] = TUTORIAL_MAP, unknown: MapHex[] = TUTORIAL_UNKNOWN): void {
        this.hexGrid.hexes?.clear?.();
        for (const h of hexes) {
            this.hexGrid.setHex(h.q, h.r, { terrain: h.terrain });
            const hex = this.hexGrid.getHex(h.q, h.r);
            if (hex) hex.revealed = true;
        }
        for (const h of unknown) {
            this.hexGrid.setHex(h.q, h.r, { terrain: h.terrain });
            const hex = this.hexGrid.getHex(h.q, h.r);
            if (hex) hex.revealed = false;
        }
    }
}
