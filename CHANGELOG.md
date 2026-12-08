# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Mobile-Kampf regression-gesichert:** Neuer Spec `tests/e2e/mobile_combat.spec.js` (390×844 Touch): Canvas-Tap startet den Kampf, der rechte Drawer öffnet automatisch (`showCombatPanel`), Block-Done/Karten-Tap/Execute gewinnen den Kampf — und Seitwärts-Spielen ist per Long-Press (500ms Touch-Hold → Karten-Vorschau) erreichbar, da es keinen Rechtsklick gibt.
- **3D-Toggle über den echten UI-Pfad regression-gesichert:** Die bisherigen 3D-Specs öffneten das Overflow-Menü per `evaluate` (Umgehung, weil der ⋯-Button früher vom Debug-Toggle überlagert war — CSS-Fix liegt zwischenzeitlich vor). Neuer Spec `tests/e2e/three_d_toggle.spec.js` fährt die komplette Kette mit echten Klicks: Header-⋯-Button → Menü → „3D-Ansicht“ → Szene geladen, Orbit-Drag ohne Fehler, zweimal `V` (aus/an über denselben Button-Pfad aus `InputController`), plus Console-/Pageerror-Sammlung gegen Shader-Kompilierungsfehler.
- **Time Walk** (`extra_turn`, Basis 1 / stark 2): gewährt echte zusätzliche Züge. Ein zusätzlicher Zug füllt Hand und Mana-Quelle wie ein normaler Zugwechsel auf, zählt aber nicht als Runde — der Tag/Nacht-Wechsel (alle 6 Züge) wartet (`Hero.consumeExtraTurn`, aufgerufen aus `TurnManager.endTurn`). Der Zustand übersteht Speichern/Laden.

