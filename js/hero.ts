// Hero class for Mage Knight

import { createDeck, shuffleDeck, createWoundCard, GOLDYX_STARTER_DECK, Card, CardData } from './card';
import { CARD_DEFINITIONS, findCardDefinition } from './card/CardDefinitions';
import { MANA_COLORS, ManaColor } from './constants';
import { HeroInventory, Crystals } from './hero/HeroInventory';
import { CONDITION_REPUTATION_LOSS, REPUTATION_LOSS_PER_PLAY, PRIMARY_EFFECT_ORDER } from './card/effectMeta';
import { store, ACTIONS } from './store';

// Fame thresholds for levels
export interface LevelEntry {
    level: number;
    fame: number;
    reward?: string;
}

export const LEVEL_TABLE: LevelEntry[] = [
    { level: 1, fame: 0 },
    { level: 2, fame: 10, reward: 'skill_card' },
    { level: 3, fame: 30, reward: 'unit_skill' },
    { level: 4, fame: 60, reward: 'skill_card' },
    { level: 5, fame: 100, reward: 'unit_skill' }
];

export interface Position {
    q: number;
    r: number;
}

export interface HeroConfig {
    name: string;
    id: string;
    portrait?: string;
    stats?: {
        armor?: number;
        handLimit?: number;
    };
    starterDeck?: CardData[];
}

export interface CardEffect {
    movement?: number;
    attack?: number;
    block?: number;
    influence?: number;
    healing?: number;
    [key: string]: unknown;
}

export interface PlayResult {
    card: Card;
    effect: CardEffect;
    usedStrong?: boolean;
}

export interface LevelUpResult {
    leveledUp: boolean;
    newLevel?: number;
    reward?: string;
}

export interface HeroStats {
    name: string;
    level: number;
    armor: number;
    handLimit: number;
    fame: number;
    reputation: number;
    wounds: number;
    deckSize: number;
    handSize: number;
    discardSize: number;
}

export interface HeroState {
    name: string;
    level: number;
    fame: number;
    reputation: number;
    armor: number;
    movementPoints: number;
    attackPoints: number;
    blockPoints: number;
    influencePoints: number;
    healingPoints: number;
    handLimit: number;
    position: Position;
    deck: string[];
    hand: string[];
    discard: string[];
    wounds: string[];
    crystals: Record<string, number>;
    tempMana: ManaColor[];
}

export class Hero {
    name: string;
    id: string;
    config: HeroConfig;
    position: Position;
    displayPosition: Position;
    level: number;
    armor: number;
    handLimit: number;
    fame: number;
    reputation: number;

    private _inventory: HeroInventory;

    crystals: Record<string, number>;
    /** Armed by Concentrate; spent on the next card's primary effect this turn. */
    nextCardBonus: number;
    tempMana: ManaColor[];

    deck: Card[];
    hand: Card[];
    discard: Card[];
    wounds: Card[];

    movementPoints: number;
    attackPoints: number;
    blockPoints: number;
    influencePoints: number;
    healingPoints: number;

    constructor(configOrName: HeroConfig | string, startingPosition: Position = { q: 0, r: 0 }) {
        if (typeof configOrName === 'string') {
            this.config = { name: configOrName, id: configOrName.toLowerCase(), stats: {} };
        } else {
            this.config = configOrName || { name: 'Hero', id: 'hero', stats: {} };
        }

        this.name = this.config.name;
        this.id = this.config.id;
        this.position = startingPosition;
        this.displayPosition = { ...startingPosition };

        this.level = 1;
        this.armor = this.config.stats?.armor || 2;
        this.handLimit = this.config.stats?.handLimit || 5;
        this.fame = 0;
        this.reputation = 0;

        this._inventory = new HeroInventory();

        this.crystals = this._inventory.crystals;
        this.tempMana = this._inventory.tempMana as ManaColor[];

        this.deck = [];
        this.hand = [];
        this.discard = [];
        this.wounds = [];

        this.movementPoints = 0;
        this.attackPoints = 0;
        this.blockPoints = 0;
        this.influencePoints = 0;
        this.healingPoints = 0;
        this.nextCardBonus = 0;

        this.initializeDeck();
        this.syncStore();
    }

