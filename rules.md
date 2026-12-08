# Mage Knight - Rules & Implementation Status

This document serves as a reference for the official game rules (based on *Mage Knight Ultimate Edition*) and tracks their current implementation status in the codebase.

## 1. Enemy Abilities (Feindplättchen-Eigenschaften)

| Ability | German | Rule Summary | Current Implementation Status |
| :--- | :--- | :--- | :--- |
| **Fire Attack** | *Feuer-Angriff* | Only Ice/Cold Fire blocks are full; others halved. | ✅ Implemented `COMBAT.getResistanceMultiplier` |
| **Ice Attack** | *Eis-Angriff* | Only Fire/Cold Fire blocks are full; others halved. | ✅ Implemented |
| **Cold Fire Attack** | *Kaltes-Feuer-Angriff* | Only Cold Fire blocks are full; others halved. | ✅ Implemented |
| **Physical Resistance** | *Physischer Widerstand* | Physical attacks are halved. | ✅ Implemented |
| **Fire Resistance** | *Feuer-Widerstand* | Fire attacks are halved. | ✅ Implemented |
| **Ice Resistance** | *Eis-Widerstand* | Ice attacks are halved. | ✅ Implemented |
| **Summon** | *Herbeirufen* | Draws a brown enemy token to **replace** the summoner in Block/Damage phase. Discarded after. | ✅ **Implemented** (Replaces Summoner with random token) |
| **Swift** | *Flink* | Requires **2x Block** value. | ✅ Implemented `getBlockRequirement` |
| **Brutal** | *Brutal* | Deals **2x Damage** if unblocked. | ✅ Implemented `getEffectiveAttack` |
| **Poison** | *Giftig* | Wounded units/heroes take **2 Wounds** (one to hand, one to discard) or units destroyed. | ✅ **Implemented** (Held: pro Basiswunde 1× Hand + 1× Ablage, `wounds[]`-Gesamtzahl verdoppelt — zählt damit auch für den Heldentod; Einheit erhält eine zweite Wunde — `DamageSystem.calculateDamage` / `assignDamageToUnit`) |
| **Vampirism** | *Vampirismus* | Armor increases by +1 per wound dealt. | ✅ **Verified** (Correctly increases armor on wounds) |
| **Paralyze** | *Versteinern* | Destroy wounded unit instantly. Hero must discard non-wound cards for wounds taken. | ✅ **Implemented** (Auto-discard logic active) |
| **Cumbersome** | *Schwerfällig* | Can spend Movement Points to reduce attack value in Block phase. | ✅ **Implemented** (Smart Auto-Spend UI) |
| **Assassinate** | *Attentäter* | Damage **cannot** be assigned to Units. Must hit Hero. | ✅ **Implemented** (`DamageSystem.assignDamageToUnit` lehnt die Zuweisung ab, wenn der Gegner `assassin` ist) |
| **Elusive** | *Ausweichend* | Higher base armor. Armor drops only in Attack phase AND if fully blocked. | ✅ **Verified** (Correctly handles dynamic armor) |
| **Fortified** | *Befestigt* | Immune to Ranged (unless Siege) in Ranged Phase. **Ignored in Attack Phase.** | ✅ Implemented |

## 2. Combat Rules

### Block Phase
*   **Cold Fire Block**: Acts as ANY element (Fire, Ice, Physical) for blocking purposes.
*   **Efficiency**: Wrong element blocks are halved (rounded down).
*   **Unit Blocks**: Units contribute to block.
    *   *Implementation Note*: Elemental unit block/attack points werden in der `CombatUnitManager` pro Element geführt (Fähigkeiten mit `element`), inkl. Anzeige im Kampf-Panel.

### Damage Phase
*   **Assignment**: Damage is assigned to Units or Hero.
*   **Resistances**: If a Unit has resistance to the attack element, damage is reduced by Armor value (unit takes no wound), leftover spills over.
    *   *Implementation Note*: Basic resistance logic exists, but complex "spillover" reduction needs robust testing.

### Attack Phase
*   **Phase Restrictions**: Ranged/Siege attacks used in Ranged phase cannot be used again here unless specified.
*   **Grouping**: You can group multiple enemies if you can defeat them all at once.
    *   *Implementation Note*: Basic grouping exists, needs verification for edge cases.

## 3. Scenarios

