/**
 * A simple computer player for the free game, on the real rules (hero, dice,
 * fight). Each turn it looks for the best way to beat an orc with its hand,
 * otherwise it heals, walks closer and plays off what it cannot use.
 */
const alive = (game) => game.enemies;
const useful = (c) => !c.isWound();

/** Cheapest way from the hero to the orc without crossing another orc. */
function pathTo(game, target) {
    const blocked = (h) => alive(game).some((e) => e !== target && e.position.q === h.q && e.position.r === h.r);
    const grid = game.hexGrid;
    const start = { ...game.hero.position, cost: 0, path: [] };
    const best = new Map([[`${start.q},${start.r}`, 0]]);
    const queue = [start];
    let found = null;
    while (queue.length) {
        queue.sort((a, b) => a.cost - b.cost);
        const cur = queue.shift();
        if (cur.q === target.position.q && cur.r === target.position.r) { found = cur; break; }
        for (const n of grid.logic.getNeighbors(cur.q, cur.r)) {
            if (!grid.hasHex(n.q, n.r) || blocked(n)) continue;
            const cost = cur.cost + grid.getMovementCost(n.q, n.r);
            const key = `${n.q},${n.r}`;
            if (best.has(key) && best.get(key) <= cost) continue;
            best.set(key, cost);
            queue.push({ q: n.q, r: n.r, cost, path: [...cur.path, { q: n.q, r: n.r, cost }] });
        }
    }
    return found;
}

const ROLES = ['keep', 'move', 'ranged', 'block', 'attack'];
function value(card, role, strong) {
    const e = strong ? card.strongEffect : card.basicEffect;
    if (role === 'keep') return 0;
    if (role === 'move') return e.movement || (strong ? 0 : 1);
    if (role === 'ranged') return e.ranged || 0;
    if (role === 'block') return e.block || (strong ? 0 : 1);
    return e.attack || e.ranged || (strong ? 0 : 1);
}

function dieFor(game, card) {
    const dice = game.manaSource.getAvailableDice().filter((d) => d.available);
    return dice.find((d) => d.color === card.color) || dice.find((d) => d.color === 'gold') || null;
}

/** All ways to use the hand against one orc; the one with the fewest wounds, then the fewest cards. */
function planFight(game, target, maxWounds, canStrong) {
    const way = pathTo(game, target);
    if (!way) return null;
    const hand = game.hero.hand.filter(useful);
    let best = null;
    const strongs = [-1, ...(canStrong ? hand.map((c, i) => (dieFor(game, c) ? i : -1)).filter((i) => i >= 0) : [])];
    for (const strong of strongs) {
        for (let code = 0; code < ROLES.length ** hand.length; code++) {
            const sum = { keep: 0, move: 0, ranged: 0, block: 0, attack: 0 };
            const roles = [];
            let ok = true;
            for (let i = 0, rest = code; i < hand.length; i++, rest = Math.floor(rest / ROLES.length)) {
                const role = ROLES[rest % ROLES.length];
                const v = value(hand[i], role, i === strong);
                if ((role !== 'keep' && v === 0) || (role === 'keep' && i === strong)) { ok = false; break; }
                sum[role] += v;
                roles.push(role);
            }
            if (!ok || sum.move < way.cost) continue;
            const shot = sum.ranged >= target.armor;
            if (!shot && (sum.ranged > 0 || sum.attack < target.armor)) continue;
            const wounds = shot || sum.block >= target.attack ? 0 : Math.ceil(target.attack / game.hero.armor);
            if (wounds > maxWounds || game.hero.wounds.length + wounds >= game.hero.handLimit) continue;
            const cards = roles.filter((r) => r !== 'keep').length;
            if (!best || wounds < best.wounds || (wounds === best.wounds && cards < best.cards)) {
                best = { target, wounds, cards, strong, roles, hand, path: way.path };
            }
        }
    }
    return best;
}

