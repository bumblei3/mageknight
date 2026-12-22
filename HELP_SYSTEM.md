# Hilfe & Tutorial — Implementierung & Verhalten

## Übersicht

Das Spiel ist das Tutorial: Jeder Seitenaufruf und jeder Neustart baut dasselbe feste Tutorial-Spiel auf, und die geführten Schritte liegen darüber. Daneben gibt es das **Hilfe-Modal** (Texte in `js/i18n/help.ts`, eingesetzt von `js/ui.ts`). UI-Strings sind über `js/i18n/` (Deutsch/Englisch) lokalisiert; die Hilfe-Tab-Texte stehen in `js/i18n/help.ts`, Kartennamen in `cards.names` (angezeigt über `cardName()`).

## Tutorial

- **Spiel** (`MageKnightGame.startNewGame()` in `js/game.ts`): feste Karte aus `js/scenarios/Tutorial.ts` (8 Felder, alle sichtbar, Hügel auf (1,−1), Ork-Feld (2,−2)), Held Goldyx (`js/game/HeroManager.ts`), dann `setupTutorialGame` (`js/tutorial/tutorialSetup.ts`): ein Ork (Angriff 2, Rüstung 3), feste Hand (March, Promise, Determination, Rage, Tranquility) und die nächsten zwei Ziehungen (Stamina, Swiftness). Der Stapel bleibt der normale Goldyx-Stapel (15 Karten).
- **Kapitel** (`js/tutorial/chapters.ts`): `startNewGame(kapitel)` nimmt Karte, Ork, Hand, Ziehungen, Würfel und Schritte aus `CHAPTERS`. Kapitel 2 „Wunden und Heilen“ (9 Schritte, `js/tutorial/woundSteps.ts`): Ork mit Angriff 4 und Rüstung 4, zwei Wunden nehmen, mit zweimal Rage siegen, Tranquility stark spielen, zweimal heilen. Es startet über `#tutorial-chapter-btn` am Ende von Kapitel 1 oder `#help-start-chapter2`. Kapitel 3 „Fernkampf“ (8 Schritte, `js/tutorial/rangedSteps.ts`): Ork mit Angriff 6 und Rüstung 6, Bogenschuss einmal stark und einmal normal, dann „Schießen“; die Karte gibt es nur dort, `setupTutorialGame` legt sie dazu. `T` beginnt immer bei Kapitel 1.
- **Freies Spiel** (`FREE_GAME` = 4 in `CHAPTERS`, ohne Schritte): `js/game/FreeGame.ts` zählt Wunden, erkennt Sieg und Niederlage und speichert den Bestwert (`mk_free_best`). `tests/utils/freeGameBot.js` spielt es nach den echten Regeln durch.
- **14 Schritte in Kapitel 1** (`js/tutorial/tutorialSteps.ts`): Willkommen, Karten, March spielen, Promise seitlich (+1 Bewegung), auf den Hügel, Zug beenden, Stamina, zum Ork, blocken, angreifen (Rage + eine Karte seitlich), Sieg, Ausblick „stark spielen“, Abschluss. **Info-Schritte** gehen mit „Weiter“/`Enter`/Pfeiltasten. **Aktions-Schritte** haben ein `doneWhen(game)`: Der Manager prüft es alle 300 ms und geht von selbst weiter, sobald der Spieler es getan hat; „Weiter“ ist dort ausgeblendet und `Enter` bleibt beim Spiel (Bewegung bestätigen). Schon erledigte Schritte werden übersprungen.
- **Zeigen statt beschreiben**: `focus(game)` jedes Schritts nennt, was gerade leuchtet: eine Handkarte (über `data-index` in `#hand-cards`), ein Element (z. B. `[data-action-id="combat-block-done"]`) oder Felder über den Tutorial-Kanal des Renderers (`hexGrid.setTutorialHexes`). Es wird bei jeder Prüfung neu bestimmt, im Block-Schritt also erst Determination, dann „Blocken fertig“.
- **Overlay**: Wird von `createTutorialUI()` dynamisch erzeugt (`#tutorial-overlay` mit `#tutorial-box`, Spotlight, Schritt-Anzeige).
- **Ende**: „Fertig“ im letzten Schritt setzt `mk_tutorial_completed` (Toast). „Überspringen“/`Esc` schließen nur das Fenster. In beiden Fällen bleibt das Spiel auf der Karte spielbar.
- **Neu starten**: Taste `T`, ⋯ → „Kapitel 1: Grundlagen“ (`#new-game-btn`) oder „Tutorial neu starten“ in der Hilfe (`#help-start-tutorial`) rufen `game.showTutorial()` auf, das ein frisches Tutorial-Spiel aufbaut.