### Implemented (7, in `js/game/ScenarioManager.ts`)
*   **Freiheit für die Minen** (`mines_freedom`): Befreie 2 Minen und erobere 1 Festung.
*   **Nächte der Druiden** (`druid_nights`): Überlebe 6 Runden und zerstöre 2 Brutstätten.
*   **Dungeon Lords** (`dungeon_lords`): Erobere 2 Dungeons, 1 Gruft, 1 Ruine und 1 Labyrinth.
*   **Labyrinth Rising** (`labyrinth_rising`): Durchquere 3 Labyrinthe, bevor die Zeit abläuft.
*   **Volkare's Quest** (`volkare_quest`): Besiege Volkare, bevor er das Portal erreicht, oder erobere 2 Festungen.
*   **Volkare's Return** (`volkare_return`): Besiege Volkare in seinem Lager, während du seine Generäle ausschaltest.
*   **Volkare's Legacy** (`volkare_legacy`): Reinige 3 Brutstätten und besiege seinen Avatar im finalen Kampf.

### Planned
*   Ein 8. Szenario (Roadmap-Ziel „8+“); „Vollständige Eroberung aller Städte“ und „Schnellstart“ aus älteren Planungen sind durch die obigen Szenarien ersetzt.

## 4. Map & Movement

*   **Terrain Costs**: Day/Night differences for Forests/Deserts.
    *   ✅ Implemented
*   **Rampaging Enemies**: Provoke attacks when moving adjacent.
    *   ❌ **Nicht implementiert** (Audit 2026-12-08: kein Rampage-Code in `MapManager`/`InteractionController` — die frühere ✅-Markierung war falsch). Kämpfe starten durch Betreten des Feind-Hexes; blosse Bewegung angrenzend löst keinen Angriff aus.
    *   **Sites:**
    *   *Villages*: Heal, Recruit. (✅ Implemented)
    *   *Monasteries*: Train Advanced Actions. (✅ Implemented + **Artifact Reward**)
    *   *Mage Towers*: Recruit Spells. (✅ Implemented + **Artifact Reward after Conquest**)
    *   *Keeps*: Recruit Units. (✅ Implemented + **Artifact Reward after Conquest**)
    *   *Dungeons/Tombs/Ruins*: Adventure sites. (✅ Implemented; reward rules forward to real cards/units — see SiteRewards)
    *   *Spawning Grounds*: Brutstätten. (✅ Implemented — SpawningGroundsHandler)
    *   *Mazes/Labyrinths*: (✅ Implemented — LabyrinthHandler)
    *   *Cities*: Heilen (teuer), Elite-Einheiten rekrutieren, Zauber im Laden kaufen. (✅ Implemented — CityHandler)
    *   *Magic Glades*: Wächter besiegen (erobern), danach Mana kanalisieren (1 Bewegung → 1 Mana-Token). (✅ Implemented — MagicGladeHandler)
    *   *Dens (Horte)*: Wächter besiegen (erobern), danach Beute sichern (1 Bewegung → +2 Ruhm, +3 Einfluss). (✅ Implemented — DenHandler)

## 5. UI/UX (Implemented)

*   **Combat Log**: Spiel-Log + Kampf-Panel mit Phasen-Schritten, Feind-Infos und Schadens-/Block-Anzeigen.
*   **Interactive Tooltips**: Karten-, Feind-, Ort- und Stat-Tooltips (`TooltipManager`, Hover + Fokus + Touch-Long-Press); per Einstellung abschaltbar.
*   **Undo/Redo**: Aktionen innerhalb der Kampfgrenzen rückgängig/wiederholen (Buttons + Strg+Z / Strg+Y bzw. Strg+Shift+Z), inkl. Bewegungs-Abbruch per Esc mit Positions-Reset.

## 6. Artefakte (Gold Cards)

Artefakte sind spezielle Gold-Karten (12 verschiedene in `SAMPLE_ARTIFACTS`). **Ausrüsten:** Anklicken einer Artefakt-Karte außerhalb des Kampfes rüstet sie aus (im Kampf wird sie normal gespielt): Die Basiseffekte wirken als Passive, solange sie getragen wird, im Helden-Panel zeigt der Artefakt-Slot Name + Aktionen. „Stark wirken“ wendet den verstärkten Effekt an und verbraucht das Artefakt auf den Ablagestapel (kein Equip→Stark→Re-Equip-Loop); „Ablegen“ nimmt es mit entfernten Passiven zurück auf die Hand. Ein zweites Artefakt tauschen geht durch Anklicken (altes kehrt auf die Hand zurück). Ausgerüstete Artefakte werden gespeichert (`equippedArtifact` in `getState`/`SaveSchema`) und beim Laden exakt einmal gewirkt wiederhergestellt (gespeicherte Stats enthalten die Passive bereits — kein erneutes Anwenden beim Laden).