### Fixed
- **Mobile Layout (≤768px) war unspielbar:** Die alten Mobile-Regeln zielten auf `.game-container`, aber das Live-Layout-Grid ist `.hud-layer` (Inline-Style: fixe 260px-Spalten + 260px-Dock-Zeile) — bei 390px Breite lief der Header rechts raus (⋯-Button bei x≈654), die Sidebars verdeckten das Board (die `sidebarSlide`-Animation mit Fill-Forwards überschrieb die Drawer-Transforms dauerhaft, und `.expanded`-Toggles waren nie verdrahtet), und eine Alt-Regel versteckte die Overflow-Menü-Einträge (`#toggle-3d-btn` & Co. sind heute Menü-Items, keine Direkt-Buttons mehr). Fix in `css/mobile.css` (≤768-Block): `.hud-layer` auf 1 Spalte + Auto-Zeilen, Sidebars als Off-Canvas-Drawer mit Animation aus, neue Drawer-Tabs („Held“/„Log“, in `ui.ts` verdrahtet; Combat-Panel öffnet den rechten Drawer automatisch via `CombatUIManager.showCombatPanel`), Header umbrechend statt überlaufend (Center-Hint aus, kompakte Buttons/Pills, Ansehen-Pill/Redo/Sound hinter Drawer/Settings), Handkarten mit `flex: 0 0 auto` + horizontalem Scroll statt Flex-Shrink-Scheiben, Action-Buttons ohne kbd-Chips. Tests: `tests/e2e/mobile_layout.spec.js` (390×844 Touch: Header im Viewport & tappbar, Board-Mitte unbedeckt, Drawer-Toggles, Bewegungs-Tap-Loop) — Desktop-Layout-Specs unverändert grün.
- **Es gab gar keinen Heldentod — das Defeat-Overlay war im Echtspiel unerreichbar:** Nichts setzte je `result.defeat` (die synthetischen Ergebnis-Objekte der Angriffs-/Fernkampf-Pfade schon gar nicht), Wunden akkumulierten unbegrenzt, und der `result.defeat`-Zweig in `onCombatEnd` war totes Code. Jetzt gilt die Mage-Knight-Kernregel zentral in `CombatOrchestrator.onCombatEnd` (der einzige Choke-Point aller Kampf-Endpfade): `hero.wounds.length >= hero.handLimit` → besiegt — kein Fame-Award, kein Victory-Zweig (auch nicht per Killing Blow im selben Kampf), `COMBAT_ENDED` meldet `victory:false`, Defeat-Overlay erscheint. `Combat.endCombat()` setzt `defeat`/`victory` konsistent dazu (`PhaseResult.defeat` ergänzt). Prüfung erfolgt am Kampfende (nach allen Wunden des Kampfes inkl. Status-Effekte). Tests: `tests/e2e/defeat_playthrough.spec.js` (organischer Tod: ATK-20-Gegner, Block-Skip, Damage-Resolve per Klick, Wunden ≥ Handlimit, Overlay mit Wunden-Count, Restart frisch), Defeat-Unit in `tests/combat/combatFameAward.test.js`.
- **Victory-Stats falsch, Level-Up-Modal hing über dem Folgeszenario:** Ein kompletter Sieg-Durchlauf (2 Minen + Keep, nur echte Klicks) deckte drei Fehler auf. (1) `statisticsManager.getStat()` existierte nicht (jetzt `get()`), und der Key `sitesConquered` fehlte in `GameStats` komplett — `increment()` ignoriert unbekannte Keys still, das Overlay zeigte immer „Orte erobert: 0“. Key ergänzt (Interface + Defaults; `load()` merged über Defaults). (2) `enemiesDefeated` zählte doppelt: `onCombatEnd` inkrementierte direkt UND `StatisticsManager` aus dem `COMBAT_ENDED`-Event — Direkt-Inkrement entfernt, Event ist alleinige Autorität (inkl. Dragon-Subtyp). (3) Die Stats-Zeilen der Overlays lasen `currentHealth/maxHealth` — Helden haben keine HP (Wunden-System), es stand immer „HP: ? / ?“; jetzt Ruhm + Wunden. (4) Das Level-Up-Modal vom Sieg-Kill öffnete sich unter dem Victory-Overlay (späterer `setTimeout`) und hing nach „Nächstes Szenario“ über der neuen Partie — `ModalManager.hideLevelUpModal()` (neu) wird in `startNewGame` aufgerufen; der Reward gehört zum alten Helden und verfällt mit dem Szenariowechsel. Damit Achievements weiterhin den aktuellen Kampf sehen, emittiert `onCombatEnd` das `COMBAT_ENDED` jetzt vor `checkAndShowAchievements()` (vorher war das Direkt-Inkrement der Zeit-Trick dafür) — `PERFECT_COMBAT` schaltet jetzt im selben Kampf frei wie `FIRST_BLOOD`. Tests: `tests/e2e/victory_playthrough.spec.js` (kompletter Sieg nur mit Klicks, Stats exakt 3/3, Folgeszenario startet, kein Level-Up-Modal darüber), Exactly-Once-Unit in `tests/combat/combatFameAward.test.js`, `sitesConquered`-Unit in `tests/statistics.test.js`, Level-Up-Fame-Erwartung in `levelup_combat.spec.js` auf die neue Achievement-Reihenfolge (15 = 9+2+1+3) aktualisiert.
- **Neues Spiel leakte Session-State der alten Partie:** `startNewGame` setzte Turn-Zähler (per Setter-Proxy ✓) und Zeit zurück, ließ aber drei Dinge aus der vorherigen Partie im selben Page-Load stehen: (1) Die Undo-/Redo-Historie des ActionManagers — Rückgängig in der neuen Partie hätte den Helden-Snapshot der alten Partie wiederhergestellt (Fame/Position/Hand). (2) Die Per-Session-Statistik: `StatisticsManager.startGame()` (setzt Session-Werte zurück, erhält globale Counter wie `gamesPlayed`) wurde nirgends aufgerufen — Victory-Overlay-Totals akkumulierten über Neustarts hinweg und `gamesPlayed` zählte nie. (3) Ein laufender Kampf beim Neustart über das Header-Menü blieb als stale `game.combat` + sichtbares Combat-Panel zurück. Jetzt ruft `startNewGame` nach der Helden-Erstellung `actionManager.clearHistory()` (inkl. Redo-Stack und Undo-UI-Sync), `combatOrchestrator.reset()` und `statisticsManager.startGame()` auf. Tests: `tests/e2e/new_game_restart.spec.js` (kompletter Loop Neues Spiel → Szenario-Karte → Held wählen, Mid-Combat-Restart, Turn-Guard).
- **Debug-Panel: Stubs und Schein-Objekte ausgetauscht:** (1) `revealMap()` loggte nur „not implemented“ — jetzt enthüllt es alle Hexes in `hexGrid.logic.hexes` und meldet die Anzahl neuer Hexe. (2) `toggleFog()` war leer — jetzt echter Toggle (alles enthüllen ↔ alles außer Held-Hex verbergen). (3) `spawnEnemy()` schob ein nacktes Objekt an fixer Position `{0,0}` in `game.enemies` — jetzt ein echter `Enemy` aus `enemyAI.generateEnemy` (Terrain am Helden, Level des Helden) auf der Heldenposition, wie der World-Event-Hinterhalt. (4) `addUnit()` bastelte ein Plain-Object mit erfundenem Typ `'silver'` (existiert in `UNIT_INFO` nicht) — jetzt `createUnit('guards')` + `hero.addUnit()` mit Limit-Rückmeldung. (5) `toggleCoordinates()` schrieb `hexGrid.debugMode` auf die Facade (written-but-never-read) — `HexGrid.debugMode` ist jetzt ein Accessor, der an den Renderer delegiert. (6) `addCrystals()` frischt jetzt auch die Mana-Anzeige (`renderMana`). Dazu der tote Auto-Recovery-Zweig in `errorBoundary`: `game.renderer?.reset` existierte nie (kein solches Property am Game) — jetzt wird bei vorhandenem Hexgrid ein echtes `game.render()` als Soft-Recovery gefahren. Tests: `tests/e2e/debug_panel.spec.js` (echte Panel-Klicks), RevealMap-/ToggleFog-/Unit-Verhalten in `tests/debugManager.test.js` + `tests/debug_coverage.test.js` (die alten „not implemented“-Assertions ersetzt).
- **Sprachwechsel malte die dynamische UI nicht neu:** `UI.refreshTranslations()` rief nur `i18n.translateDocument()` auf — das schreibt ausschließlich statische `[data-i18n]`-Knoten. Template-gerenderte Flächen (Action-Bar-Buttons, Coach-Strip, Handkarten, Mana, Hero-Stats) behielten die alte Sprache, bis ein zufälliges Re-Render sie auffing. `refreshTranslations()` rendert jetzt Hand/Mana/Stats/Phase neu und ruft `ActionBarManager.refreshLabels()` (neu) auf — nötig, weil die Action-Labels beim Registrieren einmalig per `t()` eingefroren werden; ein bloßes `render()` würde weiter die alten Strings malen. Wirkt für beide Einstiegspunkte (Header-Menü „Sprache“ und Settings-Select). Log-Historie bleibt bewusst wie geschrieben. Tests: `tests/e2e/language_switch.spec.js` (echte Klicks auf beiden Wegen). Außerdem die beim Probe verifizierten HUD-Controls als Regressionen behalten (`tests/e2e/hud_controls.spec.js`: Log-Filter, Panel-Toggle, Coach-Pulse, Shortcuts-Leiste, Sound-Toggle/Lautstärke in den Settings).
- **Tutorial-Hex-Highlight lief ins Leere:** `TutorialManager.highlightReachableHexes` suchte per `hexGrid.getHexElement?.(q, r)` ein DOM-Element pro Hex — das Canvas-Hexgrid hat keine DOM-Hexes und die Methode existierte nirgends; der Bewegungsschritt des Tutorials markierte erreichbare Hexe nie. Jetzt hat `HexGridRenderer` einen eigenen Tutorial-Kanal (`setTutorialHexes`/`clearTutorialHexes`, pulsierende blaue Outline via `animationFrame`), der bewusst unabhängig vom Gameplay-Highlight läuft: `highlightHexes`/`clearHighlights` (Bewegungsreichweite) und Tutorial-Highlights stören sich nicht gegenseitig. Facade `HexGrid` delegiert; `TutorialManager` setzt den Kanal beim Schritt-`onEnter` und löscht ihn in `clearHighlight()` (läuft in `renderStep` vor `onEnter`, stoppt bei Schrittwechsel/Complete/Skip). Tests: `tests/e2e/tutorial_hex_highlight.spec.js` (echte Klicks Hilfe→Tutorial→4× Weiter, danach Kanal-Vergleich mit Gameplay-Highlights), Channel-/Draw-Units in `tests/hexGridRenderer.test.js`.
- **Drei Settings-Schalter wirkten nicht:** (1) Animationsgeschwindigkeit schrieb `animator.speedMultiplier`, das nirgends gelesen wurde — `Animator.animate()` (und `shake()`) rechnen jetzt mit der effektiven Dauer (`Dauer / Multiplier`, 0 = sofort). (2) Design schrieb `body.className = theme-<x>`: kein CSS definiert `.theme-*` (die Tokens hängen an `[data-theme=dark|light]` auf `<html>`), und das Überschreiben von `className` löschte nebenbei `night-mode` vom Body. Jetzt wird `data-theme` gesetzt (classic→light, dark→dark, premium→premium inkl. neuem Gold-Tokenblock in `tokens.css`) und nur die `theme-*`-Klasse getoggelt. (3) „Tooltips anzeigen“ setzte `tooltipManager.enabled`, das Feld existierte nicht und wurde nie gelesen — `TooltipManager.enabled` ist jetzt deklariert und `showTooltip()` (zentraler Einstieg aller Tooltip-Pfade) respektiert es. Tests: `tests/e2e/settings_apply.spec.js` (echte Klicks/Selects/Hover), SpeedMultiplier-Units in `tests/animator.test.js`.
- **Crash-Soft-Reset und Victory-Statistik riefen nicht existierende Methoden:** Der `?.()`-Audit fand zwei weitere lautlose No-Ops. (1) `errorBoundary.attemptSoftReset` rief `game.combatOrchestrator?.reset?.()` — `CombatOrchestrator.reset()` existierte nicht. Nach einem Crash im Kampf schloss sich der Dialog zwar, aber `gameState` blieb `'combat'`, das Kampf-Panel blieb sichtbar und die Per-Fight-Akkumulatoren (pending Fame etc.) standen — Soft-Lock statt Recovery. Jetzt implementiert `reset()`: Akkumulatoren zurücksetzen, `combat=null`, `gameState` von `'combat'` auf `'playing'`, Combat-Panel verstecken, ActionBar/Stats/Phase neu rendern; idempotent ohne aktiven Kampf. (2) Die Victory-Statistik las `statisticsManager.getStat?.(...)` — die Methode heißt `get()`; das Sieg-Overlay zeigte daher immer 0 besiegte Feinde / 0 Orte. Beides in `js/game/CombatOrchestrator.ts` gefixt. Tests: `tests/e2e/crash_soft_reset.spec.js` (echter Klick im Crash-Dialog, danach Zug beenden), `tests/combat/combatReset.test.js`, Victory-Stats-Test in `tests/combat/combatFameAward.test.js`.
- **Game-Over-Buttons waren tote Handler:** Die Overlays selbst wurden korrekt aus `CombatOrchestrator.onCombatEnd` gezeigt (Sieg/Niederlage), aber „Nochmal spielen“ rief `game.restartScenario?.()` und beide „Hauptmenü“-Buttons `game.stopGame?.()` — beide Methoden existierten nirgends, das `?.` machte den Klick lautlos zum No-op (nur das Overlay schloss sich, das tote Spiel blieb). Der Sieg-Button „Nächstes Szenario“ versteckte das Overlay und tat sonst nichts. Jetzt echt implementiert in `js/game.ts`: `restartScenario()` startet das aktuelle Szenario mit dem aktuellen Held frisch (`startNewGame`), `stopGame()` setzt `gameState='menu'` und öffnet die Szenarioauswahl, `nextScenario()` startet das Folgeszenario (Reihenfolge aus `ScenarioManager.getNextScenarioId()`, neu) bzw. nach dem letzten Szenario die Szenarioauswahl. Verdrahtet ist auch der Victory-Next-Button in `js/ui.ts`. Tests: `tests/e2e/game_over_buttons.spec.js` (echte Klicks) + `getNextScenarioId`-Unit-Tests in `tests/scenarioManager.test.js`.
- **Modals mit `active`-Klasse blieben unsichtbar:** `.modal` ist `display:none`, aber nur `.modal.show` bekam `display:flex` in `css/modals.css`. Alle Aufrufer, die nur `active` setzen, öffneten daher ein unsichtbares Modal — Hilfe-Button, Erfolge, Statistiken, World-Event, Belohnungs-Auswahl (RewardManager) und die beiden Game-Over-Overlays wirkten tot. Jetzt zeigen `.modal.show` und `.modal.active` gleichermaßen `display:flex`. Umgekehrt hatte das Save/Load-Overlay (`.modal-overlay`) gar keinen Hidden-Zustand: `hide()` entfernte nur `active`, der Dialog blieb sichtbar — jetzt `display:none` ohne `active`, zentriert mit `display:flex` bei `active`. Regressionstests (echte Klicks auf Hilfe/Erfolge/Statistiken/Save-Load-Abbrechen) in `tests/e2e/modal_active_visibility.spec.js`.
- **Erweiterte Karten überlebten das Laden nicht:** Saves speichern Karten-IDs, `Hero.loadState` löste sie aber nur über das 18-Einträge-Starter-Dictionary auf. Jede Karte aus `SAMPLE_ADVANCED_ACTIONS`, `SAMPLE_SPELLS` oder `SAMPLE_ARTIFACTS` kam als wirkungslose „Unknown Card" (color null, keine Effekte) zurück — inklusive ausgerüsteter Artefakte. Neues `findCardDefinition()` deckt alle Pools ab; `createDeck()` und `loadState()` nutzen es. Tests in `tests/persistence/cardIdRestore.test.js`.
- **Speichern mit negativem Ansehen wurde stillschweigend verworfen:** `HeroStateSchema.reputation` war `min(0)`, während die Engine auf [−7, 7] klemmt und Karten wie Threaten 1 Ansehen kosten. `SaveManager.saveGame` schreibt bei fehlgeschlagener Validierung nur `console.error` und gibt `false` zurück — der Spielstand war weg. Schema jetzt `min(-7).max(7)`, plus Regressionstests in `tests/persistence/reputationSave.test.js`.
- **18 fehlende Übersetzungsschlüssel:** `t()` gibt bei fehlendem Schlüssel den Schlüssel selbst zurück, dadurch standen Rohpfade in der Oberfläche — u. a. `game.turnEnded`, `game.cardsDrawn`, `game.manaRecharged`, `game.nextTurn`, `game.timeAdvanced`, `combat.attackSuccess`, `combat.damageAssignedTo`, `combat.paralyzeDiscard`, `combat.cumbersomeUsed`, `ui.phases.damage`, `ui.hints.attack/block`, `ui.labels.empty` sowie die Trait-Labels `mana.assassin/boss/cumbersome/elusive/paralyze/summoner/vampiric`. Alle in de/en ergänzt, dazu drei in EN fehlende Site-Meldungen. Neuer Guard-Test `tests/i18n/missingKeys.test.js` prüft, dass jeder literale `t('…')`-Schlüssel in beiden Sprachen existiert.
- **Wish und Improvisation fragen jetzt nach:** die letzten beiden Karten, die sichtbar nichts taten.
  - **Wish** (`wish`, Basis 1 / stark 2): Auswahl-Modal mit drei Optionen — 5 Wunden heilen, +5 Angriff oder ein Artefakt (`hero.resolveWish`). Der Wert der Karte ist die Zahl der Wünsche, das Modal öffnet sich entsprechend mehrfach.
  - **Improvisation** (`copy_card`, Basis 1 / stark 2): Auswahl-Modal listet den Ablagestapel, gewählte Karten kommen zurück auf die Hand (`hero.copyCardsFromDiscard`).
  - Neues Auswahl-UI `ModalManager.showCardChoice`: flache Optionsliste über das Site-Modal, ohne „Empfohlen"-CTA und ohne „Weitere Aktionen"-Versteck; Verdrahtung in beiden Spielpfaden (`interactionController.finishCardPlay`, `CombatOrchestrator.playCardInCombat`) über `js/game/cardChoiceFlow.ts`. Ohne UI greift ein definierter Fallback statt Wirkungslosigkeit.
