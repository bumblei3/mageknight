/**
 * German (de) Translation File for Mage Knight
 */

const de = {
    // Game Core
    game: {
        title: 'Mage Knight',
        welcome: 'Willkommen bei Mage Knight!',
        victory: 'Sieg!',
        endTurnCombatBlocked: 'Beende erst den Kampf, bevor du den Zug beenden kannst!',
        turnEnded: 'Zug {number} beendet',
        cardsDrawn: '{count} Karte(n) gezogen',
        manaRecharged: 'Mana-Quelle aufgefrischt',
        nextTurn: 'Nächster Zug!'
    },
    // UI Elements
    ui: {
        buttons: {
            endTurn: 'Zug beenden',
            heal: 'Heilen'
        },
        labels: {
            fame: 'Ruhm',
            reputation: 'Ansehen',
            armor: 'Rüstung',
            movement: 'Bewegung',
            wounds: 'Wunden',
            handLimit: 'Handlimit',
            turn: 'Zug',
            hero: 'Held',
            manaSource: 'Mana-Quelle',
            log: 'Protokoll',
        },
        actions: {
            confirmMove: 'Bewegung bestätigen',
            cancelMove: 'Abbrechen',
            skipRanged: 'Fernkampf überspringen',
            skipBlock: 'Block beenden',
            attack: 'Angreifen',
            endCombat: 'Kampf beenden'
        },
        coach: {
            movement: 'Bewegung: klicke ein erreichbares Hex ({points} MP) · Zahl = Kosten',
            movementCombat: 'Bewegung ({points} MP) — rote Hexes: Kampf gegen {enemy}',
            enemyFallback: 'Feind',
            ranged: 'Fernkampf: Fernkampfkarten oder Phase überspringen',
            block: 'Block: spiele Block-Karten (hervorgehoben), dann Block beenden',
            blockProgress: 'Block {have}/{need}{outcome}',
            blockSafe: ' · sicher',
            blockWounds: ' · sonst {wounds} Wunden',
            damage: 'Schaden wird verrechnet…',
            attackProgress: 'Angriff {attack} — spiele Angriffskarten, dann ausführen',
            attackCanDefeat: 'Angriff {attack} — besiegbar: {names}',
            combatEnd: 'Kampf vorbei — beenden',
            combat: 'Kampf läuft',
            heal: 'Heilung bereit — nutze „Heilen“',
            hasMp: '{points} MP — klicke ein erreichbares Hex · Zahl = Kosten',
            playCards: 'Spiele Karten: 🟢 Bewegung · 🔴 Angriff · 🔵 Block · Rechtsklick = seitlich',
            endTurn: 'Keine Züge mehr? Zug beenden für neue Karten',
            clickHint: 'Klicken zum Hervorheben / Ausführen'
        },
        endTurn: {
            confirmTitle: 'Zug beenden?',
            confirmFooter: 'Trotzdem beenden?',
            hintTitle: '💡 Bevor du den Zug beendest…',
            dismiss: 'Verstecken',
            mpLeft: 'Noch {points} Bewegungspunkte übrig',
            healAvailable: 'Heilung verfügbar — Wunden könnten geheilt werden',
            moveCards: 'Bewegungskarten noch auf der Hand'
        },
        cardReasons: {
            wound: 'Wunde — blockiert diesen Handslot',
            wrongPhaseBlock: 'Jetzt Block-Phase — diese Karte blockt nicht',
            wrongPhaseAttack: 'Jetzt Angriff-Phase — diese Karte greift nicht an',
            wrongPhaseRanged: 'Jetzt Fernkampf — keine Fernkampfkarte',
            recommendedBlock: 'Empfohlen: Block',
            recommendedAttack: 'Empfohlen: Angriff',
            recommendedMove: 'Empfohlen: Bewegung',
            recommendedRanged: 'Empfohlen: Fernkampf'
        },
        hints: {
            end: '🏁 Kampf endet',
            movement: '👣 {points} Punkte - Klicke auf ein Feld',
            exploration: '🎴 Spiele Karten oder bewege dich (1-5)',
            rangedHint: 'Hervorgehobene Karten = Fernkampf · Space = überspringen',
            blockHint: 'Hervorgehobene Karten = Block · dann „Block beenden“',
            attackHint: 'Hervorgehobene Karten = Angriff · Space = ausführen',
            cardPlayHint: 'Linksklick = Basis, Shift+Klick = Stark (+Mana)',
            shortcut: 'Tastenkürzel',
            damage: 'Nimm den Schaden als Wunden',
            attack: 'Angriffskarten sind hervorgehoben · Space = ausführen',
            block: 'Blockkarten sind hervorgehoben · dann „Block beenden“'
        },
        phases: {
            exploration: 'Dein Zug',
            combat: 'Kampf',
            ranged: 'Fernkampf',
            block: 'Blocken',
            attack: 'Angreifen',
            damage: 'Schadensphase',
        },
        tooltips: {
            movement: {
                title: 'Bewegungspunkte',
                desc: 'Verfügbare Bewegungspunkte für diesen Zug. Verschiedene Gelände kosten unterschiedlich viel.'
            },
            armor: {
                title: 'Rüstung',
                desc: 'Reduziert den Schaden, den du im Kampf erleidest.'
            },
            handLimit: {
                title: 'Handlimit',
                desc: 'Die maximale Anzahl an Karten, die du am Ende deines Zuges auf der Hand haben darfst.'
            },
            wounds: {
                title: 'Wunden',
                desc: 'Wunden blockieren deine Hand. Raste oder heile dich, um sie loszuwerden.'
            },
            fame: {
                title: 'Ruhm',
                desc: 'Erfahrungspunkte. Sammle Ruhm durch Kämpfe und Erkundung, um im Level aufzusteigen.'
            },
            reputation: {
                title: 'Ansehen',
                desc: 'Beeinflusst Interaktionen in Dörfern und Klöstern. Hohes Ansehen macht Rekrutierung günstiger.'
            },
            phase: {
                title: 'Aktuelle Phase',
                desc: 'Zeigt an, was du gerade tun kannst. Beachte den Hinweis darunter.'
            }
        },
        settings: {
            shortcuts: 'Tastaturkürzel',
            reset: 'Zurücksetzen',
            resetConfirm: 'Wirklich alle Kürzel zurücksetzen?',
            pressKey: 'Taste drücken …',
            actions: {
                END_TURN: 'Zug beenden',
                TUTORIAL: 'Tutorial',
                HELP: 'Hilfe',
                CANCEL: 'Abbrechen',
                MANA_PANEL: 'Mana anzeigen'
            }
        }
    },
    // Combat
    combat: {
        phaseRanged: 'Fernkampf-Phase',
        defeatedInCombat: '{enemy} im {type} besiegt!',
        rangedWeak: 'Fernkampf zu schwach ({attack} vs {armor})',
        blockStarted: 'Block-Phase begonnen.',
        totalDamage: 'Gesamtschaden: {amount}',
        alreadyBlocked: 'Feind bereits geblockt',
        blockSuccess: '{enemy} erfolgreich geblockt!',
        blockWeak: 'Block zu schwach ({attack} vs {armor})',
        woundsReceived: '{amount} Wunden erhalten!',
        enemiesDefeated: '{count} Feinde besiegt!',
        attackWeak: 'Angriff zu schwach für normale Feinde ({attack} vs {armor})',
        assignDamage: 'Der Feind trifft: nimm den Schaden als Wunden.',
        damageSkipped: 'Kein Schaden zuzuweisen.',
        attackSuccess: 'Angriff erfolgreich!',
        cardPlayed: 'Karte gespielt: {card}',
        wrongPhaseCard: '{card} wirkt in dieser Kampfphase nicht — Karte bleibt auf der Hand. Rechtsklick: seitlich spielen.',
        sidewaysWrongPhase: 'Seitlich ist in dieser Phase nur {expected} möglich — Karte bleibt auf der Hand.',
        sidewaysNotNow: 'Seitlich geht im Fernkampf nicht — Karte bleibt auf der Hand.',
        sidewaysPlayed: '{card} seitlich gespielt: +1 {effect}',
        message: 'Kampf gegen {count} Feinde!',
        combatEnded: 'Kampf beendet',
        uiActions: {
            endRanged: 'Fernkampf beenden',
            shoot: 'Schießen',
            endBlock: 'Block beenden',
            acceptDamage: 'Schaden nehmen',
            executeAttack: 'Angreifen',
            endCombat: 'Kampf beenden'
        },
        fightAgainst: 'Kampf gegen {enemy}!',
        victoryOver: 'Sieg über {enemy}!',
        fameReward: '+{amount} Ruhm für den Sieg.',
        defeatAgainst: 'Niederlage gegen {enemy}.',
        retreatFrom: 'Rückzug aus dem Kampf gegen {enemy}.',
        autoSkipRanged: 'Keine Fernkampf-Karten — Phase übersprungen',
        ui: {
            totalBlock: 'Block',
            totalAttack: 'Angriff',
            ranged: 'Fernkampf',
            woundsExpected: 'Wunden erwartet',
            noDamage: 'Kein Schaden erwartet',
            defeatable: 'Besiegbar',
            notEnoughAttack: 'Noch nicht genug Angriff für einen Kill',
            blocked: 'GEBLOCKT',
            attack: 'Angriff'
        },
    },
    // Cards
    crash: {
        toast: 'Ein Fehler ist aufgetreten. Details stehen in der Konsole.',
        log: 'Fehler: {message}',
        noStack: 'Kein Stack Trace',
        title: 'Ein unerwarteter Fehler ist aufgetreten',
        text: 'Das Spiel konnte nicht fortgesetzt werden.',
        unknown: 'Unbekannter Fehler',
        showStack: 'Stack Trace anzeigen',
        reload: 'Seite neu laden (empfohlen)',
        continue: 'Weiterspielen (Spielstand behalten)',
        copy: 'Fehlerbericht kopieren',
        resumed: 'Du kannst weiterspielen.',
        copied: 'Fehlerbericht in die Zwischenablage kopiert',
        copyPrompt: 'Fehlerbericht (Strg+C zum Kopieren):'
    },
    free: {
        introTitle: 'Freies Spiel',
        intro: 'Besiege alle drei Orks in möglichst wenigen Zügen. Wen du wann und wie angreifst, entscheidest du. Fahre mit der Maus über einen Ork, um seine Werte zu sehen.',
        rules: 'Pro Zug darfst du einen Würfel aus der Mana-Quelle nehmen. Schaffst du einen Ork nicht, ziehst du dich zurück. Mit 5 Wunden hast du verloren.',
        best: 'Dein Bestwert – Züge: {turns}, Wunden: {wounds}.',
        go: 'Los geht\'s',
        wonTitle: 'Gewonnen!',
        won: 'Alle drei Orks besiegt. Züge: {turns}, Wunden: {wounds}.',
        record: 'Das ist dein neuer Bestwert!',
        lostTitle: 'Verloren',
        lost: 'Du hast {count} Wunden. Heile dich früher oder besiege starke Orks aus der Ferne.',
        again: 'Noch einmal',
        lookAround: 'Karte ansehen',
        oneDie: 'Pro Zug nur ein Würfel aus der Mana-Quelle.',
        objective: 'Ziel: Besiege alle drei Orks in möglichst wenigen Zügen.'
    },
    page: {
        chapter1: 'Kapitel 1: Grundlagen',
        chapter2: 'Kapitel 2: Wunden und Heilen',
        chapter3: 'Kapitel 3: Fernkampf',
        chapter4: 'Freies Spiel',
        played: 'Gespielt',
        saveSettings: 'Speichern & Schließen',
        undo: 'Rückgängig (Strg+Z)',
        redo: 'Wiederholen (Strg+Y)',
        help: 'Hilfe anzeigen',
        settings: 'Einstellungen',
        more: 'Mehr Optionen',
        restart: 'Tutorial neu starten',
        language: 'Sprache',
        switchLanguage: 'Sprache wechseln',
        shortcuts: 'Tastenkürzel',
        togglePanel: 'Info-Panel umschalten',
        sound: 'Sound ein/aus',
        heroDrawer: '🎴 Held',
        heroDrawerOpen: 'Helden-Panel öffnen',
        logDrawer: '📜 Log',
        logDrawerOpen: 'Log-Panel öffnen',
        actions: 'Verfügbare Aktionen',
        closeLabel: 'Schließen',
        keyCards: 'Karten spielen',
        keySpace: 'Zug beenden',
        keyHelp: 'Hilfe',
        keyMenu: 'Dieses Menü',
        keyEsc: 'Abbrechen',
        settingsTitle: '⚙️ Einstellungen',
        tabGeneral: 'Allgemein',
        tabAudio: 'Audio',
        tabGameplay: 'Spiel',
        soundEffects: 'Soundeffekte',
        volume: 'Lautstärke',
        animSpeed: 'Animationsgeschwindigkeit',
        speedNormal: 'Normal',
        speedFast: 'Schnell',
        speedFaster: 'Sehr schnell',
        speedInstant: 'Sofort',
        showTooltips: 'Tooltips anzeigen',
        clickRanged: 'Klicken für Fernkampf-Angriff',
        clickBlock: 'Klicken zum Blocken',
        enemyLabel: '{name}, Rüstung {armor}, Angriff {attack}',
        pathCost: 'Pfad-Kosten {cost}',
        pathFight: 'Kampf startet hier',
        pathSteps: '{steps} Schritte',
        logAll: 'Alle',
        logCombat: 'Kampf',
        logSuccess: 'Erfolg',
        logError: 'Fehler',
        logWarning: 'Warnung',
        logInfo: 'Info'
    },
    help: {
        title: '🗡️ Mage Knight Hilfe',
        tabs: {
            basics: 'Grundlagen',
            cards: 'Karten',
            movement: 'Bewegung',
            combat: 'Kampf',
            terrain: 'Gelände'
        },
        restart: '🎓 Tutorial neu starten',
        chapter2: '💔 Kapitel 2: Wunden und Heilen',
        chapter3: '🏹 Kapitel 3: Fernkampf',
        chapter4: '⚔️ Freies Spiel',
        close: 'Esc oder ein Klick daneben schließt die Hilfe.'
    },
    cards: {
        types: { action: 'Aktion', wound: 'Wunde' },
        names: {
            rage: 'Wut',
            determination: 'Entschlossenheit',
            swiftness: 'Schnelligkeit',
            march: 'Marsch',
            stamina: 'Ausdauer',
            tranquility: 'Ruhe',
            promise: 'Versprechen',
            bowshot: 'Bogenschuss',
            threaten: 'Drohung',
            crystallize: 'Kristallisieren',
            mana_draw: 'Mana ziehen',
            concentrate: 'Konzentration',
            wound: 'Wunde'
        },
        combatOnly: '{name} gibt Angriff oder Block – das zählt nur im Kampf. Spiel sie im Kampf (oder seitlich für +1 Bewegung).',
        basicEffect: 'Basis-Effekt',
        sideways: 'Seitlich spielen',
        sidewaysHint: '+1 Bewegung/Angriff/Block/Einfluss',
        manaCost: 'Mana-Kosten',
        colors: {
            red: 'Rot',
            blue: 'Blau',
            green: 'Grün',
            white: 'Weiß',
            gold: 'Gold'
        },
        actions: {
            ranged: 'Fernkampf',
            mana: 'Mana-Token',
            crystal: 'Manakristall',
            enhanceNext: 'Bonus auf nächste Karte',
            attack: 'Angriff',
            block: 'Block',
            movement: 'Bewegung',
            influence: 'Einfluss',
            healing: 'Heilung'
        },
        woundHint: 'Blockiert einen Kartenslot',
        sidewaysAction: 'Rechtsklick: Seitlich (+1)',
        none: 'Keine',
        basic: 'Basis',
        strong: 'Stark',
        playModal: {
            title: 'Wirkung wählen',
            free: 'Kostenlos',
            strongCost: '1 Mana {color}'
        },
        preview: {
            strongLabel: 'Stark (1 Mana)',
            playBasic: 'Basis spielen',
            playStrong: 'Stark spielen',
            close: 'Schließen',
            needMana: 'Stark spielen braucht 1 Mana der Farbe {color}: Nimm zuerst einen passenden Würfel aus der Mana-Quelle.'
        },
    },
    // Mana
    mana: {
        armor: 'Rüstung',
        attack: 'Angriff',
        fame: 'Ruhm',
        none: 'Kein Mana',
        collected: 'Gesammelt',
        tooltips: {
            red: {
                title: 'Rotes Mana',
                desc: 'Verstärkt Angriffs- und Feuerzauber.'
            },
            blue: {
                title: 'Blaues Mana',
                desc: 'Verstärkt Eiszauber und Block-Effekte.'
            },
            green: {
                title: 'Grünes Mana',
                desc: 'Verstärkt Bewegungs- und Heilzauber.'
            },
            white: {
                title: 'Weißes Mana',
                desc: 'Verstärkt Einfluss und spirituelle Effekte.'
            },
            gold: {
                title: 'Goldenes Mana',
                desc: 'Joker! Kann als jede Grundfarbe verwendet werden.'
            },
            black: {
                title: 'Schwarzes Mana',
                desc: 'Nur nachts nutzbar. In diesem Tutorial ist immer Tag, daher bleibt der schwarze Würfel gesperrt.'
            },
            default: {
                title: 'Mana',
                desc: 'Magische Energie.'
            }
        }
    },
    // Terrain
    terrain: {
        plains: {
            name: 'Ebenen',
            desc: 'Offenes Grasland. Leicht zu durchqueren.',
        },
        forest: {
            name: 'Wald',
            desc: 'Dichter Wald. Erschwert die Bewegung.',
        },
        hills: {
            name: 'Hügel',
            desc: 'Hügeliges Gelände. Bietet gute Übersicht.',
        },
    },
    // Enemies
    enemies: {
        orc: 'Ork',
        orcChief: 'Ork-Häuptling',
        orcBerserker: 'Ork-Berserker',
        abilities: {
            descriptions: {
                physical: 'Physischer Angriff: Ein Standardangriff ohne besondere elementare Eigenschaften.',
            }
        }
    },
    // Glossary (Game Terms)
    glossary: {
        block: {
            name: 'Block',
            desc: 'Wehrt den Angriff eines Feindes ab. Der Block muss mindestens so hoch sein wie der Angriff.'
        },
        wound: {
            name: 'Wunde',
            desc: 'Negative Karte, die die Hand verstopft. Kann nicht gespielt werden (außer zum Rasten).'
        },
        armor: {
            name: 'Rüstung',
            desc: 'Erreicht dein Angriff die Rüstung eines Feindes, ist er besiegt.'
        },
        ranged: {
            name: 'Fernkampf',
            desc: 'Angriff in der Phase vor dem Blocken. Besiegst du den Feind schon hier, greift er gar nicht erst an.'
        },
    },
    // Tutorial
    log: {
        noHealing: 'Keine Heilungspunkte verfügbar.',
        noWounds: 'Keine Wunden zum Heilen.',
        healed: 'Wunde geheilt!',
        moveConfirmed: 'Bewegung bestätigt.',
        moveCancelled: 'Bewegung abgebrochen.',
        touchOn: 'Touch-Steuerung aktiviert',
        redone: 'Aktion wiederholt.',
        redoneShort: 'Wiederholt',
        turnEnded: 'Zug beendet',
        combatStarted: 'Kampf gegen {enemy} begonnen',
        settingsSaved: 'Einstellungen gespeichert',
        enemyFound: 'Feind gefunden: {name} (Rüstung: {armor}, Angriff: {attack})',
        hexSelected: 'Hex ausgewählt: {q},{r} - {terrain}',
        woundNotPlayable: 'Wunden können nicht gespielt werden.',
        cardPlayed: '{name} gespielt: {effect}',
        cardPlayedStrong: '{name} gespielt (Verstärkt): {effect}',
        cardSideways: '{name} seitlich gespielt: {effect}',
        manaTaken: 'Mana genommen: {color}',
        cardKey: 'Karte {key} gespielt (Tastatur)',
        nothingToUndo: 'Nichts zum Rückgängig machen.',
        undoAcrossFight: 'Kann nicht über Kampf-Grenzen hinweg rückgängig machen.',
        undone: 'Aktion rückgängig gemacht.',
        undoneShort: 'Rückgängig gemacht',
        nothingToRedo: 'Nichts zu wiederholen.',
        redoAcrossFight: 'Kann nicht über Kampf-Grenzen hinweg wiederholen.',
        adjacentOnly: 'Du kannst dich nur auf angrenzende Felder bewegen!',
        notEnoughMovement: 'Nicht genug Bewegungspunkte!'
    },
    move: {
        needMovementShort: 'Dorthin brauchst du {cost} Bewegung.',
        needMovement: 'Dorthin brauchst du {cost} Bewegung. Spiel erst eine Bewegungskarte oder eine Karte seitlich (+1).'
    },
    explore: {
        tooFar: 'Erkunden geht nur von einem Feld direkt daneben.',
        needMove: 'Erkunden kostet {cost} Bewegung.',
        done: 'Neues Land erkundet.'
    },
    tutorial: {
        welcome: {
            title: 'Willkommen bei Mage Knight!',
            text: 'In zwei Zügen lernst du Karten spielen, laufen und kämpfen. Ziel: Besiege den Ork oben rechts.'
        },
        hand: {
            title: 'Deine Karten',
            text: 'Mit Karten läufst, blockst und greifst du an. Grün = Bewegung, Rot = Angriff, Blau = Block.'
        },
        playMarch: {
            title: 'Bewegung holen',
            text: 'Klicke auf Marsch: +2 Bewegungspunkte.'
        },
        sideways: {
            title: 'Der Trick: seitlich spielen',
            text: 'Der Hügel kostet 3, du hast 2. Seitlich gespielt gibt jede Karte +1: Rechtsklick auf Versprechen, dann „+1 Bewegung“.'
        },
        move: {
            title: 'Laufen',
            text: 'Klicke auf den leuchtenden Hügel.'
        },
        endTurn: {
            title: 'Zug beenden',
            text: 'Fertig für diesen Zug. Klicke auf „Zug beenden“, du ziehst wieder bis 5 Karten.'
        },
        playStamina: {
            title: 'Neuer Zug',
            text: 'Der Ork steht nebenan auf der Ebene (kostet 2). Klicke auf Ausdauer: +2 Bewegungspunkte.'
        },
        enterFight: {
            title: 'Zum Ork',
            text: 'Klicke auf das Feld des Orks. Wer ein Feld mit Feind betritt, kämpft.'
        },
        block: {
            title: 'Kampf: Blocken',
            text: 'Der Ork greift mit 2 an. Klicke auf Entschlossenheit (+2 Block), dann auf „Block beenden“.'
        },
        attack: {
            title: 'Kampf: Angreifen',
            text: 'Der Ork hat Rüstung 3. Wut gibt 2 Angriff, stark gespielt 4. Stark kostet ein Mana in der Kartenfarbe: Klicke den roten Würfel in der Mana-Quelle, dann Wut und „Stark“. Danach „Angreifen“.',
            notEnough: 'Noch zu wenig Angriff ({have} von {need}). Spiel erst Karten, sonst entkommt der Ork.',
            button: 'Angreifen ({have} von {need})'
        },
        won: {
            title: 'Sieg!',
            text: 'Ork besiegt! Dafür gibt es Ruhm (oben).'
        },
        explore: {
            title: 'Erkunden',
            text: 'Neben dem Ork liegt unbekanntes Land („?“). Klicke auf Schnelligkeit (+2 Bewegung), dann auf ein leuchtendes „?“-Feld: Erkunden kostet 2 und deckt das Plättchen auf.'
        },
        strong: {
            title: 'Merke: stark spielen',
            text: 'Jede Karte hat eine starke Wirkung (Marsch: 4 statt 2 Bewegung). Sie kostet ein Mana in der Kartenfarbe: ein Würfel aus der Quelle pro Zug. Shift+Klick spielt eine Karte direkt stark.'
        },
        complete: {
            title: 'Geschafft!',
            text: 'Du kennst die Grundlagen. Weiter geht es mit Kapitel 2, oder spiel hier frei weiter.'
        },
        wounds: {
            welcome: {
                title: 'Kapitel 2: Wunden und Heilen',
                text: 'Neben dir steht ein Ork-Häuptling: Angriff 4, Rüstung 4. Diesmal wirst du verletzt, gewinnst trotzdem und heilst dich danach.'
            },
            move: {
                title: 'In den Kampf',
                text: 'Klicke auf Schnelligkeit (+2 Bewegung), dann auf das Feld des Häuptlings.'
            },
            noBlock: {
                title: 'Zu stark zum Blocken',
                text: 'Er greift mit 4 an, Entschlossenheit gibt nur 2 Block. Zu wenig Block hilft gar nicht: ganz oder gar nicht. Klicke auf „Block beenden“.'
            },
            damage: {
                title: 'Schaden nehmen',
                text: 'Schaden geteilt durch deine Rüstung ergibt die Wunden: 4 ÷ 2 = 2. Klicke auf „Schaden nehmen“.'
            },
            hand: {
                title: 'Wunden auf der Hand',
                text: 'Jede Wunde ist eine Karte, die nichts kann und einen Platz auf der Hand belegt. Mit Wunden ziehst du also weniger gute Karten nach.'
            },
            attack: {
                title: 'Trotzdem angreifen',
                text: 'Rüstung 4: Spiel beide Wut-Karten (je +2 Angriff), dann klicke auf „Angreifen“.'
            },
            tranquility: {
                title: 'Heilung holen',
                text: 'Ruhe heilt 1 Wunde, stark gespielt 2. Klicke einen grünen Würfel in der Mana-Quelle, dann Ruhe und „Stark“.'
            },
            heal: {
                title: 'Wunden heilen',
                text: 'Klicke zweimal auf „Heilen“. Jeder Punkt Heilung entfernt eine Wunde.'
            },
            complete: {
                title: 'Kapitel 2 geschafft!',
                text: 'Deine Hand ist wieder frei. Blocken spart Wunden, aber manchmal lohnt es sich, Schaden zu nehmen und später zu heilen.'
            },
            objective: 'Ziel: Besiege den Ork-Häuptling und heile deine Wunden.'
        },
        ranged: {
            welcome: {
                title: 'Kapitel 3: Fernkampf',
                text: 'Neben dir steht ein Berserker: Angriff 6, Rüstung 6. Trifft er dich, sind das 3 Wunden. Also darf er gar nicht erst zuschlagen.'
            },
            card: {
                title: 'Eine neue Karte',
                text: 'Bogenschuss gibt 2 Fernkampf, stark gespielt 4. Du hast zwei davon auf der Hand.'
            },
            move: {
                title: 'In den Kampf',
                text: 'Klicke auf Schnelligkeit (+2 Bewegung), dann auf das Feld des Berserkers.'
            },
            phase: {
                title: 'Fernkampf kommt zuerst',
                text: 'Jeder Kampf beginnt mit dem Fernkampf, erst danach schlägt der Feind zu. Hier zählt nur Fernkampf: Wut hilft jetzt nicht. Erreichst du seine Rüstung, ist er besiegt, bevor er angreift.'
            },
            strong: {
                title: 'Stark schießen',
                text: 'Klicke einen blauen Würfel in der Mana-Quelle, dann Bogenschuss und „Stark“: 4 Fernkampf.'
            },
            second: {
                title: 'Noch ein Schuss',
                text: 'Es fehlen 2. Spiel den zweiten Bogenschuss, dafür reicht „Basis“.'
            },
            shoot: {
                title: 'Schießen',
                text: '6 Fernkampf gegen Rüstung 6: genug. Klicke auf „Schießen“.'
            },
            complete: {
                title: 'Kapitel 3 geschafft!',
                text: 'Besiegt, ohne eine Wunde. Merke dir die Reihenfolge im Kampf: erst Fernkampf, dann Blocken, dann Angriff.'
            },
            notEnough: 'Noch zu wenig Fernkampf ({have} von {need}). Spiel erst Bogenschuss, sonst schlägt der Ork zu.',
            button: 'Fernkampf ({have} von {need})',
            objective: 'Ziel: Besiege den Berserker, bevor er zuschlägt.'
        },
        btn: {
            chapter2: 'Weiter: Wunden und Heilen',
            chapter3: 'Weiter: Fernkampf',
            chapter4: 'Weiter: Freies Spiel',
            next: 'Weiter',
            prev: 'Zurück',
            skip: 'Überspringen',
            start: 'Fertig'
        },
        progress: {
            heal: 'Geheilt: {have} von {need}',
            ranged: 'Fernkampf: {have} von {need}',
            block: 'Block: {have} von {need}',
            attack: 'Angriff: {have} von {need}'
        },
        offTrack: {
            text: 'Das war ein anderer Zug, so geht es nicht weiter. Mach ihn rückgängig und versuch es noch einmal.',
            undo: '↩ Rückgängig'
        },
        lock: {
            readFirst: 'Lies erst den Kasten links und klick auf „Weiter“.',
            play: 'Jetzt ist {name} dran.',
            sideways: 'Jetzt {name} seitlich spielen: Rechtsklick auf die Karte.',
            none: 'Gerade keine Karte – mach, was im Kasten links steht.'
        },
        stuck: {
            text: 'Hier kommst du nicht mehr weiter. Fang das Tutorial einfach noch einmal an.',
            restart: '⟲ Tutorial neu starten'
        },
        hint: {
            doIt: '👉 Mach es im Spiel, das Tutorial geht dann von selbst weiter.'
        },
        objective: 'Ziel: Besiege den Ork. Das Tutorial zeigt dir jeden Schritt.',
        completed: 'Tutorial geschafft! Taste T startet es neu.'
    }
};

export default de;