    syncStore(): void {
        if (!store) return;

        store.dispatch(ACTIONS.SET_HERO_STATS, {
            name: this.name,
            portrait: this.config.portrait,
            level: this.level,
            fame: this.fame,
            reputation: this.reputation,
            armor: this.armor,
            handLimit: this.handLimit,
            wounds: this.wounds.length,
            deckSize: this.deck.length,
            handSize: this.hand.length,
            discardSize: this.discard.length,
            hand: [...this.hand]
        });

        store.dispatch(ACTIONS.SET_HERO_RESOURCES, {
            movementPoints: this.movementPoints,
            attackPoints: this.attackPoints,
            blockPoints: this.blockPoints,
            influencePoints: this.influencePoints,
            healingPoints: this.healingPoints,
            tempMana: [...this.tempMana]
        });

        store.dispatch(ACTIONS.SET_HERO_INVENTORY, {
            crystals: { ...this.crystals }
        });
    }

    initializeDeck(): void {
        const starterDeck = this.config?.starterDeck || GOLDYX_STARTER_DECK;
        this.deck = shuffleDeck(createDeck(starterDeck));
        this.hand = [];
        this.discard = [];
    }

    drawCards(count: number | null = null): Card[] {
        const cardsToDraw = count !== null ? count : (this.handLimit - this.hand.length);
        const drawnCards: Card[] = [];

        for (let i = 0; i < cardsToDraw; i++) {
            const card = this.drawCard();
            if (card) {
                drawnCards.push(card);
            }
        }

        this.syncStore();
        return drawnCards;
    }

    drawCard(): Card | null {
        // If deck is empty, shuffle discard pile back into deck
        if (this.deck.length === 0 && this.discard.length > 0) {
            this.deck = shuffleDeck([...this.discard]);
            this.discard = [];
        }

        if (this.deck.length > 0) {
            const card = this.deck.pop()!;
            this.hand.push(card);
            return card;
        }
        return null;
    }

    playCard(cardIndex: number, useStrong = false, isNight = false): PlayResult | null {
        if (cardIndex < 0 || cardIndex >= this.hand.length) {
            return null;
        }

        const card = this.hand[cardIndex];

        if (useStrong) {
            const success = this.spendMana(card.color as ManaColor, isNight);
            if (!success) {
                return null;
            }
        }

        this.hand.splice(cardIndex, 1);
        const declaredEffect = card.getEffect(useStrong);

        // "Boost the next card you play this turn" (Concentrate): arm the bonus
        // and do nothing else with this card.
        if (declaredEffect.enhanceNext) {
            this.nextCardBonus += Number(declaredEffect.enhanceNext) || 0;
            this.discard.push(card);
            this.syncStore();
            return { card, effect: declaredEffect, usedStrong: useStrong };
        }

        // Apply an armed bonus to this card's primary effect. Copy the effect
        // first: the Card instance is recycled from the discard pile and must
        // not stay boosted forever.
        let effect = declaredEffect;
        if (this.nextCardBonus > 0) {
            const target = PRIMARY_EFFECT_ORDER.find(
                (key) => typeof declaredEffect[key] === 'number' && (declaredEffect[key] as number) > 0
            );
            if (target) {
                effect = {
                    ...declaredEffect,
                    [target]: (declaredEffect[target] as number) + this.nextCardBonus,
                    enhancedBy: this.nextCardBonus
                };
                this.nextCardBonus = 0;
            }
        }

        if (effect.movement) this.movementPoints += effect.movement;
        if (effect.attack) this.attackPoints += effect.attack;
        if (effect.block) this.blockPoints += effect.block;
        if (effect.influence) this.influencePoints += effect.influence;
        if (effect.healing) this.healingPoints += effect.healing;

        // Mana Draw and Crystallize: lifted from the card data by
        // Card.normalizeEffect().
        if (effect.mana) this.gainManaTokens(card.color, effect.mana as number);
        if (effect.crystal) this.gainCrystals(card.color, effect.crystal as number);
        if (effect.condition === CONDITION_REPUTATION_LOSS) {
            this.changeReputation(REPUTATION_LOSS_PER_PLAY);
        }

        this.discard.push(card);
        this.syncStore();
        return { card, effect, usedStrong: useStrong };
    }

