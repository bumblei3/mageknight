/**
 * The help window's tabs as fixed HTML, one text per tab and language.
 * UI.renderHelp() puts them into [data-help="<tab>"].
 */
export type HelpTab = 'basics' | 'cards' | 'movement' | 'combat' | 'terrain';

const item = (icon: string, name: string, text: string): string =>
    `<div class="terrain-item"><span class="terrain-icon">${icon}</span><div><strong>${name}</strong><p>${text}</p></div></div>`;
const card = (color: string, icon: string, name: string, text: string): string =>
    `<div class="help-card-type"><span class="help-icon" style="color: ${color}">${icon}</span><strong>${name}</strong><p>${text}</p></div>`;
const phase = (title: string, lines: string[]): string =>
    `<div class="combat-phase"><strong>${title}</strong><ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul></div>`;

export const HELP: Record<'de' | 'en', Record<HelpTab, string>> = {
    de: {
        basics: `
            <h3>Spielziel</h3>
            <p>Besiege den Ork. Das Tutorial führt dich durch Karten spielen, Bewegen und Kämpfen. Danach kannst du auf der Karte frei weiterspielen oder mit <kbd>T</kbd> von vorn beginnen.</p>
            <h3>Spielablauf</h3>
            <ol>
                <li><strong>Karten spielen</strong> - Klicke auf Karten in deiner Hand</li>
                <li><strong>Bewegen</strong> - Klicke auf ein leuchtendes Feld</li>
                <li><strong>Kämpfen</strong> - Betritt das Feld eines Feindes</li>
                <li><strong>Zug beenden</strong> - Du ziehst neue Karten</li>
            </ol>
            <h3>Maus und Tastatur</h3>
            <ul>
                <li><strong>Klick auf Karte</strong> - Spielt die Basis-Wirkung</li>
                <li><strong>Shift+Klick auf Karte</strong> - Spielt sie stark (braucht Mana)</li>
                <li><strong>Rechtsklick auf Karte</strong> - Öffnet das Kartenfenster, auch zum seitlich Spielen (+1). Auf dem Handy: lange drücken</li>
                <li><strong>1–5</strong> - Karte an dieser Position spielen</li>
                <li><strong>Leertaste</strong> - Kampfphase abschließen oder Zug beenden</li>
                <li><strong>Enter / Esc</strong> - Bewegung bestätigen / abbrechen</li>
                <li><strong>Strg+Z / Strg+Y</strong> - Rückgängig / Wiederholen</li>
                <li><strong>M / H / T / ?</strong> - Mana-Quelle / Hilfe / Tutorial neu starten / Tastenkürzel</li>
            </ul>
            <h3>Werte des Helden</h3>
            <ul>
                <li><strong>🛡️ Rüstung</strong> - Teilt den Schaden: je höher, desto weniger Wunden</li>
                <li><strong>🎴 Handlimit</strong> - So viele Karten hast du nach dem Ziehen auf der Hand</li>
                <li><strong>💔 Wunden</strong> - Nutzlose Karten, die Platz in der Hand wegnehmen</li>
                <li><strong>⭐ Ruhm</strong> - Punkte für besiegte Feinde</li>
            </ul>`,
        cards: `
            <h3>Kartenfarben</h3>
            <div class="help-card-types">
                ${card('#10b981', '🌿', 'Grün', 'Bewegung (Marsch, Ausdauer) und Heilung (Ruhe)')}
                ${card('#ef4444', '⚔️', 'Rot', 'Angriff (Wut)')}
                ${card('#3b82f6', '🛡️', 'Blau', 'Block (Entschlossenheit)')}
                ${card('#f3f4f6', '💬', 'Weiß', 'Bewegung (Schnelligkeit) und Einfluss (Versprechen)')}
            </div>
            <h3>Eine Karte, drei Möglichkeiten</h3>
            <ul>
                <li><strong>Basis</strong> - Die normale Wirkung, kostet nichts</li>
                <li><strong>Stark</strong> - Die bessere Wirkung für 1 Mana in der Kartenfarbe: Klicke erst einen Würfel in der Mana-Quelle (einer pro Zug)</li>
                <li><strong>Seitlich</strong> - Jede Karte außer Wunden gibt +1 Bewegung, Angriff oder Block</li>
            </ul>
            <h3>Am Ende deines Zugs</h3>
            <ul>
                <li>Gespielte Karten kommen auf die Ablage</li>
                <li>Du ziehst bis zum Handlimit nach</li>
                <li>Ist der Stapel leer, wird die Ablage gemischt</li>
            </ul>`,
        movement: `
            <h3>So bewegst du dich</h3>
            <ol>
                <li>Spiele Karten mit Bewegung, oder andere seitlich für +1</li>
                <li>Die Felder, die du erreichst, leuchten. Die Zahl zeigt die Kosten</li>
                <li>Klicke auf ein leuchtendes Feld</li>
            </ol>
            <h3>Kosten</h3>
            <ul>
                <li>🌾 <strong>Ebene</strong> - 2 Bewegung</li>
                <li>🌲 <strong>Wald</strong> - 3 Bewegung</li>
                <li>⛰️ <strong>Hügel</strong> - 3 Bewegung</li>
                <li>❔ <strong>Unbekanntes Land</strong> - Erkunden kostet 2, nur vom Nachbarfeld aus</li>
            </ul>`,
        combat: `
            <h3>Kampf starten</h3>
            <p>Der Kampf beginnt, wenn du das Feld eines Feindes betrittst.</p>
            <h3>Kampfphasen</h3>
            <div class="combat-phases">
                ${phase('1️⃣ Blocken', ['Spiele Karten mit Block', 'Block mindestens so hoch wie der Angriff: kein Schaden', 'Weniger Block hilft gar nicht', 'Weiter mit „Block beenden“'])}
                ${phase('2️⃣ Schaden', ['Nur wenn du nicht geblockt hast', 'Wunden = Angriff geteilt durch deine Rüstung, aufgerundet', 'Die Wunden kommen auf deine Hand', 'Weiter mit „Schaden nehmen“'])}
                ${phase('3️⃣ Angreifen', ['Spiele Karten mit Angriff', 'Angriff mindestens so hoch wie die Rüstung: Feind besiegt', 'Abschließen mit „Angreifen“'])}
            </div>
            <h3>Wunden heilen</h3>
            <p>Spiele nach dem Kampf eine Karte mit Heilung (Ruhe) und klicke auf „Heilen“. Jeder Punkt entfernt eine Wunde.</p>`,
        terrain: `
            <h3>Gelände</h3>
            <div class="terrain-list">
                ${item('🌾', 'Ebene', 'Kosten: 2')}
                ${item('🌲', 'Wald', 'Kosten: 3')}
                ${item('⛰️', 'Hügel', 'Kosten: 3')}
            </div>
            <p>Ein längerer Weg über Ebenen kann billiger sein als der direkte.</p>`
    },
    en: {
        basics: `
            <h3>Goal</h3>
            <p>Defeat the orc. The tutorial takes you through playing cards, moving and fighting. After that you can keep playing on the map or start over with <kbd>T</kbd>.</p>
            <h3>How a turn goes</h3>
            <ol>
                <li><strong>Play cards</strong> - Click cards in your hand</li>
                <li><strong>Move</strong> - Click a glowing hex</li>
                <li><strong>Fight</strong> - Enter an enemy's hex</li>
                <li><strong>End turn</strong> - You draw new cards</li>
            </ol>
            <h3>Mouse and keyboard</h3>
            <ul>
                <li><strong>Click a card</strong> - Plays its basic effect</li>
                <li><strong>Shift+click a card</strong> - Plays it strong (needs mana)</li>
                <li><strong>Right-click a card</strong> - Opens the card window, also to play it sideways (+1). On a phone: long press</li>
                <li><strong>1–5</strong> - Play the card at that position</li>
                <li><strong>Space</strong> - Finish the combat phase or end the turn</li>
                <li><strong>Enter / Esc</strong> - Confirm / cancel movement</li>
                <li><strong>Ctrl+Z / Ctrl+Y</strong> - Undo / redo</li>
                <li><strong>M / H / T / ?</strong> - Mana source / help / restart the tutorial / shortcuts</li>
            </ul>
            <h3>Your hero's values</h3>
            <ul>
                <li><strong>🛡️ Armor</strong> - Divides damage: the higher, the fewer wounds</li>
                <li><strong>🎴 Hand limit</strong> - How many cards you hold after drawing</li>
                <li><strong>💔 Wounds</strong> - Useless cards that take up room in your hand</li>
                <li><strong>⭐ Fame</strong> - Points for defeated enemies</li>
            </ul>`,
        cards: `
            <h3>Card colors</h3>
            <div class="help-card-types">
                ${card('#10b981', '🌿', 'Green', 'Movement (March, Stamina) and healing (Tranquility)')}
                ${card('#ef4444', '⚔️', 'Red', 'Attack (Rage)')}
                ${card('#3b82f6', '🛡️', 'Blue', 'Block (Determination)')}
                ${card('#f3f4f6', '💬', 'White', 'Movement (Swiftness) and influence (Promise)')}
            </div>
            <h3>One card, three ways to play it</h3>
            <ul>
                <li><strong>Basic</strong> - The normal effect, free</li>
                <li><strong>Strong</strong> - The better effect for 1 mana of the card's color: first click a die in the mana source (one per turn)</li>
                <li><strong>Sideways</strong> - Any card except wounds gives +1 movement, attack or block</li>
            </ul>
            <h3>At the end of your turn</h3>
            <ul>
                <li>Played cards go to the discard pile</li>
                <li>You draw up to your hand limit</li>
                <li>When the deck is empty, the discard pile is shuffled</li>
            </ul>`,
        movement: `
            <h3>How to move</h3>
            <ol>
                <li>Play cards with movement, or others sideways for +1</li>
                <li>The hexes you can reach glow. The number shows the cost</li>
                <li>Click a glowing hex</li>
            </ol>
            <h3>Costs</h3>
            <ul>
                <li>🌾 <strong>Plains</strong> - 2 movement</li>
                <li>🌲 <strong>Forest</strong> - 3 movement</li>
                <li>⛰️ <strong>Hills</strong> - 3 movement</li>
                <li>❔ <strong>Unknown land</strong> - Exploring costs 2, only from the hex next to it</li>
            </ul>`,
        combat: `
            <h3>Starting a fight</h3>
            <p>A fight begins when you enter an enemy's hex.</p>
            <h3>Combat phases</h3>
            <div class="combat-phases">
                ${phase('1️⃣ Block', ['Play cards with block', 'Block at least as high as the attack: no damage', 'Less block does nothing at all', 'Go on with "End Block"'])}
                ${phase('2️⃣ Damage', ['Only if you did not block', 'Wounds = attack divided by your armor, rounded up', 'The wounds go to your hand', 'Go on with "Take damage"'])}
                ${phase('3️⃣ Attack', ['Play cards with attack', 'Attack at least as high as the armor: enemy defeated', 'Finish with "Attack"'])}
            </div>
            <h3>Healing wounds</h3>
            <p>After the fight, play a card with healing (Tranquility) and click "Heal". Each point removes one wound.</p>`,
        terrain: `
            <h3>Terrain</h3>
            <div class="terrain-list">
                ${item('🌾', 'Plains', 'Cost: 2')}
                ${item('🌲', 'Forest', 'Cost: 3')}
                ${item('⛰️', 'Hills', 'Cost: 3')}
            </div>
            <p>A longer way over plains can be cheaper than the direct one.</p>`
    }
};
