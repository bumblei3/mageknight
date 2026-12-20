import { HexGridLogic } from './hexgrid/HexGridLogic';
import { MapHex, TUTORIAL_MAP, TUTORIAL_UNKNOWN } from './scenarios/Tutorial';

/**
 * Lays the map: the game has one, the tutorial's fixed hexes (revealed)
 * and the unknown tile to explore (hidden).
 */
export class MapManager {
    private hexGrid: HexGridLogic;

    constructor(game: any) {
        this.hexGrid = game.hexGrid;
    }

    createStartingMap(hexes: MapHex[] = TUTORIAL_MAP, unknown: MapHex[] = TUTORIAL_UNKNOWN): void {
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
