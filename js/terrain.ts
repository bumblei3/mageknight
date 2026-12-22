import { TERRAIN_COSTS } from './constants';

export type TerrainType = string;

export class Terrain {
    public getMovementCost(terrainType: string): number {
        return (TERRAIN_COSTS as any)[terrainType] ?? 2;
    }

}

export default Terrain;
