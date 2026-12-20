/**
 * Whether a played effect only makes sense in a fight: it gives attack or
 * block (ranged, siege, elemental variants) and nothing else. In Mage
 * Knight such points are lost outside combat, so the game does not let the
 * player waste the card there (sideways stays possible).
 */
const COMBAT = /attack|block|ranged|siege/i;
const META = new Set(['type', 'value', 'type2', 'value2', 'element']);

export function isCombatOnlyEffect(effect: Record<string, unknown> | null | undefined): boolean {
    if (!effect) return false;
    let combat = false;
    for (const [key, val] of Object.entries(effect)) {
        if (!val || META.has(key)) continue;
        if (COMBAT.test(key)) combat = true;
        else return false;
    }
    return combat;
}
