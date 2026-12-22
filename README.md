# Mage Knight – Tutorial

[![Build Status](https://img.shields.io/github/actions/workflow/status/bumblei3/mageknight/ci.yml?branch=master&label=build&logo=github)](https://github.com/bumblei3/mageknight/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/codecov/c/github/bumblei3/mageknight?logo=codecov)](https://codecov.io/gh/bumblei3/mageknight)

Ein kleines, geführtes Tutorial für die Grundregeln des Brettspiels Mage Knight im Browser: In zwei Zügen lernst du Karten spielen, seitlich spielen, laufen, blocken und angreifen. Kein offizielles Produkt, nicht mit WizKids verbunden. Mit KI-Hilfe entwickelt.

**[👉 Im Browser spielen](https://bumblei3.github.io/mageknight/)**

## 🎮 Was du lernst

Das Spiel besteht aus drei kurzen Kapiteln mit fester Karte, deinem Helden Goldyx und je einem Ork. Kapitel 1 zeigt die Grundregeln, Kapitel 2 („Wunden und Heilen“) einen Kampf, in dem du Schaden nimmst und dich danach heilst. Kapitel 3 („Fernkampf“) besiegt einen Gegner, bevor er zuschlägt. Im freien Spiel besiegst du ohne Anleitung drei Orks in möglichst wenigen Zügen. Das Tutorial zeigt bei jedem Schritt, was zu klicken ist, und geht von selbst weiter, sobald du es getan hast.

1. **Karten spielen**: Marsch gibt 2 Bewegungspunkte.
2. **Seitlich spielen**: Jede Karte gibt seitlich gespielt +1 (Rechtsklick), hier +1 Bewegung für den Hügel (kostet 3).
3. **Laufen**: auf den leuchtenden Hügel klicken.
4. **Zug beenden**: Übrige Karten bleiben auf der Hand, du ziehst bis 5 nach.
5. **Kampf**: Das Feld des Orks betreten. Erst blocken (Entschlossenheit gegen Angriff 2), dann angreifen (Wut +2 und eine Karte seitlich gegen Rüstung 3).
6. **Ausblick**: stark spielen (Shift+Klick, kostet Mana aus der Quelle).

Danach kannst du auf der Karte frei weiterspielen. Mit Taste `T` oder ⋯ → „Kapitel 1: Grundlagen“ beginnst du von vorn; Kapitel 2, Kapitel 3 und das freie Spiel startest du im ersten Tutorial-Fenster, im ⋯-Menü oder in der Hilfe.

## 🕹️ Steuerung

- **Maus**: Karte anklicken = Basis-Effekt, Shift+Klick = stark (mit Mana), Rechtsklick = seitlich (+1); Feld anklicken zum Laufen; Aktionsleiste für Kampfphasen und Zugende
- **Tastatur**: `1`–`5` Karte spielen · `Space` Kampfphase vorrücken / Zug beenden · `Enter` Bewegung bestätigen · `Esc` Tutorial-Fenster schließen bzw. Bewegung abbrechen · `M` Mana-Panel · `H` Hilfe · `T` Tutorial neu starten · `?` Tastaturübersicht · `Strg+Z` / `Strg+Y` Rückgängig/Wiederholen
- **Touch**: Tippen spielt Karten; langes Tippen öffnet die Karten-Vorschau mit der Seitwärts-Option

## 🛠️ Technik

- `js/game.ts`: Spielablauf; `startNewGame()` baut das Tutorial-Spiel auf
- `js/scenarios/Tutorial.ts`: die festen Karten der Kapitel
- `js/tutorial/chapters.ts`: je Kapitel Karte, Ork, Hand, Ziehreihenfolge, Würfel und Schritte
- `js/scenarios/FreeGame.ts`, `js/game/FreeGame.ts`: Karte, Orks und Kartenstapel des freien Spiels; Start- und Endfenster, Bestwert
- `js/tutorial/tutorialSetup.ts`: baut das Spiel des Kapitels auf
- `js/tutorial/tutorialSteps.ts` (Kapitel 1), `js/tutorial/woundSteps.ts` (Kapitel 2): die Schritte mit `doneWhen` (wann es weitergeht) und `focus` (was leuchtet)
- `js/tutorialManager.ts`: Tutorial-Fenster, Prüfung alle 300 ms, Hervorhebung
- `js/hero.ts`, `js/card/`, `js/mana.ts`, `js/combat.ts`, `js/combat/`, `js/game/`: Spielregeln (Karten, Mana, Bewegung, Kampf, Rückgängig)
- `js/hexgrid.ts`, `js/hexgrid/`: Hex-Feld mit axialen Koordinaten, Canvas-Rendering
- `js/ui.ts`, `js/ui/`: Oberfläche (Hand, Aktionsleiste, Kampf-Panel, Tooltips, Hilfe, Einstellungen)

Stack: TypeScript, Canvas, Vite, Vitest, Playwright.

## 🧪 Testing

Unit- und Integrationstests mit Vitest (jsdom, V8-Coverage über den ganzen Spielcode; sinkt sie unter die Grenzwerte in `vitest.config.js`, schlägt die CI fehl) und Playwright-E2E-Specs mit echten Klicks gegen das laufende Spiel; `tests/e2e/tutorial_playthrough.spec.js` spielt Kapitel 1 durch, `tests/e2e/chapter_wounds.spec.js` Kapitel 2 (Desktop und Handy).

```bash
npm run dev            # Dev-Server (Vite)
npm test               # Unit-Tests
npm run test:coverage  # mit Coverage
npm run test:e2e       # E2E (Playwright), in der CI auf vier Maschinen verteilt
npm run lint           # Linting
npm run typecheck      # Typecheck
npm run build          # Production Build
```

## 📜 Lizenz

Fan-Projekt basierend auf dem Brettspiel Mage Knight von WizKids, nur für Lern- und Demonstrationszwecke.

## 🙏 Credits

- Original-Brettspiel Mage Knight: Vlaada Chvátil, WizKids