function play(game, card, role, strong) {
    if (strong) game.actionManager.takeMana(dieFor(game, card).index);
    const index = game.hero.hand.indexOf(card);
    const e = strong ? card.strongEffect : card.basicEffect;
    const upright = role === 'move' ? e.movement : role === 'block' ? e.block : e.ranged || e.attack;
    if (game.combat) {
        if (upright) game.combatOrchestrator.playCardInCombat(index, card, strong);
        else game.combatOrchestrator.playCardSidewaysInCombat(index, role);
    } else if (upright) game.hero.playCard(index, strong);
    else game.hero.playCardSideways(index, 'movement');
}

function fight(game, plan) {
    const orch = game.combatOrchestrator;
    const use = (role) => plan.hand.forEach((c, i) => plan.roles[i] === role && play(game, c, role, i === plan.strong));
    use('move');
    const from = plan.path.length > 1 ? plan.path[plan.path.length - 2] : { ...game.hero.position };
    game.hero.movementPoints -= plan.path[plan.path.length - 1].cost;
    game.hero.position = { ...plan.target.position };
    orch.initiateCombat(plan.target, { q: from.q, r: from.r });
    if (game.combat?.phase === 'ranged') { use('ranged'); orch.executeAttackAction(); }
    if (game.combat?.phase === 'block') { use('block'); orch.executeAttackAction(); }
    if (game.combat?.phase === 'damage') orch.executeAttackAction();
    if (game.combat?.phase === 'attack') { use('attack'); orch.executeAttackAction(); }
}

function heal(game) {
    const { hero } = game;
    for (const card of hero.hand.filter((c) => c.id === 'tranquility')) {
        if (hero.wounds.length === 0) return;
        const strong = hero.wounds.length > 1 && !game.manaSource.anyTaken() && dieFor(game, card);
        if (strong) game.actionManager.takeMana(strong.index);
        hero.playCard(hero.hand.indexOf(card), !!strong);
        while (hero.healingPoints > 0 && hero.wounds.length > 0) game.applyHealing();
    }
}

/** Walk towards the nearest orc, stopping before its hex; play off the rest that is no use. */
function approach(game) {
    const { hero } = game;
    const ways = alive(game).map((e) => pathTo(game, e)).filter(Boolean).sort((a, b) => a.cost - b.cost);
    const steps = ways[0]?.path.slice(0, -1) || [];
    const need = steps.length ? steps[steps.length - 1].cost : 0;
    let played = 0;
    for (const card of hero.hand.filter(useful)) {
        if (hero.movementPoints >= need) break;
        if (card.basicEffect.movement) { hero.playCard(hero.hand.indexOf(card), false); played++; }
    }
    const reached = steps.filter((s) => s.cost <= hero.movementPoints).pop();
    if (reached) hero.position = { q: reached.q, r: reached.r };
    for (const card of hero.hand.filter((c) => c.id === 'promise')) { hero.playCardSideways(hero.hand.indexOf(card), 'movement'); played++; }
    if (!played) {
        const spare = hero.hand.find((c) => c.id === 'tranquility') || hero.hand.find((c) => c.basicEffect.movement) || hero.hand.find(useful);
        if (spare) hero.playCardSideways(hero.hand.indexOf(spare), 'movement');
    }
}

/** Plays until the end; maxWounds = wounds it accepts in one fight. */
export function playFreeGame(game, { maxWounds = 1, maxTurns = 60 } = {}) {
    const { hero } = game;
    let taken = 0;
    const over = () => alive(game).length === 0 || hero.wounds.length >= hero.handLimit;
    while (!over() && game.turnNumber < maxTurns) {
        heal(game);
        let fought = false;
        for (;;) {
            const plans = alive(game).map((e) => planFight(game, e, maxWounds, !game.manaSource.anyTaken())).filter(Boolean);
            plans.sort((a, b) => a.wounds - b.wounds || a.cards - b.cards);
            if (!plans[0]) break;
            taken += plans[0].wounds;
            const before = alive(game).length;
            fight(game, plans[0]);
            fought = true;
            if (alive(game).length === before) throw new Error(`plan failed: ${JSON.stringify(plans[0].roles)}`);
            if (over()) break;
        }
        if (over()) break;
        if (!fought) approach(game);
        game.turnManager.endTurn();
    }
    return { won: alive(game).length === 0, turns: game.turnNumber + 1, wounds: taken };
}