## Hilfe-Modal

- **Öffnen**: Header-Button `#help-btn` (❓) oder Taste `H`. Modal `#help-modal` wird per Klasse `active` gezeigt (`css/modals.css`).
- **5 Tabs** (`data-tab`): Grundlagen, Karten, Bewegung, Kampf, Terrain (Ebene, Wald, Hügel: die Felder der Tutorial-Karte). Umschalten in `UI.setupHelpSystem`.
- **Schließen**: ×-Button (`#help-close`), Klick auf den Backdrop oder `Esc`.

## Tooltips

- `TooltipManager` (`js/ui/TooltipManager.ts`): Karten-, Feind- und Stat-Tooltips bei Hover, Tastatur-Fokus und Touch-Long-Press.
- Per Einstellung „Tooltips anzeigen“ abschaltbar (Regression: `tests/e2e/settings_apply.spec.js`).

## Dateien

| Datei | Rolle |
|---|---|
| `index.html` | `#help-btn`, `#help-modal` mit den 5 Tabs (`data-help`), `#help-start-tutorial`, `#new-game-btn` |
| `js/ui.ts` | `setupHelpSystem()` (Öffnen/Schließen/Tabs/Tutorial-Neustart) |
| `js/game.ts` | `startNewGame()` (Tutorial-Spiel aufbauen, Schritte starten), `showTutorial()` |
| `js/tutorialManager.ts` | Ablauf (Prüfen alle 300 ms, Fokus), Overlay-Erzeugung, Navigation |
| `js/tutorial/tutorialSteps.ts` | Die 14 Schritte von Kapitel 1 mit `doneWhen` und `focus` |
| `js/tutorial/woundSteps.ts` | Die 9 Schritte von Kapitel 2 |
| `js/tutorial/rangedSteps.ts` | Die 8 Schritte von Kapitel 3 |
| `js/tutorial/chapters.ts` | Je Kapitel Karte, Ork, Hand, Ziehungen, Würfel, Schritte |
| `js/tutorial/tutorialSetup.ts` | Baut das Spiel des Kapitels auf |
| `js/scenarios/Tutorial.ts` | Die festen Karten |
| `js/game/InputController.ts` | Tasten `H` (Hilfe) und `T` (Tutorial neu starten) |
| `css/tutorial.css` | Tutorial-Overlay/Box |

## Tests

- `tests/e2e/tutorial_playthrough.spec.js` — das ganze Tutorial mit echten Eingaben (Kartenklicks, Rechtsklick seitlich, Feldklicks, Kampfknöpfe) bis zum Ende, danach `T` für den Neustart.
- `tests/e2e/tutorial_hex_highlight.spec.js` — im Laufschritt leuchtet nur der Hügel im Tutorial-Kanal, danach ist der Kanal leer.
- `tests/e2e/chapter_wounds.spec.js` — Kapitel 2 mit echten Klicks, Desktop und Handy; `tests/chapterWounds.test.js` prüft die Zahlen gegen die Spielregeln.
- `tests/tutorialManager.test.js` — Ablauf, Fokus, Überspringen/Abschluss und der Aufbau des Tutorial-Spiels.
- `tests/e2e/shortcut_sweep.spec.js` — echte Tasten `H` und `T`.