    /**
     * Grant mana tokens of the card's color (colorless cards grant gold).
     * Returns how many tokens were actually gained.
     */
    gainManaTokens(color: string | null, count: number): number {
        const manaColor = (
            Object.values(MANA_COLORS).includes(color as ManaColor) ? color : MANA_COLORS.GOLD
        ) as ManaColor;

        let granted = 0;
        for (let i = 0; i < count; i++) {
            if (this.addMana(manaColor)) granted++;
        }
        return granted;
    }

    /**
     * Drop a bonus armed by Concentrate (called when the turn ends).
     */
    clearTurnBonus(): void {
        this.nextCardBonus = 0;
    }

    /**
     * Grant mana crystals of the card's color (colorless cards grant gold).
     * The inventory caps each color at 3, so this returns what really landed.
     */
    gainCrystals(color: string | null, count: number): number {
        const crystalColor = (color || MANA_COLORS.GOLD) as unknown as keyof Crystals;

        let granted = 0;
        for (let i = 0; i < count; i++) {
            if (this._inventory.addCrystal(crystalColor)) granted++;
        }
        if (granted > 0) this.syncStore();
        return granted;
    }

    playCardSideways(cardIndex: number, effectType: string): PlayResult | null {
        if (cardIndex < 0 || cardIndex >= this.hand.length) {
            return null;
        }

        const card = this.hand[cardIndex];
        if (!card.canPlaySideways()) {
            return null;
        }

        this.hand.splice(cardIndex, 1);

        const effects: Record<string, () => void> = {
            movement: () => this.movementPoints += 1,
            attack: () => this.attackPoints += 1,
            block: () => this.blockPoints += 1,
            influence: () => this.influencePoints += 1
        };

        if (effects[effectType]) {
            effects[effectType]();
        }

        this.discard.push(card);
        this.syncStore();
        return { card, effect: { [effectType]: 1 } };
    }

    discardCard(cardIndex: number): Card | null {
        if (cardIndex >= 0 && cardIndex < this.hand.length) {
            const card = this.hand.splice(cardIndex, 1)[0];
            this.discard.push(card);
            return card;
        }
        return null;
    }

    discardNonWoundCards(count: number): number {
        let discardedCount = 0;
        for (let i = 0; i < count; i++) {
            const index = this.hand.findIndex(card => !card.isWound());
            if (index !== -1) {
                this.discardCard(index);
                discardedCount++;
            } else {
                break;
            }
        }
        return discardedCount;
    }

    endTurn(): void {
        this.discard.push(...this.hand);
        this.hand = [];

        this.movementPoints = 0;
        this.attackPoints = 0;
        this.blockPoints = 0;
        this.influencePoints = 0;
        this.healingPoints = 0;

        this.clearTempMana();
        this.drawCards();

        this.syncStore();
    }

    takeWound(): void {
        const wound = createWoundCard();
        this.hand.push(wound);
        this.wounds.push(wound);
        this.syncStore();
    }

    takeWoundToDiscard(): void {
        const wound = createWoundCard();
        this.discard.push(wound);
        this.wounds.push(wound);
        this.syncStore();
    }

