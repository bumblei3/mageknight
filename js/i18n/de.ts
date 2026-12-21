/**
 * German (de) Translation File for Mage Knight
 */

const de = {
    // Game Core
    game: {
        title: 'Mage Knight',
        welcome: 'Willkommen bei Mage Knight!',
        day: 'Tag',
        night: 'Nacht',
        victory: 'Sieg!',
        endTurnCombatBlocked: 'Beende erst den Kampf, bevor du den Zug beenden kannst!',
        turnEnded: 'Zug {number} beendet',
        cardsDrawn: '{count} Karte(n) gezogen',
        manaRecharged: 'Mana-Quelle aufgefrischt',
        timeAdvanced: 'Tageszeit wechselt zu {time}',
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
            round: 'Runde',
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
            ranged: 'Fernkampf: Fern-/Belagerungskarten oder Phase überspringen',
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
            siteHere: 'Du stehst an einem Ort — noch besuchen?',
            moveCards: 'Bewegungskarten noch auf der Hand'
        },
        cardReasons: {
            wound: 'Wunde — blockiert diesen Handslot',
            wrongPhaseBlock: 'Jetzt Block-Phase — diese Karte blockt nicht',
            wrongPhaseAttack: 'Jetzt Angriff-Phase — diese Karte greift nicht an',
            wrongPhaseRanged: 'Jetzt Fernkampf — keine Fern-/Belagerungskarte',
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
            armor: {
                title: 'Rüstung',
                desc: 'Reduziert den Schaden, den du im Kampf erleidest.'
            },
            handLimit: {
                title: 'Handlimit',
                desc: 'Die maximale Anzahl an Karten, die du am Ende deines Zuges auf der Hand haben darfst.'
            },
            wounds: {
                title: 'Verletzungen',
                desc: 'Verletzungen blockieren deine Hand. Raste oder heile dich, um sie loszuwerden.'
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
            reset: 'Zurücksetzen'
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
        woundsReceived: '{amount} Verletzungen erhalten!',
        enemiesDefeated: '{count} Feinde besiegt!',
        attackWeak: 'Angriff zu schwach für normale Feinde ({attack} vs {armor})',
        assignDamage: 'Der Feind trifft: nimm den Schaden als Wunden.',
        damageSkipped: 'Kein Schaden zuzuweisen.',
        attackSuccess: 'Angriff erfolgreich!',
        cardPlayed: 'Karte gespielt: {card}',
        wrongPhaseCard: '{card} wirkt in dieser Kampfphase nicht — Karte bleibt auf der Hand. Rechtsklick: seitlich spielen.',
        sidewaysWrongPhase: 'Seitlich ist in dieser Phase nur {expected} möglich — Karte bleibt auf der Hand.',
        sidewaysPlayed: '{card} seitlich gespielt: +1 {effect}',
        message: 'Kampf gegen {count} Feinde!',
        combatEnded: 'Kampf beendet',
        uiActions: {
            endRanged: 'Fernkampf beenden',
            endBlock: 'Block beenden',
            acceptDamage: 'Schaden akzeptieren (Rest auf Held)',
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
            siege: 'Belagerung',
            woundsExpected: 'Wunden erwartet',
            noDamage: 'Kein Schaden erwartet',
            defeatable: 'Besiegbar',
            notEnoughAttack: 'Noch nicht genug Angriff für einen Kill',
            blocked: 'GEBLOCKT',
            attack: 'Angriff'
        },
    },
    // Cards
    cards: {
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
        preview: {
            strongLabel: 'Stark (1 Mana)',
            playBasic: 'Basis spielen',
            playStrong: 'Stark spielen',
            close: 'Schließen',
            needMana: 'Stark spielen braucht 1 Mana der Farbe {color}: Nimm zuerst einen passenden Würfel aus der Mana-Quelle.'
        },
        sidewaysModal: {
            title: 'Karte seitlich spielen',
            subtitle: 'Wähle einen Effekt (+1)',
            cancel: 'Abbrechen'
        }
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
                desc: 'Joker! Kann als jede Farbe (außer Schwarz) verwendet werden. Nur tagsüber.'
            },
            black: {
                title: 'Schwarzes Mana',
                desc: 'Mächtiges, aber gefährliches Mana. Verstärkt dunkle Zauber. Nur nachts.'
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
            cost: '2'
        },
        forest: {
            name: 'Wald',
            desc: 'Dichter Wald. Erschwert die Bewegung.',
            cost: '3'
        },
        hills: {
            name: 'Hügel',
            desc: 'Hügeliges Gelände. Bietet gute Übersicht.',
            cost: '3'
        },
        mountains: {
            name: 'Berge',
            desc: 'Hohe Berge. Nur schwer passierbar.',
            cost: '5'
        },
        desert: {
            name: 'Wüste',
            desc: 'Trockene Wüste. Tagsüber sehr anstrengend.',
            cost: '5'
        },
        wasteland: {
            name: 'Ödland',
            desc: 'Verfluchtes Ödland. Gefährliches Terrain.',
            cost: '4'
        },
        water: {
            name: 'Wasser',
            desc: 'Tiefes Wasser. Ohne Boot oder Magie unpassierbar.',
            cost: '∞'
        },
        unknown: {
            name: 'Unbekannt',
            desc: 'Unbekanntes Terrain.',
            cost: '?'
        }
    },
    // Sites
    sites: {
        village: 'Dorf',
        keep: 'Festung',
        mageTower: 'Magierturm',
        monastery: 'Kloster',
        dungeon: 'Verlies',
        city: 'Stadt',
        ruin: 'Ruine',
        tomb: 'Grabstätte',
        labyrinth: 'Labyrinth',
        spawningGrounds: 'Brutstätte',
        conquered: 'Erobert',
        visited: 'Besucht',
        actions: {
            heal: 'Heilen',
            recruit: 'Rekrutieren',
            attack: 'Angreifen',
            train: 'Trainieren',
            learn: 'Lernen',
            explore: 'Erkunden'
        }
    },
    // Enemies
    enemies: {
        orc: 'Ork',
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
            desc: 'Verhindert den Angriff des Feindes. Muss gleich oder höher als der Angriffswert sein.'
        },
        wound: {
            name: 'Wunde',
            desc: 'Negative Karte, die die Hand verstopft. Kann nicht gespielt werden (außer zum Rasten).'
        },
        armor: {
            name: 'Rüstung',
            desc: 'Wert, der überwunden werden muss, um Schaden zu nehmen oder den Feind zu besiegen.'
        },
        ranged: {
            name: 'Fernkampf',
            desc: 'Phase vor dem Blocken. Erlaubt Angriffe ohne Gegenwehr, aber viele Feinde sind immun.'
        },
        siege: {
            name: 'Belagerung',
            desc: 'Starker Angriff, der befestigte Feinde ignorieren kann.'
        },
        day: {
            name: 'Tag',
            desc: 'Goldenes Mana ist nutzbar. Bewegungskosten normal.'
        },
        night: {
            name: 'Nacht',
            desc: 'Schwarzes Mana ist nutzbar. Zauberkarten sind stärker. Sichtweite im Dungeon reduziert.'
        }
    },
    // Tutorial
    log: {
        enemyFound: 'Feind gefunden: {name} (Rüstung: {armor}, Angriff: {attack})',
        hexSelected: 'Hex ausgewählt: {q},{r} - {terrain}',
        woundNotPlayable: 'Verletzungen können nicht gespielt werden.',
        cardPlayed: '{name} gespielt: {effect}',
        cardPlayedStrong: '{name} gespielt (Verstärkt): {effect}',
        cardSideways: '{name} seitlich gespielt: {effect}',
        cardKey: 'Karte {key} gespielt (Tastatur)',
        turnEnded: 'Zug beendet.',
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
            text: 'Klicke auf March: +2 Bewegungspunkte.'
        },
        sideways: {
            title: 'Der Trick: seitlich spielen',
            text: 'Der Hügel kostet 3, du hast 2. Seitlich gespielt gibt jede Karte +1: Rechtsklick auf Promise, dann „+1 Bewegung“.'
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
            text: 'Der Ork steht nebenan auf der Ebene (kostet 2). Klicke auf Stamina: +2 Bewegungspunkte.'
        },
        enterFight: {
            title: 'Zum Ork',
            text: 'Klicke auf das Feld des Orks. Wer ein Feld mit Feind betritt, kämpft.'
        },
        block: {
            title: 'Kampf: Blocken',
            text: 'Der Ork greift mit 2 an. Klicke auf Determination (+2 Block), dann auf „Block beenden“.'
        },
        attack: {
            title: 'Kampf: Angreifen',
            text: 'Der Ork hat Rüstung 3. Klicke auf Rage (+2), spiele eine Karte seitlich (+1 Angriff), dann „Angreifen“.',
            notEnough: 'Noch zu wenig Angriff ({have} von {need}). Spiel erst Karten, sonst entkommt der Ork.',
            button: 'Angreifen ({have} von {need})'
        },
        won: {
            title: 'Sieg!',
            text: 'Ork besiegt! Dafür gibt es Ruhm (oben).'
        },
        explore: {
            title: 'Erkunden',
            text: 'Neben dem Ork liegt unbekanntes Land („?“). Klicke auf Swiftness (+2 Bewegung), dann auf ein leuchtendes „?“-Feld: Erkunden kostet 2 und deckt das Plättchen auf.'
        },
        strong: {
            title: 'Für später: stark spielen',
            text: 'Shift+Klick spielt eine Karte stark (March: 4 statt 2). Das kostet ein Mana in der Kartenfarbe aus der Quelle rechts oben.'
        },
        complete: {
            title: 'Geschafft!',
            text: 'Du kennst die Grundlagen. Spiel frei weiter oder starte mit T von vorn.'
        },
        btn: {
            next: 'Weiter',
            prev: 'Zurück',
            skip: 'Überspringen',
            start: 'Fertig'
        },
        progress: {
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