| Artefakt | Typ | Basiseffekt | Verstärkter Effekt |
|----------|-----|-------------|-------------------|
| Banner of Glory | Influence | +3 Einfluss | +6 Einfluss |
| Soul Stealer | Attack | +4 Angriff (Vampirism) | +8 Angriff (Vampirism) |
| Crystal of Insight | Mana | +2 Mana Token | +4 Mana Token |
| Staff of Asar | Attack | +3 Angriff (Fire) | +6 Angriff (Fire) |
| Dragon Heart | Attack | +5 Angriff (Cold Fire) | +10 Angriff (Cold Fire) |
| Boots of Flight | Movement | +4 Bewegung | +8 Bewegung |
| Amulet of Protection | Block | +6 Block | +12 Block |
| Ring of Power | All | +2 Inf/Att/Block | +4 Inf/Att/Block |
| Banner of Fear | Influence | +5 Inf (Rep loss) | +10 Inf (Rep loss) |
| Circlet of Command | Command | +1 Command Limit | +2 Command Limit |
| Rune Sword | Attack | +4 Angriff (Ice) | +8 Angriff (Ice) |
| Horn of Valor | Hybrid | +4 Inf, +3 Att | +8 Inf, +6 Att |

### Spielmechanik
- **Ziehen**: Artefakte kommen in die Hand wie normale Karten
- **Ausrüsten**: Anklicken außerhalb des Kampfes (Hand/Zug-Phasen) — ersetzt das aktuell getragene Artefakt (altes kehrt auf die Hand zurück); im Kampf wird die Karte normal gespielt
- **Passive**: Basiseffekte wirken, solange getragen (Angriff/Block/Bewegung/Einfluss/Kommando/Vampirismus)
- **Stark wirken** (Helden-Panel): entfernt die Passive, wendet den Stark-Effekt an und legt das Artefakt auf den Ablagestapel
- **Ablegen** (Helden-Panel): entfernt die Passive und nimmt das Artefakt zurück auf die Hand
- **Save/Load**: Ausgerüstetes Artefakt wird als ID persistiert und beim Laden ohne Doppelzählung der Passive wiederhergestellt; Undo über eine Equip-Grenze stellt Hand + ausgerüstetes Artefakt konsistent wieder her
- **Artefakt-Belohnungen (Site Handlers)**:
- **Mage Tower** (nach Eroberung): "Artefakt suchen" → zufälliges Artefakt in Discard
- **Monastery**: "Artefakt suchen" → zufälliges Artefakt in Discard (1x pro Spiel)
- **Keep** (nach Eroberung): "Artefakt suchen" → zufälliges Artefakt in Discard

---

## 7. Karten-Effekte (Engine-Abdeckung)

Kartendaten deklarieren Effekte als `{ type, value, … }`. `Card.normalizeEffect()`
(`js/card/CardFactory.ts`) hebt sie auf die direkten Eigenschaften, die
`Hero.playCard()` anwendet. Die Zuordnung liegt zentral in `js/card/effectMeta.ts`.

| Deklariert in den Daten | Wirkung beim Ausspielen |
|-------------------------|--------------------------|
| `type: 'move'` + `value` | Bewegungspunkte |
| `move: N` (neben anderem Typ) | Bewegungspunkte (z. B. Battle Versatility, Rage stark) |
| `type2`/`value2` | zweiter Effekt (z. B. Agility stark: Block 3 + Bewegung 2) |
| `type: 'attack' / 'block' / 'influence'` | Angriff / Block / Einfluss |
| `type: 'heal'` + `value` | Heilpunkte |
| `type: 'draw'` + `value` | Karten ziehen (Concentration) |
| `type: 'mana_token'` + `value` | Mana-Token in Kartenfarbe (Mana Storm) |
| `type: 'crystal'` + `value` | Manakristall in Kartenfarbe, max. 3 pro Farbe (Crystallize) |
| `type: 'hand_limit'` + `value` | Handkarten-Limit dauerhaft +N (Will Focus) |
| `condition: 'reputation_loss'` | Ansehen −1 beim Ausspielen (Threaten, Banner of Fear) |
| `type: 'enhance_next'` + `value` | Bonus für die nächste Karte des Zuges (Concentrate: +2 / +5 auf den ersten Effekt der nächsten Karte, verfällt am Zugende) |
| `type: 'summon_unit'` + `value` | beschwört `value` Einheiten aus `UNIT_INFO`; das Kommandolimit begrenzt (Summon) |
| `type: 'extra_turn'` + `value` | gewährt `value` zusätzliche Züge (Time Walk). Ein zusätzlicher Zug füllt Hand und Mana-Quelle auf, zählt aber **nicht** als Runde — der Tag/Nacht-Rhythmus (alle 6 Züge) wartet |
| `type: 'wish'` + `value` | Wunsch: der Spieler wählt pro Wert eine Option — 5 Wunden heilen, +5 Angriff oder ein Artefakt (Wish) |
| `type: 'copy_card'` + `value` | holt `value` gewählte Karten aus dem Ablagestapel zurück auf die Hand (Improvisation) |
| `type: 'destroy_enemy'` + `value` | vernichtet beim Angriff bis zu `value` Feinde ohne Rüstungsrechnung (Disintegrate). Bosse sind immun — die Karte verpufft dann |
| `element: 'fire' / 'ice' / 'cold_fire'` | Angriff (Nah und Fern) rechnet mit diesem Element: Resistenz-Multiplikatoren der Feinde greifen. Bei mehreren Karten zählt das Element mit dem größten Angriffsanteil |
| `area: true` bzw. `target: 'all'` | Angriff trifft jeden Feind einzeln statt gepoolt (Flame Wave, Meteor Storm, Fireball) |