    healWound(useHealingPoints = true): boolean {
        if (this.wounds.length === 0) {
            return false;
        }

        if (useHealingPoints && this.healingPoints <= 0) {
            return false;
        }

        // A wound in the hand is the one that blocks a card slot; a wound already
        // on the discard pile (poison) is healed the same way.
        const handIndex = this.hand.findIndex(card => card.isWound());
        if (handIndex !== -1) {
            this.hand.splice(handIndex, 1);
            this.wounds.pop();
            if (useHealingPoints) {
                this.healingPoints--;
            }
            this.syncStore();
            return true;
        }

        const discardIndex = this.discard.findIndex(card => card.isWound());
        if (discardIndex !== -1) {
            this.discard.splice(discardIndex, 1);
            this.wounds.pop();
            if (useHealingPoints) {
                this.healingPoints--;
            }
            this.syncStore();
            return true;
        }

        // The wound list is authoritative: a save or a test may carry wounds
        // whose card is not in hand. Drop the entry rather than refusing.
        this.wounds.pop();
        if (useHealingPoints) {
            this.healingPoints--;
        }
        this.syncStore();
        return true;
    }

    moveTo(q: number, r: number, cost = 0): boolean {
        if (this.movementPoints >= cost) {
            this.position = { q, r };
            this.movementPoints -= cost;
            this.syncStore();
            return true;
        }
        this.syncStore();
        return false;
    }

    gainFame(amount: number): LevelUpResult {
        this.fame += amount;
        const nextLevel = LEVEL_TABLE.find(l => l.level === this.level + 1);
        if (nextLevel && this.fame >= nextLevel.fame) {
            return { leveledUp: true, newLevel: nextLevel.level, reward: nextLevel.reward };
        }
        this.syncStore();
        return { leveledUp: false };
    }

    levelUp(): void {
        this.level++;
        if (this.level % 2 === 1) {
            this.armor++;
        } else {
            this.handLimit++;
        }
        this.syncStore();
    }

    changeReputation(amount: number): void {
        this.reputation += amount;
        this.reputation = Math.max(-7, Math.min(7, this.reputation));
        this.syncStore();
    }

    reset(): void {
        this.level = 1;
        this.fame = 0;
        this.reputation = 0;
        this.armor = 2;
        this.handLimit = 5;
        this.position = { q: 0, r: 0 };
        this.movementPoints = 0;
        this.attackPoints = 0;
        this.blockPoints = 0;
        this.influencePoints = 0;
        this.healingPoints = 0;
        this.wounds = [];
        this.crystals = {} as Record<string, number>;
        this.nextCardBonus = 0;

        this.initializeDeck();
        this.drawCards();
        this.syncStore();
    }

    getManaInventory(): (ManaColor | string)[] {
        const inventory: (ManaColor | string)[] = [...this.tempMana];
        for (const [color, count] of Object.entries(this.crystals)) {
            for (let i = 0; i < count; i++) {
                inventory.push(color);
            }
        }
        return inventory;
    }

    getState(): HeroState {
        return {
            name: this.name,
            level: this.level,
            fame: this.fame,
            reputation: this.reputation,
            armor: this.armor,
            movementPoints: this.movementPoints,
            attackPoints: this.attackPoints,
            blockPoints: this.blockPoints,
            influencePoints: this.influencePoints,
            healingPoints: this.healingPoints,
            handLimit: this.handLimit,
            position: { ...this.position },
            deck: this.deck.map(c => c.id),
            hand: this.hand.map(c => c.id),
            discard: this.discard.map(c => c.id),
            wounds: this.wounds.map(w => typeof w === 'string' ? w : w.id),
            crystals: { ...this.crystals },
            tempMana: [...this.tempMana]
        };
    }

