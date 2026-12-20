# Mage Knight – inoffizielle Web-Umsetzung

[![Build Status](https://img.shields.io/github/actions/workflow/status/bumblei3/mageknight/ci.yml?branch=master&label=build&logo=github)](https://github.com/bumblei3/mageknight/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/codecov/c/github/bumblei3/mageknight?logo=codecov)](https://codecov.io/gh/bumblei3/mageknight)
![Tests: 3563 passing](https://img.shields.io/badge/tests-3563%20passing-brightgreen)

Inoffizielle, vereinfachte Fan-Umsetzung des Brettspiels Mage Knight für den Browser: Solo-Spiel mit Speicherständen, Artefakten und Volkare als Gegner. Kein offizielles Produkt, nicht mit WizKids verbunden. Mit KI-Hilfe entwickelt.

**[👉 Im Browser spielen](https://bumblei3.github.io/mageknight/)**

- **Speichern & Laden**: Speichere deinen Fortschritt in mehreren Slots (Save während eines Kampfes ist gültig)
- **Artefakte**: 12 Gold-Artefakte zum Ausrüsten — anklicken trägt sie (Passive wirken, solange getragen), im Helden-Panel per „Stark wirken“ verbrauchen oder „Ablegen“ zurücknehmen
- **Volkare-Gegner**: Der feindliche General marschiert jede Runde auf das Portal zu — erreicht er es, ist das Spiel verloren; fängt er dich, kommt es zum Bosskampf

## 🎮 Über das Spiel

Dies ist eine Basis-Version von Mage Knight, implementiert als Web-Anwendung. Das Spiel bietet die Kern-Mechaniken des Originals in vereinfachter Form:

- **Solo-Modus**: Wähle aus 4 Helden (Goldyx, Norowas, Arythea, Tovak) gegen KI-gesteuerte Feinde (Feind-KI nutzt einen Web Worker für die Pfadsuche)
- **7 Szenarien**: z. B. „Freiheit für die Minen“ (2 Minen befreien + 1 Festung erobern), „Nächte der Druiden“, „Dungeon Lords“, Volkare-Szenarien
- **Hex-basiertes Spielfeld**: Entdecke neue Gebiete (Erkunden kostet 2 Bewegungspunkte) und besuche Orte wie Dörfer, Städte, Klöster, Magiertürme, Höhlen und Tempel
- **Kartenbasiertes Gameplay**: Nutze Aktionskarten für Bewegung, Angriff und Verteidigung — dazu Zauber, Einheiten zum Rekrutieren und Skills zum Leveln
- **Taktischer Kampf**: Fernkampf-, Block-, Schadens- und Angriffsphase gegen Feinde mit Fähigkeiten (Resistenzen, Gift, Flink, Befestigt …)
- **Tag/Nacht & Volkare**: Alle 6 Züge wechselt die Tageszeit (Kosten/Vorteile ändern sich); jede Runde marschiert Volkare einen Schritt Richtung Portal
- **Ressourcen-Management**: Verwalte Mana, Ruhm, Ansehen, Einfluss und Verletzungen
- **Speichern & Laden**: Speichere deinen Fortschritt in mehreren Slots
- **Artefakte**: 12 Gold-Artefakte zum Ausrüsten — anklicken trägt sie (Passive wirken, solange getragen), im Helden-Panel per „Stark wirken“ verbrauchen oder „Ablegen“ zurücknehmen
- **3D-Ansicht & Mobil**: Optionaler 3D-Modus (Taste `V`) und spielbares Touch-Layout auf kleinen Bildschirmen

## 🚀 Spielstart

1. Öffne `index.html` in einem modernen Webbrowser (oder starte den Dev-Server, siehe unten)
2. Das Spiel startet automatisch
3. Wähle ein Szenario und einen Helden — du beginnst mit Karten bis zum Handlimit des Helden (i. d. R. 5) auf dem Startfeld

## 📚 Dokumentation & Updates

### Aktuelle Updates
- **[Graphics Upgrade](GRAPHICS_UPGRADE.md)**: Details zum neuen Premium-Look, 3D-Effekten und Animationen.
- **[UI Improvements](UI_IMPROVEMENTS.md)**: Keyboard Shortcuts, neue Indikatoren und UX-Verbesserungen.

### Regeln & Entwicklung
- **[Regeln & Status](rules.md)**: Detaillierte Übersicht der implementierten Regeln, Feindfähigkeiten und fehlenden Features.
- **[Test Guide](TEST_WRITING_GUIDE.md)**: Anleitung zum Schreiben von Tests für dieses Projekt.
- **[Hilfe System](HELP_SYSTEM.md)**: Dokumentation des Hilfesystems.
- **[Original-Brettspiel-Regeln (Hintergrund)](anleitungen/Mage-Knight.pdf)**: Das vollständige Regelwerk des *Brettspiels* Mage Knight (Regelheft + Szenarioheft). Hinweis: Dies ist das Original-Brettspiel, **keine** Anleitung für diese Web-App — die Web-Version ist eine vereinfachte Solo-Implementierung (siehe oben). Nützlich als Hintergrund für die Spielmechaniken. [Ultimate-Variante](anleitungen/mageknight_ultimate.pdf) enthält zusätzliche Feindplättchen-Eigenschaften.

## 📖 Spielanleitung

### Grundlagen

**Ziel**: Erfülle die Ziele des gewählten Szenarios (z. B. „Freiheit für die Minen“: 2 Minen befreien und 1 Festung erobern). Die konkreten Ziele stehen im Szenario-Auswahlbildschirm und im Spiel-Log.

**Niederlage**: Du verlierst, wenn deine Wunden dein Handlimit füllen (Held fällt im Kampf) — oder wenn Volkare das Portal erreicht. Volkare marschiert jede Runde (alle 6 Züge) einen Schritt Richtung Portal; fängt er dich unterwegs, kommt es zum Bosskampf gegen ihn.

**Dein Held**:
- **Rüstung**: Reduziert erhaltenen Schaden
- **Handlimit**: Maximale Anzahl Karten auf der Hand
- **Verletzungen**: Blockieren Kartenslots

### Spielablauf

1. **Karten spielen**:
   - **Linksklick** auf Karte: Spielt die Basis-Wirkung
   - **Rechtsklick** auf Karte: Öffnet Modal für seitliches Spielen (+1 Bewegung/Angriff/Block/Einfluss)

2. **Bewegung**:
   - Spiele Bewegungskarten (grüne Karten)
   - Klicke auf ein hervorgehobenes Hex, um dorthin zu ziehen
   - Unterschiedliche Terrains kosten unterschiedlich viel Bewegungspunkte

3. **Kampf**:
   - Betritt ein Feld mit einem Feind, um den Kampf zu beginnen
   - **Block-Phase**: Spiele Block-Karten (blaue Karten), um Feindangriffe zu blockieren
   - **Schadens-Phase**: Wird Schaden nicht geblockt, teilst du ihn zu — Einheiten können Schaden aufnehmen (Klick auf die Einheit), der Rest trifft den Helden (Rüstung reduziert die Wunden)
   - **Angriffs-Phase**: Spiele Angriffs-Karten (rote Karten), um Feinde zu besiegen
   
4. **Zug beenden**:
   - Klicke auf "Zug beenden"
   - Gespielte Karten gehen auf den Ablagestapel
   - Ziehe neue Karten bis zum Handlimit

### Steuerung

- **Maus**: Karte anklicken = Basis-Effekt, Shift+Klick = Stark (mit Mana), Rechtsklick = Seitlich spielen (+1); Hex anklicken zum Bewegen; Aktionsleiste für Erkunden, Besuchen, Rasten und Zugende
- **Tastatur**: `1`–`5` Karte spielen · `Space` Kampfphase vorrücken / Zug beenden · `Enter` Bewegung bestätigen · `Esc` Bewegung abbrechen · `R` Rasten · `E` Erkunden · `M` Mana-Panel · `H` Hilfe · `T` Tutorial · `V` 3D-Ansicht · `?` Tastaturübersicht · `Strg+S`/`Strg+L` Speichern/Laden · `Strg+Z` / `Strg+Y` Rückgängig/Wiederholen
- **Touch**: Tippen spielt Karten; langes Tippen (halten) öffnet die Karten-Vorschau mit Seitwärts-Option; Seitenleisten öffnen über die Tabs am Bildschirmrand

### Kartentypen

- 🌿 **Grüne Karten**: Bewegung
- ⚔️ **Rote Karten**: Angriff
- 🛡️ **Blaue Karten**: Block/Verteidigung
- 💬 **Weiße Karten**: Einfluss (in Basis-Version eingeschränkt)

### Terraintypen

- 🌾 **Ebenen**: 2 Bewegungspunkte
- 🌲 **Wald**: 3 Bewegungspunkte (Tag), 5 (Nacht)
- ⛰️ **Hügel**: 3 Bewegungspunkte
- 🏔️ **Berge**: 5 Bewegungspunkte
- 🏜️ **Wüste**: 5 Bewegungspunkte (Tag), 3 (Nacht)
- ☠️ **Ödland**: 4 Bewegungspunkte
- 💧 **Wasser**: Unpassierbar

### Feinde

- 🗡️ **Schwächling**: Rüstung 2, Angriff 1
- 👹 **Ork**: Rüstung 3, Angriff 2
- 🛡️ **Wächter**: Rüstung 4, Angriff 3 (befestigt)
- 👻 **Phantom**: Rüstung 2, Angriff 3, **Attentäter** (Schaden muss vom Helden genommen werden)
- 🦇 **Vampir**: Rüstung 4, Angriff 4, **Attentäter**, Vampirismus, Giftig
- 🐲 **Drache**: Rüstung 6, Angriff 5, Brutal, Feuer-Resistenz

*(Siehe [rules.md](rules.md) für Details zu Feindfähigkeiten wie Vampirismus, Flink, etc.)*

### Mana-System

- Klicke auf Mana-Würfel in der Quelle, um sie zu nehmen
- Farben: 🔥 Rot, 💧 Blau, ✨ Weiß, 🌿 Grün, 💰 Gold, 🌑 Schwarz
- **Tag/Nacht-Regel**: Gold-Mana ist ein Wildcard (beliebige Farbe), aber **nur am Tag**. In der Nacht kann Gold-Mana nicht verwendet werden, um andere Farben zu ersetzen.
- Mana wird für starke Kartenwirkungen benötigt.

## 🎯 Tipps & Strategie

1. **Plane voraus**: Überlege, welche Karten du für Bewegung und welche für Kampf brauchst
2. **Vermeide Verletzungen**: Blocke starke Feindangriffe, wenn möglich
3. **Nutze das Terrain**: Manchmal ist der längere Weg über Ebenen besser als der kurze durch Berge
4. **Karten seitlich spielen**: Wenn du nur +1 brauchst, spare die starken Effekte für später
5. **Raste mit Bedacht**: Lege unerwünschte Karten ab, um bessere Karten nachzuziehen
6. **Fehler machen erlaubt**: Nutze Undo (↩️ / Strg+Z) und Redo (↪️ / Strg+Y), um Bewegungs- oder Manafehler zu korrigieren.

## 🛠️ Technische Details

### Architektur

Das Spiel ist modular aufgebaut:

- `js/game.ts` - Haupt-Spiellogik und Controller
- `js/hexgrid.ts` - Hex-Grid-System mit axialen Koordinaten
- `js/hero.ts` - Helden-Klasse mit Stats und Deck-Management
- `js/card.ts` - Kartensystem und Karten-Definitionen
- `js/enemy.ts` - Feind-System
- `js/enemyAI.ts` - KI-gesteuerte Feind-Entscheidungen (Web Worker)
- `js/combat.ts` - Kampf-Mechanik
- `js/mana.ts` - Mana-Quelle und Kristall-Verwaltung
- `js/persistence/SaveManager.ts` - Robustes Speichersystem (Zod Schema + Migration)
- `js/persistence/SaveSchema.ts` - Zod Schemas & Migration für Save/Load
- `js/card/CardFactory.ts` + `js/card/CardDefinitions.ts` - Karten-Definitionen (16 Zauber, 24 Aktionen, 12 Artefakte) und Effekt-Normalisierung
- `js/statistics.ts` - Performance- und Spielstatistiken
- `js/terrain.ts` - Terrain-Definitionen
- `js/ui.ts` (+ `js/ui/`) - UI-Rendering, Modals und Interaktion
- `js/particles.ts` - Partikelsystem
- `js/hero/HeroSkills.ts` - Fähigkeiten-System
- `js/tutorialManager.ts`, `js/tutorial/`, `js/scenarios/Tutorial.ts` - Geführtes Tutorial-Szenario (zwei Züge, ein Kampf; startet beim ersten Besuch, sonst Taste `T` oder Hilfe-Button)
- `js/combat/CombatPredictor.ts` - Kampf-Vorhersage-System
- `js/combat/CombatUnitManager.ts` - Elementare Unit-Angriffe/Blöcke
- `js/game/CombatOrchestrator.ts` - Combat UI Orchestrierung
- `js/game/GameStateManager.ts` - Save/Load State Management
- `js/game/VolkareController.ts` - Volkares Marsch Richtung Portal (Portal-Ankunft = Niederlage, Fang = Bosskampf)
- `js/sites/` - Ortstypen-Handler (Dorf, Stadt, Kloster, Magierturm, Hain, Hort, Verlies …)
- `js/workers/aiWorker.js` - Web Worker für KI-Pfadfindung

### Technologie-Stack

- **HTML5** - Struktur
- **Vanilla CSS** - Styling mit CSS-Variablen
- **JavaScript ES6+** - Spiellogik mit Modulen
- **Canvas API** - Hex-Grid-Rendering
- **Three.js** - 3D-Ansicht (lazy-loaded, ~514KB)
- **TypeScript** - Typsichere Entwicklung
- **Vite** - Build-Tool mit Chunk-Splitting
- **Vitest** - Unit/Integration Tests
- **Playwright** - E2E Tests

## 🧪 Testing

Das Projekt verfügt über eine hochmoderne Test-Suite mit **3563 Tests** (250 Test-Dateien, Vitest + V8-Coverage mit 80%-Gate; inkl. headless jsdom-UI-Tests) plus **63 Playwright-E2E-Specs** (echte Klicks/Touches/Tastatur gegen das laufende Spiel).

```bash
# Dev-Server (Vite)
npm run dev

# Alle Tests ausführen
npm test

# Tests mit Coverage
npm run test:coverage

# E2E Tests
npm run test:e2e

# Linting
npm run lint

# Typecheck
npm run typecheck

# Production Build
npm run build
```

## 📜 Lizenz

Dies ist ein Fan-Projekt basierend auf dem Mage Knight Brettspiel von WizKids.
Nur für Lern- und Demonstrationszwecke.

## 🙏 Credits

- Original Mage Knight Brettspiel: Vlaada Chvátil, WizKids
- Hex-Grid-Mathematik: [Red Blob Games](https://www.redblobgames.com/grids/hexagons/)