/**
 * effectMeta — single source of truth for what a declared card effect means.
 *
 * Card data (`js/card/CardDefinitions.ts`) declares effects as
 * `{ type: 'move', value: 2 }` (plus `condition: 'reputation_loss'` on
 * Threaten). Everything that *consumes* an effect (Hero.playCard, card
 * tooltips, the hand log, the play preview) works on direct properties:
 * `movement`, `attack`, `block`, `influence`, `healing`, `mana`, `crystal`,
 * `enhanceNext`.
 *
 * `Card.normalizeEffect()` lifts the declared type onto those properties
 * using the map below, so a value declared in the data is always applied.
 */

export interface EffectField {
    /** Direct property on the normalized effect object. */
    key: string;
    icon: string;
    /** German UI label. */
    label: string;
}

/** `effect.type` → direct property carrying `effect.value`. */
export const EFFECT_TYPE_TO_KEY: Record<string, string> = {
    move: 'movement',
    movement: 'movement',
    attack: 'attack',
    block: 'block',
    influence: 'influence',
    heal: 'healing',
    healing: 'healing',
    mana_token: 'mana',
    crystal: 'crystal',
    enhance_next: 'enhanceNext'
};

/** Numeric fields that are applied by Hero/UI — in display order. */
export const EFFECT_FIELDS: EffectField[] = [
    { key: 'movement', icon: '👣', label: 'Bewegung' },
    { key: 'attack', icon: '⚔️', label: 'Angriff' },
    { key: 'block', icon: '🛡️', label: 'Block' },
    { key: 'influence', icon: '💬', label: 'Einfluss' },
    { key: 'healing', icon: '💚', label: 'Heilung' },
    { key: 'mana', icon: '💎', label: 'Mana-Token' },
    { key: 'crystal', icon: '💠', label: 'Manakristall' },
    { key: 'enhanceNext', icon: '🚀', label: 'Bonus auf nächste Karte' }
];

/**
 * Order in which a "boost the next card" effect (Concentrate) picks its target:
 * the first of these that the next card actually carries gets the bonus.
 */
export const PRIMARY_EFFECT_ORDER: string[] = EFFECT_FIELDS.map((field) => field.key);

/**
 * Every key the card data may declare on an effect. Anything else is either
 * a typo or a rule the engine silently ignores.
 */
export const KNOWN_EFFECT_KEYS: string[] = [
    ...Object.keys(EFFECT_TYPE_TO_KEY),
    // Bookkeeping: the declared effect type itself and the values that ride
    // along on it. `type` is what EFFECT_TYPE_TO_KEY maps, not a rule.
    'type',
    'value',
    'condition',
    'enhancedBy'
];

/**
 * Collect every key declared on any effect object across the card data.
 * Guard input for the test that no declared key is silently dropped.
 */
export function collectEffectKeys(...collections: unknown[][]): string[] {
    const keys = new Set<string>();

    const walk = (node: unknown) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
            node.forEach(walk);
            return;
        }

        for (const [key, value] of Object.entries(node)) {
            if (key === 'basicEffect' || key === 'strongEffect' || key === 'advancedEffect') {
                if (value && typeof value === 'object') {
                    Object.keys(value as Record<string, unknown>).forEach((effectKey) => keys.add(effectKey));
                }
            }
        }
    };

    collections.forEach((collection) => walk(collection));
    return [...keys].sort();
}

/**
 * `effect.condition === 'reputation_loss'` → reputation change on play.
 * Kept here so card data, engine, and UI agree on the value.
 */
export const CONDITION_REPUTATION_LOSS = 'reputation_loss';
export const REPUTATION_LOSS_PER_PLAY = -1;