    loadState(state: Partial<HeroState>): void {
        if (!state) return;
        if (state.name !== undefined) this.name = state.name;
        if (state.level !== undefined) this.level = state.level;
        if (state.fame !== undefined) this.fame = state.fame;
        if (state.reputation !== undefined) this.reputation = state.reputation;
        if (state.armor !== undefined) this.armor = state.armor;
        if (state.movementPoints !== undefined) this.movementPoints = state.movementPoints;
        if (state.attackPoints !== undefined) this.attackPoints = state.attackPoints;
        if (state.blockPoints !== undefined) this.blockPoints = state.blockPoints;
        if (state.influencePoints !== undefined) this.influencePoints = state.influencePoints;
        if (state.healingPoints !== undefined) this.healingPoints = state.healingPoints;
        if (state.handLimit !== undefined) this.handLimit = state.handLimit;
        if (state.position) this.position = { ...state.position };
        this.displayPosition = { ...this.position };
        // Convert string IDs back to Card objects
        const idsToCards = (ids: (string | Card)[]): Card[] => {
            if (!Array.isArray(ids)) return [];
            return ids
                .filter(Boolean) // Drop literal null/undefined (corrupt save data)
                .map(id => {
                    if (typeof id === 'string') {
                        const def = findCardDefinition(id);
                        if (def) return new Card(def);
                        console.warn(`Card definition not found for ID: ${id}`);
                        return new Card({ id, name: 'Unknown Card', color: null });
                    }
                    // Already a Card instance: keep as-is
                    if (id instanceof Card) return id;
                    // Foreign/non-Card object: drop it (corrupt save data)
                    console.warn('Skipping non-Card entry in saved card list');
                    return null;
                })
                .filter(Boolean) as Card[]; // Drop any nulls produced above
        };
        if (state.deck) this.deck = idsToCards(state.deck);
        if (state.hand) this.hand = idsToCards(state.hand);
        if (state.discard) this.discard = idsToCards(state.discard);
        if (state.wounds) this.wounds = idsToCards(state.wounds);
        if (state.crystals) this.crystals = { ...state.crystals };
        if (state.tempMana) this.tempMana = [...state.tempMana];
    }

    getStats(): HeroStats {
        return {
            name: this.name,
            level: this.level,
            armor: this.armor,
            handLimit: this.handLimit,
            fame: this.fame,
            reputation: this.reputation,
            wounds: this.wounds.length,
            deckSize: this.deck.length,
            handSize: this.hand.length,
            discardSize: this.discard.length
        };
    }

    addCrystal(color: ManaColor | string): boolean {
        if (this.crystals[color] !== undefined) {
            if (this.crystals[color] < 3) {
                this.crystals[color]++;
                return true;
            }
        }
        return false;
    }

    useCrystal(color: ManaColor | string): boolean {
        if (this.crystals[color] > 0) {
            this.crystals[color]--;
            return true;
        }
        return false;
    }

    takeManaFromSource(color: ManaColor): boolean {
        if (!Object.values(MANA_COLORS).includes(color)) {
            return false;
        }
        this.tempMana.push(color);
        this.syncStore();
        return true;
    }

    addMana(color: ManaColor): boolean {
        if (!Object.values(MANA_COLORS).includes(color)) {
            return false;
        }
        this.tempMana.push(color);
        this.syncStore();
        return true;
    }

    hasMana(requiredColor: ManaColor, isNight = false): boolean {
        if (!requiredColor) return false;
        return this.tempMana.some(m =>
            m === requiredColor || (!isNight && m === MANA_COLORS.GOLD)
        );
    }

    canAffordMana(card: Card, isNight = false): boolean {
        // If checking for Strong effect (implied 1 mana cost of card color)
        if (card.color && card.type === 'action') {
            return this.hasMana(card.color as ManaColor, isNight);
        }

        // Legacy/Generic check
        if (!card.manaCost || card.manaCost === 0) return true;
        return this.hasMana(card.color as ManaColor, isNight);
    }

    spendMana(requiredColor: ManaColor, isNight = false): boolean {
        if (!requiredColor) return false;

        let index = this.tempMana.indexOf(requiredColor);

        if (index === -1 && !isNight) {
            index = this.tempMana.indexOf(MANA_COLORS.GOLD as ManaColor);
        }

        if (index !== -1) {
            this.tempMana.splice(index, 1);
            this.syncStore();
            return true;
        }

        return false;
    }

    clearTempMana(): void {
        this.tempMana = [];
        this.syncStore();
    }

}

export default Hero;
