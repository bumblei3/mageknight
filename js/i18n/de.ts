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
        nextTurn: 'Nächster Zug!',
        extraTurn: 'Zeitreise: zusätzlicher Zug (noch {left} übrig)'
    },
    // UI Elements
    ui: {
        buttons: {
            endTurn: 'Zug beenden',
            heal: 'Heilen',
            rest: 'Rasten'
        },
        labels: {
            fame: 'Ruhm',
            reputation: 'Ansehen',
            armor: 'Rüstung',
            movement: 'Bewegung',
            wounds: 'Wunden',
            handLimit: 'Handlimit',
            units: 'Einheiten',
            skills: 'Fähigkeiten',
            round: 'Runde',
            hero: 'Held',
            manaSource: 'Mana-Quelle',
            log: 'Protokoll',
            ready: 'Bereit',
            exhausted: 'Erschöpft',
            noUnits: 'Keine Einheiten',
            noSkills: 'Keine Skills'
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
            combatStarts: 'Kampf gegen {enemy}!',
            enemyFallback: 'Feind',
            ranged: 'Fernkampf: Fern-/Belagerungskarten oder Phase überspringen',
            rangedFortified: 'Fernkampf: 🏰 Befestigt braucht Belagerung — sonst Phase überspringen',
            block: 'Block: spiele Block-Karten (hervorgehoben), dann Block beenden',
            blockProgress: 'Block {have}/{need}{swift}{outcome}',
            blockSafe: ' · sicher',
            blockWounds: ' · sonst {wounds} Wunden',
            swiftNote: ' · 💨 2× Block',
            damage: 'Schaden wird verrechnet…',
            attackProgress: 'Angriff {attack} — spiele Angriffskarten, dann ausführen',
            attackCanDefeat: 'Angriff {attack} — besiegbar: {names}',
            combatEnd: 'Kampf vorbei — beenden',
            combat: 'Kampf läuft',
            heal: 'Heilung bereit — nutze „Heilen“',
            hasMp: '{points} MP — klicke ein erreichbares Hex · Zahl = Kosten',
            playCards: 'Spiele Karten: 🟢 Bewegung · 🔴 Angriff · 🔵 Block · Rechtsklick = seitlich',
            rest: 'Wunden? Rasten heilt und erneuert die Hand',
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
            damage: 'Ziehe Schaden auf Einheiten oder nimm Wunden',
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
            phase1: 'Phase 1',
            phase2: 'Phase 2',
            phase3: 'Phase 3',
            phase4: 'Phase 4',
            enraged: 'Wütend'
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
        summoning: '{summoner} beschwört {summoned}!',
        phaseRanged: 'Fernkampf-Phase',
        rangedAttack: '{enemy} erleidet {amount} Fernkampf-Schaden! ({current}/{max} HP)',
        bossDefeated: '🏆 {enemy} im Fernkampf besiegt! +{amount} Ruhm!',
        defeatedInCombat: '{enemy} im {type} besiegt!',
        fortifiedImmunity: '{enemy} ist befestigt und kann nur mit Belagerung angegriffen werden!',
        rangedWeak: 'Fernkampf zu schwach ({attack} vs {armor})',
        blockStarted: 'Block-Phase begonnen.',
        totalDamage: 'Gesamtschaden: {amount}',
        alreadyBlocked: 'Feind bereits geblockt',
        blockSuccess: '{enemy} erfolgreich geblockt! {note}',
        blockWeak: 'Block zu schwach ({attack} vs {armor}){note}',
        woundsReceived: '{amount} Verletzungen erhalten!',
        unitNotReady: 'Einheit nicht bereit',
        unitAlreadyActivated: 'Einheit bereits aktiviert',
        unitActivated: '{unit} aktiviert: {applied}',
        enemiesDefeated: '{count} Feinde besiegt!',
        vampiricHeal: '🩸 Vampirismus: {amount} Wunde(n) geheilt!',
        painWeave: '🕸️ Schmerzgewebe: +{amount} Angriff durch deine Wunden.',
        chaosEmbrace: '🌀 Umarmung des Chaos: {amount} Wunde(n) weniger erlitten.',
        tacticalRead: '📖 Taktische Lesart: {info}',
        enemiesDestroyed: '{count} Feind(e) vernichtet!',
        destroyBossImmune: '{enemy} ist ein Boss und kann nicht vernichtet werden — die Karte verpufft.',
        attackWeak: 'Angriff zu schwach für normale Feinde ({attack} vs {armor})',
        bossDamaged: '{enemy} erleidet {amount} Schaden! ({current}/{max} HP)',
        bossDefeatedAttack: '🏆 {enemy} wurde besiegt! +{amount} Ruhm!',
        critHit: '💥 KRITISCHER TREFFER!',
        heroStatusDamage: 'Held erleidet {amount} Schaden durch Statuseffekte!',
        enemyStatusDamage: '{enemy} erleidet {amount} Schaden!',
        paralyzeEffect: 'Versteinerung! Der Held muss alle Nicht-Wunden-Karten abwerfen.',
        assassinateRestriction: '{enemy} ist ein Attentäter! Schaden kann nicht auf Einheiten zugewiesen werden.',
        phaseDamageOnly: 'Schadenszuweisung ist nur in der Schadensphase möglich.',
        assignDamage: 'Weise den Schaden des Feindes einer Einheit oder dem Helden zu.',
        noEnemyToAssign: 'Kein Feind, dem Schaden zugewiesen werden kann.',
        alreadyAssigned: 'Diesem Feind wurde der Schaden bereits zugewiesen.',
        damageSkipped: 'Kein Schaden zuzuweisen.',
        damageAssignedTo: '{unit} übernimmt den Schaden von {enemy}.',
        attackSuccess: 'Angriff erfolgreich!',
        paralyzeDiscard: '{count} Karten durch Versteinerung abgeworfen.',
        cumbersomeUsed: '{enemy} musste {amount} Angriff für Schwerfälligkeit abgeben.',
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
        boss: {
            enraged: '{name} wird wütend! Angriff erhöht!',
            summons: '{name} beschwört {count} {enemy}!',
            heals: '{name} heilt sich um {amount}!',
            doubleAttack: '{name} greift nun doppelt an!',
            manaburn: '{name} verbrennt {amount} Mana des Helden!'
        },
        fightAgainst: 'Kampf gegen {enemy}!',
        victoryOver: 'Sieg über {enemy}!',
        fameReward: '+{amount} Ruhm für den Sieg.',
        defensiveJoin: '{count} verteidigende Feinde schließen sich dem Kampf an!',
        defeatAgainst: 'Niederlage gegen {enemy}.',
        retreatFrom: 'Rückzug aus dem Kampf gegen {enemy}.',
        efficiency: {
            generic: 'Ineffzienter Block',
            fire_vs_fire: 'Feuer-Block halbiert gegen Feuer-Angriff',
            physical_vs_fire: 'Physischer Block halbiert gegen Feuer-Angriff',
            ice_vs_ice: 'Eis-Block halbiert gegen Eis-Angriff',
            physical_vs_ice: 'Physischer Block halbiert gegen Eis-Angriff',
            physical_vs_cold_fire: 'Physischer Block halbiert gegen Kaltes Feuer',
            fire_vs_cold_fire: 'Feuer-Block halbiert gegen Kaltes Feuer',
            ice_vs_cold_fire: 'Eis-Block halbiert gegen Kaltes Feuer',
            unit_vs_elemental: 'Einheiten-Block halbiert gegen Elementar-Angriff'
        },
        autoSkipRanged: 'Keine Fernkampf-Karten — Phase übersprungen',
        ui: {
            totalBlock: 'Block',
            totalAttack: 'Angriff',
            ranged: 'Fernkampf',
            siege: 'Belagerung',
            prediction: 'Vorschau',
            woundsExpected: 'Wunden erwartet',
            poison: '+ GIFT!',
            noDamage: 'Kein Schaden erwartet',
            defeatable: 'Besiegbar',
            notEnoughAttack: 'Noch nicht genug Angriff für einen Kill',
            assassin: 'Attentäter!',
            assassinHint: 'Schaden muss der Held nehmen.',
            needsBlock: 'Benötigt',
            blocked: 'GEBLOCKT',
            attack: 'Angriff'
        },
        traits: {
            fortifiedShort: 'nur Belagerung',
            swiftShort: '2× Block',
            poisonShort: 'Gift-Wunden',
            vampiricShort: '+Rüstung',
            brutalShort: '2× Schaden',
            paralyzeShort: 'Lähmung',
            cumbersomeShort: 'MP senkt Block',
            assassinShort: 'nur Held',
            summonerShort: 'ruft herbei',
            elusiveShort: 'hohe Rüstung',
            bossShort: 'Boss'
        }
    },
    // Cards
    cards: {
        combatOnly: '{name} gibt Angriff oder Block – das zählt nur im Kampf. Spiel sie im Kampf (oder seitlich für +1 Bewegung).',
        wish: {
            title: 'Wunsch',
            pick: 'Wähle einen Effekt',
            remaining: '{count} Wünsche offen',
            heal: '❤️ {amount} Wunden heilen',
            attack: '⚔️ +{amount} Angriff',
            artifact: '💎 Artefakt erhalten'
        },
        copy: {
            title: 'Improvisation',
            pickOne: 'Wähle eine Karte aus dem Ablagestapel',
            remaining: '{count} Karten wählen',
            pick: '📋 {card} zurückholen',
            copied: '{cards} aus der Ablage geholt',
            missing: 'Karte nicht gefunden',
            empty: 'Der Ablagestapel ist leer'
        },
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
        sidewaysModal: {
            title: 'Karte seitlich spielen',
            subtitle: 'Wähle einen Effekt (+1)',
            cancel: 'Abbrechen'
        }
    },
    // Skills
    skills: {
        ready: 'Bereit',
        used: 'Benutzt',
        nextRound: 'Nächste Runde'
    },
    // Mana
    mana: {
        armor: 'Rüstung',
        attack: 'Angriff',
        fame: 'Ruhm',
        fortified: 'befestigt',
        brutal: 'Brutal',
        swift: 'Schnell',
        poison: 'Gift',
        vampiric: 'Vampirismus',
        paralyze: 'Lähmung',
        cumbersome: 'Schwerfällig',
        assassin: 'Attentäter',
        summoner: 'Beschwörer',
        elusive: 'Ausweichend',
        boss: 'Boss',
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
        weakling: 'Schwächling',
        guard: 'Wächter',
        draconum: 'Drakonium',
        robber: 'Räuber',
        mage: 'Magier',
        dragon: 'Drache',
        phantom: 'Phantom',
        golem: 'Golem',
        vampire: 'Vampir',
        necromancer: 'Nekromant',
        elemental: 'Feuer-Elementar',
        boss: 'Dunkler Lord',
        dark_lord: 'Dunkler Lord',
        dragon_lord: 'Drachen-König',
        lich_king: 'Lich-König',
        dragonlord: 'Drachen-König',
        volkare: 'Volkare',
        abilities: {
            descriptions: {
                fortified: 'Befestigt: Immun gegen Fernkampf (außer Belagerung).',
                vampiric: 'Vampirismus: Erhält Rüstung gleich den zugefügten Wunden.',
                poison: 'Gift: Wunden kommen auf den Ablagestapel. Fügt Einheiten doppelte Wunden zu.',
                swift: 'Flink: Benötigt doppelten Blockwert für effizientes Blocken.',
                brutal: 'Brutal: Verursacht doppelten Schaden, wenn ungeblockt.',
                paralyze: 'Lähmung: Bei Wunde muss der Held Nicht-Wunden-Karten abwerfen. Zerstört Einheiten.',
                cumbersome: 'Schwerfällig: Bewegungspunkte reduzieren Block-Anforderung.',
                assassin: 'Attentäter: Schaden kann nicht auf Einheiten zugewiesen werden.',
                fire: 'Feuer-Angriff: Ineffizient mit nicht-Eis/Kaltem Feuer zu blocken.',
                ice: 'Eis-Angriff: Ineffizient mit nicht-Feuer/Kaltem Feuer zu blocken.',
                cold_fire: 'Kaltes Feuer: Nur effizient mit Kaltem Feuer blockbar.',
                physical: 'Physischer Angriff: Ein Standardangriff ohne besondere elementare Eigenschaften.',
                summoner: 'Beschwörer: Ruft vor der Blockphase einen Gegner herbei.',
                elusive: 'Ausweichend: Höhere Rüstung gegen Fernkampf.',
                arcane_immune: 'Arkane Immunität: Immun gegen Nicht-Angriffs- und Nicht-Blockwirkungen (Gift, Brennen, Frost, Schwächung, Schild, Wut). Direkte Angriffe und Betäubung wirken normal.',
                defensive: 'Verteidigend: Feinde mit dieser Fähigkeit unterstützen sich gegenseitig. Wenn du einen verteidigenden Feind an einer Stadt oder Burg angriffst, schließen sich benachbarte verteidigende Feinde an Stadt- und Burgstandorten dem Kampf an.',
                manaburn: 'Manabrand: Verbrennt Mana des Helden (2-4 Kristalle).',
                boss: 'Boss: Ein mächtiger Gegner mit mehreren Phasen und einzigartigen Mechaniken.'
            }
        }
    },
    // Glossary (Game Terms)
    glossary: {
        vampirism: {
            name: 'Vampirismus',
            desc: 'Wenn dieser Feind Wunden zufügt, erhält er Rüstung in gleicher Höhe.'
        },
        fortified: {
            name: 'Befestigt',
            desc: 'Immun gegen Fernkampf-Angriffe (außer Belagerung).'
        },
        paralyze: {
            name: 'Lähmung',
            desc: 'Zerstört Einheiten sofort, wenn sie verwundet werden. Zwingt den Helden, Karten abzuwerfen.'
        },
        swift: {
            name: 'Flink',
            desc: 'Benötigt die doppelte Menge an Block, um effizient geblockt zu werden.'
        },
        brutal: {
            name: 'Brutal',
            desc: 'Verursacht doppelten Schaden, wenn er nicht geblockt wird.'
        },
        poison: {
            name: 'Gift',
            desc: 'Wunden kommen direkt auf den Ablagestapel (statt Hand). Fügt Einheiten 2 Wunden zu.'
        },
        cumbersome: {
            name: 'Schwerfällig',
            desc: 'Du kannst Bewegungspunkte ausgeben, um den Angriff dieses Feindes zu reduzieren. Jeder Punkt reduziert Angriff um 1.'
        },
        assassin: {
            name: 'Attentäter',
            desc: 'Schaden von diesem Feind kann nicht Einheiten zugewiesen werden. Muss vom Helden genommen werden.'
        },
        summoner: {
            name: 'Beschwörer',
            desc: 'Beschwört vor der Block-Phase einen zusätzlichen Gegner.'
        },
        elusive: {
            name: 'Ausweichend',
            desc: 'Hat höhere Rüstung gegen Fernkampf-Angriffe.'
        },
        arcane_immune: {
            name: 'Arkane Immunität',
            desc: 'Immun gegen Nicht-Angriffs- und Nicht-Blockwirkungen wie Gift, Brennen, Frost, Schwächung, Schild, Wut. Direkte Angriffe und Betäubung wirken normal.'
        },
        defensive: {
            name: 'Verteidigend',
            desc: 'Feinde mit dieser Fähigkeit unterstützen sich gegenseitig. Wenn du einen verteidigenden Feind an einer Stadt oder Burg angriffst, schließen sich benachbarte verteidigende Feinde an Stadt- und Burgstandorten dem Kampf an.'
        },
        manaburn: {
            name: 'Manabrand',
            desc: 'Verbrennt 2-4 Mana-Kristalle des Helden.'
        },
        resistance: {
            name: 'Resistenz',
            desc: 'Halbiert Schaden/Block von nicht-passenden Elementen (z.B. Feuer gegen Feuer).'
        },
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
        attack: {
            name: 'Angriff',
            desc: 'Offensiver Wert. Wird gegen Rüstung gerechnet.'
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
