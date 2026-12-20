# Hilfe-System — Implementierung & Verhalten (Stand 2026-12-08)

## Übersicht

Zwei getrennte Systeme: das **Hilfe-Modal** (statische Referenz in `index.html`, verdrahtet in `js/ui.ts`) und das **interaktive Tutorial** (`js/tutorialManager.ts`, Overlay wird per JS erzeugt). UI-Strings sind über `js/i18n/` (Deutsch/Englisch) lokalisiert; die Hilfe-Tab-Texte selbst sind aktuell hartcodiertes Deutsch in `index.html` und werden vom Sprachwechsel nicht mitübersetzt.

## Hilfe-Modal

- **Öffnen**: Header-Button `#help-btn` (❓) oder Taste `H` (InputController klickt den Button). Modal `#help-modal` wird per Klasse `active` gezeigt (`css/modals.css`).
- **5 Tabs** (`data-tab`): Grundlagen (`#help-basics`), Karten (`#help-cards`), Bewegung (`#help-movement`), Kampf (`#help-combat`), Terrain (`#help-terrain`) — Umschalten in `UI.setupHelpSystem`.
- **Ziel im Grundlagen-Tab**: Szenario-Ziele erfüllen (z. B. Minen/Festung), nicht „alle Feinde besiegen“. Niederlage über Heldentod (Wunden = Handlimit) oder Volkare am Portal — siehe `rules.md` §8.
- **Schließen**: ×-Button (`#help-close`), Klick auf den Backdrop (`e.target === helpModal`) oder `Esc` (eigener Keydown-Listener in `setupHelpSystem`, nur wenn das Modal aktiv ist).
- **Tutorial-Start aus der Hilfe**: Button `#help-start-tutorial` im Grundlagen-Tab — schließt das Modal, resetet das Completed-Flag und startet das Tutorial.

## Tutorial

Ein eigenes, festes Szenario, das man mit echten Zügen durchspielt (kein Vortrag über ein normales Spiel).

- **Szenario** `tutorial` (`js/scenarios/Tutorial.ts`): 8 feste Felder (`mapConfig.fixedHexes`, von `MapManager.createStartingMap` ohne Start-Dorf gelegt), Hügel auf (1,−1), ein Ork (Angriff 2, Rüstung 3) auf der Ebene (2,−2), kein Volkare. `js/tutorial/tutorialSetup.ts` legt die Hand fest (March, Promise, Determination, Rage, Tranquility) und die nächsten zwei Ziehungen (Stamina, Swiftness); der Stapel bleibt der normale Goldyx-Stapel (15 Karten). Held ist immer Goldyx, die Heldenwahl entfällt. In der Szenario-Auswahl steht es als erste Karte („Easy“).
- **14 Schritte** (`js/tutorial/tutorialSteps.ts`): Willkommen, Karten, March spielen, Promise seitlich (+1 Bewegung), auf den Hügel, Zug beenden, Stamina, zum Ork, blocken, angreifen (Rage + eine Karte seitlich), Sieg, dann zwei Ausblicke (stark spielen, erkunden) und Abschluss. **Info-Schritte** gehen mit „Weiter“/`Enter`/Pfeiltasten. **Aktions-Schritte** haben ein `doneWhen(game)`: Der Manager prüft es alle 300 ms und geht von selbst weiter, sobald der Spieler es getan hat; „Weiter“ ist dort ausgeblendet und `Enter` bleibt beim Spiel (Bewegung bestätigen). Schon erledigte Schritte werden übersprungen.
- **Zeigen statt beschreiben**: `focus(game)` jedes Schritts nennt, was gerade leuchtet: eine Handkarte (über `data-index` in `#hand-cards`), ein Element (z. B. `[data-action-id="combat-block-done"]`) oder Felder über den Tutorial-Kanal des Renderers (`hexGrid.setTutorialHexes`). Es wird bei jeder Prüfung neu bestimmt, im Block-Schritt also erst Determination, dann „Blocken fertig“.
- **Overlay**: Wird von `createTutorialUI()` dynamisch erzeugt (`#tutorial-overlay` mit `#tutorial-box`, Spotlight, Schritt-Anzeige); kein statisches Tutorial-HTML in `index.html`.
- **Start**: Beim ersten Besuch startet das Spiel direkt im Tutorial statt in der Szenario-Auswahl (`init()`, wenn `!isTestEnvironment` und weder `mk_tutorial_completed` noch `mk_tutorial_hidden` gesetzt). Jederzeit wieder mit Taste `T`, dem Hilfe-Button oder der Tutorial-Karte in der Szenario-Auswahl; aus einem laufenden Spiel fragt `showTutorial()` vorher nach (`tutorial.confirmLeave`).
- **Ende**: „Zur Szenario-Auswahl“ im letzten Schritt setzt `mk_tutorial_completed`; „Überspringen“/`Esc` und „Nicht mehr zeigen“ (setzt `mk_tutorial_hidden`) beenden das Tutorial-Spiel. Alle drei führen zur Szenario-Auswahl (`game.stopGame()`), aber nur aus dem Tutorial-Szenario heraus.

