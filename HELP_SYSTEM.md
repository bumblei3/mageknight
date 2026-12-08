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

- **11 Schritte** (`TutorialManager.steps` in `js/tutorialManager.ts`), u. a. Willkommen, Held & Stats, Handkarten, Bewegung (erreichbare Hexe werden über den Tutorial-Highlight-Kanal des Renderers markiert), Kampf und Ziel.
- **Overlay**: Wird von `createTutorialUI()` dynamisch erzeugt (`#tutorial-overlay` mit `#tutorial-box`, Spotlight, Schritt-Anzeige) — es gibt **kein** statisches Tutorial-HTML in `index.html` und keine ID `tutorial-overlay-custom` (alter, nie existierender Selektor).
- **Auto-Start**: Nur beim allerersten Start — `startNewGame` plant `tutorial.start()` nach 1,5 s, wenn `!isTestEnvironment && !TutorialManager.hasCompleted()`. Completion-Key im localStorage: **`mk_tutorial_completed`** (nicht `mageKnightTutorialCompleted`, das war ein falscher Key im E2E-Harness).
- **Replay**: Bewusst jederzeit möglich — der Hilfe-Button **und** die Taste `T` (`game.showTutorial()`) resetten das Completed-Flag vor dem Start. (Früher war `T` nach Abschluss ein toter Key, weil `start()` bei gesetztem Flag sofort umkehrte und nur der Hilfe-Button resetete.)
- **Navigation**: Zurück/Weiter/Skip-Buttons (`#tutorial-skip-btn`), Pfeiltasten links/rechts, `Enter` = weiter, `Esc` = überspringen (Skip markiert das Tutorial als abgeschlossen). Bei Abschluss/Skip wird `mk_tutorial_completed=true` gesetzt und das Overlay entfernt (`stop()`/`complete()`).

## Tooltips

- `TooltipManager` (`js/ui/TooltipManager.ts`): Karten-, Feind-, Ort- und Stat-Tooltips bei Hover, Tastatur-Fokus und Touch-Long-Press.
- Per Einstellung „Tooltips anzeigen“ abschaltbar — der Schalter schreibt `tooltipManager.enabled`, gelesen in der zentralen `showTooltip()`-Methode (Regression: `tests/e2e/settings_apply.spec.js`).

## Dateien

| Datei | Rolle |
|---|---|
| `index.html` | `#help-btn`, `#help-modal` mit den 5 Tab-Inhalten, `#help-start-tutorial` |
| `js/ui.ts` | `setupHelpSystem()` (Öffnen/Schließen/Tabs/Tutorial-Start) |
| `js/game.ts` | `showTutorial()` (Reset + Start), Auto-Start im `startNewGame` |
| `js/tutorialManager.ts` | Schritte, Overlay-Erzeugung (`createTutorialUI`), Navigation, Completion-Key |
| `js/game/InputController.ts` | Tasten `H` (Hilfe-Button-Klick) und `T` (Tutorial) |
| `css/modals.css` | Modal-Basisstyles |
| `css/tutorial.css` | Tutorial-Overlay/Box |
| `css/mobile.css` | Scrollbare Hilfe-Tabs auf kleinen Bildschirmen |

## Tests

- `tests/e2e/shortcut_sweep.spec.js` — echte Tasten `H` (Hilfe-Modal sichtbar) und `T` (Tutorial aktiv + Overlay sichtbar, auch nach gesetztem Completed-Flag).
- `tests/e2e/tutorial_hex_highlight.spec.js` — Tutorial per Hilfe-Button mit echten Klicks; erreichbare Hexe im Tutorial-Kanal markiert, Gameplay-Highlights unverändert.
- `tests/e2e/settings_apply.spec.js` — Tooltip-Schalter grenzt `tooltipManager.enabled` real aus (Hover-Test).
- `tests/e2e/modal_active_visibility.spec.js` — `.modal.active` wird tatsächlich angezeigt (Hilfe war historisch ein toter Button, weil nur `.show` `display:flex` bekam).
