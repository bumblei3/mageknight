// Mana system for Mage Knight

export const MANA_COLORS = {
    RED: 'red',
    BLUE: 'blue',
    WHITE: 'white',
    GREEN: 'green',
    GOLD: 'gold',
    BLACK: 'black'
} as const;

export type ManaColor = typeof MANA_COLORS[keyof typeof MANA_COLORS];

export interface DieState {
    index: number;
    color: string;
    available: boolean;
}

export class ManaSource {
    private playerCount: number;
    private dice: string[] = [];
    private usedDice: Set<number> = new Set();
    /** Scripted dice (the tutorial): shown now and after every recharge. */
    private fixedDice: string[] | null = null;

    constructor(playerCount: number = 1) {
        this.playerCount = playerCount;
        this.initialize();
    }

    // Initialize mana source with dice
    public initialize(): void {
        const diceCount = this.playerCount + 2; // Player count + 2
        this.dice = [];
        this.usedDice.clear();

        // Roll all dice
        for (let i = 0; i < diceCount; i++) {
            this.dice.push(this.rollDie());
        }

        // Ensure at least half are basic colors (not gold/black)
        this.ensureBasicColors();
    }

    // Roll a single die
    public rollDie(): string {
        const colors = [
            MANA_COLORS.RED,
            MANA_COLORS.BLUE,
            MANA_COLORS.WHITE,
            MANA_COLORS.GREEN,
            MANA_COLORS.GOLD,
            MANA_COLORS.BLACK
        ];

        return colors[Math.floor(Math.random() * colors.length)];
    }

    // Ensure at least half of dice show basic colors
    private ensureBasicColors(): void {
        const basicColors = [MANA_COLORS.RED, MANA_COLORS.BLUE, MANA_COLORS.WHITE, MANA_COLORS.GREEN];
        const basicIndices: number[] = [];
        const nonBasicIndices: number[] = [];

        this.dice.forEach((color, idx) => {
            if (basicColors.includes(color as any)) {
                basicIndices.push(idx);
            } else {
                nonBasicIndices.push(idx);
            }
        });

        const requiredBasic = Math.ceil(this.dice.length / 2);
        let currentBasicCount = basicIndices.length;

        if (currentBasicCount < requiredBasic) {
            // Shuffle non-basic indices to pick randomly
            for (let i = nonBasicIndices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [nonBasicIndices[i], nonBasicIndices[j]] = [nonBasicIndices[j], nonBasicIndices[i]];
            }

            // Replace only as many as needed
            while (currentBasicCount < requiredBasic && nonBasicIndices.length > 0) {
                const idx = nonBasicIndices.pop()!;
                this.dice[idx] = basicColors[Math.floor(Math.random() * basicColors.length)];
                currentBasicCount++;
            }
        }
    }

    // Take a die from the source
    public takeDie(index: number): string | null {
        if (this.isDieAvailable(index)) {
            this.usedDice.add(index);
            return this.dice[index];
        }
        return null;
    }

    // Check if a die is available
    public isDieAvailable(index: number): boolean {
        if (index < 0 || index >= this.dice.length || this.usedDice.has(index)) {
            return false;
        }

        const color = this.dice[index];
        // Black mana cannot be used by day (and it is always day).
        if (color === MANA_COLORS.BLACK) return false;

        return true;
    }

    /**
     * The tutorial fixes the dice so a step can name the die to take; null
     * goes back to rolling (from the next recharge on).
     */
    public fixDice(colors: string[] | null): void {
        this.fixedDice = colors ? [...colors] : null;
        if (this.fixedDice) {
            this.dice = [...this.fixedDice];
            this.usedDice.clear();
        }
    }

    /** Whether a die was taken since the last recharge (this turn). */
    public anyTaken(): boolean {
        return this.usedDice.size > 0;
    }

    // Return dice to source and re-roll
    public returnDice(): void {
        if (this.fixedDice) {
            this.dice = [...this.fixedDice];
            this.usedDice.clear();
            return;
        }
        // Re-roll all used dice
        this.usedDice.forEach(index => {
            this.dice[index] = this.rollDie();
        });

        this.usedDice.clear();
        this.ensureBasicColors();
    }

    public recharge(): void {
        this.returnDice();
    }

    // Get available dice
    public getAvailableDice(): DieState[] {
        return this.dice.map((color, index) => ({
            index,
            color,
            available: this.isDieAvailable(index)
        }));
    }

    // Get dice by color
    public getDiceByColor(color: string): { color: string, index: number }[] {
        return this.dice
            .map((c, index) => ({ color: c, index }))
            .filter(d => d.color === color && !this.usedDice.has(d.index));
    }

    // Check if color is available
    public hasColor(color: string): boolean {
        return this.getDiceByColor(color).length > 0;
    }

    // Get full state for persistence
    public getState(): any {
        return {
            dice: [...this.dice],
            usedDice: Array.from(this.usedDice)
        };
    }

    // Load state from object
    public loadState(state: any): void {
        if (!state) return;
        this.dice = [...(state.dice || [])];
        this.usedDice = new Set(state.usedDice || []);
    }

    /**
     * Count how many hand cards are playable with current mana
     */
    public getPlayableCardsCount(hand: any[]): { playable: number; total: number } {
        if (!hand || hand.length === 0) return { playable: 0, total: 0 };

        const available: Record<string, number> = {};
        let goldCount = 0;
        for (let i = 0; i < this.dice.length; i++) {
            if (this.usedDice.has(i)) continue;
            const color = this.dice[i];
            if (color === 'gold') {
                goldCount++;
            } else {
                available[color] = (available[color] || 0) + 1;
            }
        }
        const totalAvailable = goldCount + Object.values(available).reduce((a, b) => a + b, 0);

        let playable = 0;
        for (const card of hand) {
            if (card.isWound && card.isWound()) continue;
            const cost = card.manaCost || 0;
            if (cost === 0) { playable++; continue; }
            const color = card.color;
            if (color && available[color] && available[color] > 0) {
                playable++;
            } else if (cost <= totalAvailable) {
                playable++;
            }
        }
        return { playable, total: hand.length };
    }
}

// Crystal storage for players
export class CrystalStorage {
    private crystals: Record<string, number>;
    private maxPerColor: number = 3;

    constructor() {
        this.crystals = {
            [MANA_COLORS.RED]: 0,
            [MANA_COLORS.BLUE]: 0,
            [MANA_COLORS.WHITE]: 0,
            [MANA_COLORS.GREEN]: 0
        };
    }

    // Add a crystal
    public addCrystal(color: string): boolean {
        if (this.crystals[color] !== undefined && this.crystals[color] < this.maxPerColor) {
            this.crystals[color]++;
            return true;
        }
        return false;
    }

    // Use a crystal (convert to mana)
    public useCrystal(color: string): boolean {
        if (this.crystals[color] > 0) {
            this.crystals[color]--;
            return true;
        }
        return false;
    }

    // Get crystal count
    public getCount(color: string): number {
        return this.crystals[color] || 0;
    }

    // Check if color is available
    public hasColor(color: string): boolean {
        return this.getCount(color) > 0;
    }

    // Get all crystals
    public getAll(): Record<string, number> {
        return { ...this.crystals };
    }
}