## Tooltips

- `TooltipManager` (`js/ui/TooltipManager.ts`): Karten-, Feind-, Ort- und Stat-Tooltips bei Hover, Tastatur-Fokus und Touch-Long-Press.
- Per Einstellung „Tooltips anzeigen“ abschaltbar — der Schalter schreibt `tooltipManager.enabled`, gelesen in der zentralen `showTooltip()`-Methode (Regression: `tests/e2e/settings_apply.spec.js`).

## Dateien

| Datei | Rolle |
|---|---|
| `index.html` | `#help-btn`, `#help-modal` mit den 5 Tab-Inhalten, `#help-start-tutorial` |
| `js/ui.ts` | `setupHelpSystem()` (Öffnen/Schließen/Tabs/Tutorial-Start) |
| `js/game.ts` | `showTutorial()` (Tutorial-Szenario starten, Rückfrage aus laufendem Spiel), Start beim ersten Besuch in `init()`, Setup + Start in `startNewGame` |
| `js/tutorialManager.ts` | Ablauf (Prüfen alle 300 ms, Fokus), Overlay-Erzeugung (`createTutorialUI`), Navigation, Flags |
| `js/tutorial/tutorialSteps.ts` | Die 14 Schritte mit `doneWhen` und `focus` |
| `js/tutorial/tutorialSetup.ts` | Hand, Ziehreihenfolge und Ork des Tutorials |
| `js/scenarios/Tutorial.ts` | Szenario und feste Karte |
| `js/game/InputController.ts` | Tasten `H` (Hilfe-Button-Klick) und `T` (Tutorial) |
| `css/modals.css` | Modal-Basisstyles |
| `css/tutorial.css` | Tutorial-Overlay/Box |
| `css/mobile.css` | Scrollbare Hilfe-Tabs auf kleinen Bildschirmen |

## Tests

- `tests/e2e/shortcut_sweep.spec.js` — echte Tasten `H` (Hilfe-Modal sichtbar) und `T` (Tutorial aktiv + Overlay sichtbar, auch nach gesetztem Completed-Flag).
- `tests/e2e/tutorial_playthrough.spec.js` — das ganze Tutorial mit echten Eingaben (Kartenklicks, Rechtsklick seitlich, Feldklicks, Kampfknöpfe) bis zur Szenario-Auswahl; jeder Aktions-Schritt muss von selbst weitergehen.
- `tests/e2e/tutorial_hex_highlight.spec.js` — im Laufschritt leuchtet nur der Hügel im Tutorial-Kanal (die Bewegungs-Highlights zeigen alle erreichbaren Felder), danach ist der Kanal leer.
- `tests/tutorialManager.test.js` — Ablauf, Fokus, Überspringen/Abschluss und der Aufbau des Szenarios (Hand, Ziehreihenfolge, Karte, Ork).
- `tests/e2e/settings_apply.spec.js` — Tooltip-Schalter grenzt `tooltipManager.enabled` real aus (Hover-Test).
- `tests/e2e/modal_active_visibility.spec.js` — `.modal.active` wird tatsächlich angezeigt (Hilfe war historisch ein toter Button, weil nur `.show` `display:flex` bekam).