Noch ohne Engine-Wirkung (im Tooltip als „noch nicht implementiert" markiert):
keine — alle Effekt-Typen sind implementiert. Spell Mastery (`spell_effect`)
gewährt `value` freie Zauberwürfe in diesem Zug (kein Mana nötig).

### Karten-IDs beim Speichern

Saves speichern nur Karten-**IDs**. Aufgelöst werden sie über
`findCardDefinition()` (`js/card/CardDefinitions.ts`), das Starter-Deck **und**
die Pools `SAMPLE_ADVANCED_ACTIONS`, `SAMPLE_SPELLS`, `SAMPLE_ARTIFACTS`
abdeckt. Eine Auflösung nur über das 18-Einträge-Starter-Dictionary machte jede
Advanced Action, jeden Zauber und jedes Artefakt nach dem Laden zu einer
wirkungslosen „Unknown Card".

### Auswahl-Effekte (Wish, Improvisation)

`wish` und `copy_card` brauchen eine Entscheidung. `js/game/cardChoiceFlow.ts`
öffnet dafür das Auswahl-Modal (`ModalManager.showCardChoice`, flache
Optionsliste ohne „Empfohlen"-Ranking) — aus dem normalen Spielpfad
(`interactionController.finishCardPlay`) und aus dem Kampf
(`CombatOrchestrator.playCardInCombat`). Der Wert der Karte ist die Anzahl der
Picks (Basis 1, stark 2): nach jedem Pick öffnet sich das Modal erneut. Ohne
UI (Tests, Bots) greift ein definierter Fallback statt Wirkungslosigkeit.

---

## 8. Sieg, Niederlage & Volkare

*   **Sieg**: Szenario-Ziele erfüllen (z. B. Minen/Festungen erobern, Sites reinigen) — Prüfung im Kampfende über `ScenarioManager.checkVictory` nach Eroberungen bestimmter Site-Typen.
*   **Niederlage (Heldentod)**: Am Kampfende gilt `hero.wounds.length >= hero.handLimit` als besiegt (inkl. Gift-Wunden auf dem Ablagestapel) — kein Ruhm, keine Eroberung, Defeat-Overlay (`CombatOrchestrator.onCombatEnd`).
*   **Volkare**: Marschiert jede Runde (bei `TIME_CHANGED`, alle 6 Züge) einen Schritt Richtung Portal-Ziel. Erreicht er das Ziel, endet die Partie mit dem Defeat-Overlay; betritt er das Heldenfeld, startet der Bosskampf gegen General Volkare (`HERO_VOLKARE_COMBAT`-Listener in `game.ts`). Solange das Ziel-Hex nicht existiert/erforscht ist, bleibt er ggf. stecken (Greedy-Fallback) — üblich in frühen Runden, kein Bug.
*   **Tag/Nacht**: Alle 6 Züge wechselt die Tageszeit (Runde ++), mit Terrain-Kosten-Unterschieden (Wald/Wüste) und Mana-Regeln.

### Bekannte Gaps (Stand 2026-12-08)
*   Rampaging: Kein Angriff beim Vorbeiziehen an Gegnern (§4) — Kampf startet nur durch Betreten des Feind-Hexes.
*   Touch-Drag für Handkarten ist nicht verdrahtet (Board-Listener); mobil läuft der Kartenfluss über Tap/Long-Press-Vorschau.

---

*Last Updated: 2026-12-08*
