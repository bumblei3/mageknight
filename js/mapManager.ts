import { HexGridLogic } from './hexgrid/HexGridLogic';
import { MapHex, TUTORIAL_MAP } from './scenarios/Tutorial';

/**
 * Lays the map: the game has one, the tutorial's fixed hexes, all revealed.
 */
export class MapManager {
    private hexGrid: HexGridLogic;

    constructor(game: any) {
        this.hexGrid = game.hexGrid;
    }

    createStartingMap(hexes: MapHex[] = TUTORIAL_MAP): void {
        for (const h of hexes) {
            this.hexGrid.setHex(h.q, h.r, { terrain: h.terrain });
            const hex = this.hexGrid.getHex(h.q, h.r);
            if (hex) hex.revealed = true;
        }
    }
}