- **Kampf-Regeln, die in den Daten standen, aber nie griffen:**
  - **Element**: Angriffe rechneten immer als „physical", egal was auf der Karte stand. Jetzt sammelt der Kampf das Element der gespielten Karten (Fern und Nah getrennt) und übergibt das Element mit dem größten Angriffsanteil an die Angriffsphase — Feuer-/Eis-Resistenzen der Feinde wirken damit erstmals, ebenso der Treffer-Effekt (`combatClashEffect`).
  - **Flächenangriffe** (`area: true`, `target: 'all'`): der Kartenwert wurde in den einen gepoolten Angriff addiert. Jetzt trifft die Karte jeden Feind einzeln (Flame Wave, Meteor Storm, Fireball, Disintegrate, Dark Ritual, Disenchant).
  - **Disintegrate** (`destroy_enemy`, 1 / stark 2): vernichtet beim Angriffs-Resolution bis zu `value` Feinde ohne Rüstungsrechnung, inkl. Fame. Bosse sind immun und werden geloggt.
  - **Kartentooltip** zeigt jetzt `🎯 Trifft jeden Feind`, `👥 Alle Feinde`, `🔮 Element (Feuer/Eis/Frostfeuer)` und `✨ Feind vernichten`.
- **Sonder-Effekte, Runde 2:** `enhance_next` und `summon_unit` wirken jetzt (standen vorher im Tooltip als „noch nicht implementiert"):
  - `Concentrate` legt einen Bonus von +2 (stark +5) für die **nächste** Karte des Zuges an. Der Bonus landet auf dem ersten Effekt, den die nächste Karte hat (Bewegung, Angriff, Block, Einfluss, Heilung, Ziehen, Mana, Kristall, Handkarten-Limit, Beschwören), gestapelt bei mehrfacher Nutzung, und verfällt am Zugende. Die Karte selbst wird dabei nicht dauerhaft verstärkt (Effekt-Kopie statt Mutation).
  - `Summon` beschwört `value` Einheiten aus `UNIT_INFO` (stark zwei); das Kommandolimit begrenzt weiterhin, eine nicht passende Beschwörung entfällt.
- **Karten-Effekte wirken jetzt:** Effekt-Schlüssel, die in den Kartendaten standen, aber nie angewendet wurden, laufen jetzt durch die Engine — betroffen sind 13 Karten-Definitionen (Agility/`blk_tac`, Banner of Fear, Battle Versatility, Concentration, Crystal Magic, Crystal of Insight, Crystallize, Mana Draw, Mana Storm, Mana Surge, Rage, Threaten, Will Focus):
  - `move: N` neben einem anderen Effekt (Battle Versatility, Rage stark) gibt Bewegungspunkte.
  - `type2`/`value2` als zweiter Effekt (Agility stark: Block 3 + Bewegung 2).
  - `type: 'draw'` zieht Karten (Concentration), `type: 'mana_token'` gibt Mana-Token in Kartenfarbe (Mana Storm), `type: 'crystal'` gibt einen Manakristall (Crystallize, max. 3 pro Farbe), `type: 'hand_limit'` erhöht das Handkarten-Limit dauerhaft (Will Focus).
  - `condition: 'reputation_loss'` kostet beim Ausspielen 1 Ansehen (Threaten).
- **`js/card/effectMeta.ts`:** zentrale Zuordnung Effekt-Typ → Engine-Eigenschaft samt UI-Labels. Effekt-Typen ohne Handler werden dort explizit geführt, statt still zu verschwinden.
- **Kartentooltip:** zeigt `Karten ziehen`, `Mana-Token`, `Manakristall`, `Handkarten-Limit`, `Bonus auf nächste Karte`, `Einheiten beschwören` und Ansehens-Kosten; Effekt-Typen ohne Handler erscheinen als „noch nicht implementiert".
- **Map tiles:** Exploring spends 2 movement and lays the next 7-hex scenario tile on the open edge (terrain, one site, that site's enemies). The deck is built from `mapConfig.deck` or `deckDistribution` plus the scenario's site list, then shuffled with a seed from the scenario id. The start tile is left in place.

### Changed
- **CI-Pipeline:** `cancel-in-progress` für PR-Pushes (überholte Läufe werden abgebrochen statt doppelt bezahlt), E2E-Tests blockieren wieder (waren durch `continue-on-error` + Summary-Logik unsichtbar, obwohl seit 9 Läufen rot), Deploy lädt das getestete `dist`-Artefakt statt erneut `npm ci && npm run build` auszuführen, `permissions: contents: read` als Default, Timeout für den Lint-Job, No-op-Schritt „Check coverage thresholds" entfernt (vitest erzwingt die Schwellen selbst).
- **Playwright in CI:** 2 Worker statt 1 — der E2E-Job war mit 9,7 min der Flaschenhals des 12,7-min-Pipelines.
- **Kartentooltip/Preview:** rendert nur noch echte Effektzeilen. Vorher leckten die internen Schlüssel `type`, `value`, `condition` als „• type influence (+influence)" in die UI.
- **Handkarten-Log** (`formatEffect`) nennt die neuen Effekte (🎴 Ziehen, 💎 Mana, 💠 Kristall, 🖐️ Handkarten-Limit, 🚀 Bonus, 👻 Beschwörung, ⚖️ Ansehen).
- **`HeroInventory.addCrystal`:** legt fehlende Farb-Slots (Gold/Schwarz) an, damit Karten wie Crystal Magic nicht ins Leere laufen; Deckel von 3 pro Farbe bleibt.
- Scenario goal sites from `sitePlacements` are no longer dropped onto the start tile. They arrive only when that tile is explored. The start tile keeps its terrain and gains one unguarded village.
- Reputation changes the influence price of healing, recruiting, and learning cards at sites. The shown price is the base minus `getReputationModifier()`, and it never drops below 0.
- Dungeon, ruin, tomb, and spawning-ground rewards for an artifact, spell, or advanced action place a real card from `SAMPLE_ARTIFACTS`, `SAMPLE_SPELLS`, or `SAMPLE_ADVANCED_ACTIONS` onto the hero discard pile. A reward name that matches a card grants that card.
- Dungeon, ruin, tomb, and spawning-ground unit rewards place a real unit from `UNIT_INFO` onto the hero via `addUnit`. A reward name that matches a unit grants that unit. A full command limit adds no unit.
- **Intuition-P2:** Pfad-Hover (gestrichelte Route + Kosten) in Bewegung
- **Site-Modal:** empfohlene Primäraktion groß, Rest unter „Weitere Aktionen“
- **Stark-Mana-Cue** auf Handkarten (✓/✗ + grüner/roter Mana-Ring)
- **Coach-Strip** über der Action-Bar: eine priorisierte „Was jetzt?“-Zeile
  (Bewegung / Karten spielen / Site / Heilung / Kampfphasen / Zugende)
- **Kampfphasen-Stepper** (Fern → Block → Angriff → Ende) unter dem Coach
- **Karten-Kontext:** empfohlene Karten leuchten (Block/Angriff/Fern/Bewegung),
  unpassende Phasen-Karten werden gedimmt mit Tooltip-Grund; Wunden disabled
- **Effekt-Icons** auf Handkarten (👣⚔️🛡️💬💚) für schnelles Scannen
- i18n-Keys `ui.coach.*` und `ui.cardReasons.*` (de/en)
- **Intuition-P0:** Live-Kampfvorschau (Block have/need, Wunden, Besiegbar)
- **Trait-Chips** mit Kurztext + Phasen-Highlight (z. B. 💨 2× Block in Block-Phase)
- **Hex-Bewegungskosten** auf erreichbaren Feldern; **rote Hexes** = Kampf startet
- **Auto-Skip leerer Fernkampf-Phase** wenn keine Fern-/Belagerungskarten
- Coach nutzt Live-Zahlen: `Block 3/8 · sonst 2 Wunden`, `Angriff 5 — besiegbar: …`
- **Intuition-P1:** Coach klickbar (highlightet Karten/Buttons oder führt Phase fort)
- **Card-Play-Preview:** eine Zeile Effekt + Stark/Mana auf der Handkarte
- **Smart End Turn:** Warnungen bei restlichen MP, Heilung, Site, Move-Karten

### Fixed
- **Tooltip-Race:** Ein bereits gestarteter Ausblend-Vorgang versteckte einen danach neu angezeigten Tooltip 200 ms später zwangsweise — beim schnellen Hover von Ziel zu Ziel blieb der Tooltip unsichtbar. Der 200-ms-Tail ist jetzt abbrechbar (`hideFinishTimeout`); Regressionstest in `tests/ui/tooltipLifecycle.test.js`.
- Winning a fight on a mine, keep, mage tower, dungeon, ruin, tomb, labyrinth, spawning ground, den, or magic glade marks that site conquered. The site is the one under the hero when the fight starts. Defeat and retreat leave it alone, and the next fight does not clear an older site. Village, monastery, and city are unchanged.
- Site fights that passed a plain enemy object into combat now build an `Enemy` inside `initiateCombat`, so block and damage can call `getBlockRequirement` and `getEffectiveAttack`. An enemy that already has those methods is left unchanged. Summoners still summon.
- In the damage phase, clicking a unit assigns that enemy's damage to the unit. Block, attack, and ranged clicks still activate the unit. An assassin still forces the wounds onto the hero.
- Action-Bar Kampf-Aktionen erkannten Phasen in falscher Großschreibung
  (`BLOCK` vs `block`) — normalisiert auf lowercase Constants

## [1.1.0] - 2026-07-12

### Added
- Undo/Redo Manager with keyboard shortcuts (Ctrl+Z/Ctrl+Y) and toolbar buttons
- AI Personality System (7 archetypes: Aggressive, Defensive, Balanced, Tactical, Berserker, Cowardly, Patrol)
- Interactive Tutorial System (11 steps covering movement, cards, mana, combat phases)
- UI Component System (Button, Card, PhaseIndicator) with TypeScript interfaces and CSS custom properties
- Full integration of new UI components into HandRenderer and CombatUIManager
- Contextual Action Bar, Card Hover Tooltips, Phase Indicator (Phase 1 UX: Design Tokens, Base Styles & Component System)
- Quick Wins: Combat Log Filterbar, Auto-Save Timer (30s), Undo Stack Visualisierung, Haptic Feedback, End-Turn Confirm, Animation Speed control
- Spells: 6 missing spells added → 16/16 complete
- Advanced Actions: 24/24 complete
- Site Rewards system (Phase 2 rules completeness)
- 3D/Graphics: SpriteAnimationSystem + GPU ParticleSystem integration, full Post-Processing pipeline (DOF), HexShaderManager + DynamicLightingManager
- GitHub Pages deploy job in CI

### Changed
- ActionManager now delegates undo/redo to dedicated UndoManager
- HandRenderer uses new Card component with preview modal
- CombatUIManager uses new PhaseIndicator with progress bar and auto-advance
- Tutorial system rewritten with action-based auto-advancement
- CI: E2E tests made non-blocking (continue-on-error), master branch added to workflow triggers
- Coverage boosted across core modules: SiteRewards 4%→99%, Site handlers (Keep/Monastery/Village/Labyrinth/MageTower) from 0%, AttackPhase 80%→91%, hero.ts 77%→90%

### Fixed
- Site tooltips after loading saved games (Site objects re-instantiated on load)
- TypeScript strict mode compliance across all new components
- Save/Load round-trip: restore q/r on hexes after load
- BossEnemy starts at currentHealth=0 when explicitly set
- Stabilized flaky ui_and_combat_flow time-transition test; auto-accept native dialogs in headless E2E

## [1.0.0] - 2026-06-16

### Added
- Core game engine: Hex grid, Combat system (Ranged/Block/Damage/Attack phases)
- Hero system: Goldyx, Norowas, Tovak, Arythea with unique skills and decks
- Enemy AI with 7 personality archetypes and combat behaviors
- Scenario system: Mining Expedition, Volkare's Quest, Dungeon Lords
- Site interactions: Villages, Keeps, Mage Towers, Monasteries, Dungeons, Cities
- Hero skills, artifacts, units, spells, artifacts
- PWA support with offline play (Workbox)
- Save/Load system with IndexedDB
- Achievement system
- Statistics tracking
- Internationalization (English/German)
- Tutorial system (basic)

### Technical
- Event-driven architecture with global EventBus
- Web Worker for AI pathfinding
- Modular UI with specialized renderers
- TypeScript strict mode with ESLint
- Vitest unit tests (2500+)
- Playwright E2E tests
- Vite build with PWA support
- Code splitting and lazy loading