/**
 * English (en) Translation File for Mage Knight
 */

const en = {
    // Game Core
    game: {
        title: 'Mage Knight',
        welcome: 'Welcome to Mage Knight!',
        victory: 'Victory!',
        endTurnCombatBlocked: 'Finish the combat before ending your turn!',
        turnEnded: 'Turn {number} ended',
        cardsDrawn: 'Drew {count} card(s)',
        manaRecharged: 'Mana source recharged',
        nextTurn: 'Next turn!'
    },
    // UI Elements
    ui: {
        buttons: {
            endTurn: 'End Turn',
            heal: 'Heal'
        },
        labels: {
            fame: 'Fame',
            reputation: 'Reputation',
            armor: 'Armor',
            movement: 'Movement',
            wounds: 'Wounds',
            handLimit: 'Hand limit',
            turn: 'Turn',
            hero: 'Hero',
            manaSource: 'Mana Source',
            log: 'Log',
        },
        actions: {
            confirmMove: 'Confirm Move',
            cancelMove: 'Cancel',
            skipRanged: 'Skip Ranged',
            skipBlock: 'End Block',
            attack: 'Attack',
            endCombat: 'End Combat'
        },
        coach: {
            movement: 'Movement: click a reachable hex ({points} MP) · number = cost',
            movementCombat: 'Movement ({points} MP) — red hexes: fight {enemy}',
            enemyFallback: 'enemy',
            ranged: 'Ranged: play ranged cards or skip phase',
            block: 'Block: play block cards (highlighted), then end block',
            blockProgress: 'Block {have}/{need}{outcome}',
            blockSafe: ' · safe',
            blockWounds: ' · else {wounds} wounds',
            damage: 'Damage is being resolved…',
            attackProgress: 'Attack {attack} — play attack cards, then execute',
            attackCanDefeat: 'Attack {attack} — can defeat: {names}',
            combatEnd: 'Combat over — finish',
            combat: 'Combat in progress',
            heal: 'Healing ready — use Heal',
            hasMp: '{points} MP — click a reachable hex · number = cost',
            playCards: 'Play cards: 🟢 move · 🔴 attack · 🔵 block · right-click = sideways',
            endTurn: 'Nothing left? End turn for new cards',
            clickHint: 'Click to highlight / execute'
        },
        endTurn: {
            confirmTitle: 'End turn?',
            confirmFooter: 'End turn anyway?',
            hintTitle: '💡 Before you end your turn…',
            dismiss: 'Hide',
            mpLeft: '{points} movement points left',
            healAvailable: 'Healing ready — wounds could be healed',
            moveCards: 'Movement cards still in hand'
        },
        cardReasons: {
            wound: 'Wound — occupies this hand slot',
            wrongPhaseBlock: 'Block phase — this card does not block',
            wrongPhaseAttack: 'Attack phase — this card does not attack',
            wrongPhaseRanged: 'Ranged phase — not a ranged card',
            recommendedBlock: 'Recommended: Block',
            recommendedAttack: 'Recommended: Attack',
            recommendedMove: 'Recommended: Move',
            recommendedRanged: 'Recommended: Ranged'
        },
        hints: {
            end: '🏁 Combat ends',
            movement: '👣 {points} points - Click a hex',
            exploration: '🎴 Play cards or move (1-5)',
            rangedHint: 'Highlighted cards = ranged · Space = skip',
            blockHint: 'Highlighted cards = block · then “End Block”',
            attackHint: 'Highlighted cards = attack · Space = execute',
            cardPlayHint: 'Left-click = Basic, Shift+Click = Strong (+Mana)',
            shortcut: 'Shortcut',
            damage: 'Take the damage as wounds',
            attack: 'Attack cards are highlighted · Space = execute',
            block: 'Block cards are highlighted · then "End Block"'
        },
        phases: {
            exploration: 'Your turn',
            combat: 'Combat',
            ranged: 'Ranged',
            block: 'Block',
            attack: 'Attack',
            damage: 'Damage Phase',
        },
        tooltips: {
            movement: {
                title: 'Movement points',
                desc: 'Movement points left this turn. Each terrain has its own cost.'
            },
            armor: {
                title: 'Armor',
                desc: 'Reduces damage taken in combat.'
            },
            handLimit: {
                title: 'Hand Limit',
                desc: 'Maximum number of cards you can have at the end of your turn.'
            },
            wounds: {
                title: 'Wounds',
                desc: 'Wounds block your hand. Rest or heal to remove them.'
            },
            fame: {
                title: 'Fame',
                desc: 'Experience points. Gain fame through combat and exploration to level up.'
            },
            reputation: {
                title: 'Reputation',
                desc: 'Affects interactions at sites. High reputation makes recruitment cheaper.'
            },
            phase: {
                title: 'Current Phase',
                desc: 'Shows what you can do right now.'
            }
        },
        settings: {
            shortcuts: 'Shortcuts',
            reset: 'Reset Defaults',
            resetConfirm: 'Really reset all shortcuts?',
            pressKey: 'Press a key …',
            actions: {
                END_TURN: 'End turn',
                TUTORIAL: 'Tutorial',
                HELP: 'Help',
                CANCEL: 'Cancel',
                MANA_PANEL: 'Show mana'
            }
        }
    },
    // Combat
    combat: {
        phaseRanged: 'Ranged Phase',
        defeatedInCombat: '{enemy} defeated in {type}!',
        rangedWeak: 'Ranged too weak ({attack} vs {armor})',
        blockStarted: 'Block phase started.',
        totalDamage: 'Total damage: {amount}',
        alreadyBlocked: 'Enemy already blocked',
        blockSuccess: '{enemy} blocked!',
        blockWeak: 'Block too weak ({attack} vs {armor})',
        woundsReceived: 'Received {amount} wounds!',
        enemiesDefeated: '{count} enemies defeated!',
        attackWeak: 'Attack too weak for normal enemies ({attack} vs {armor})',
        assignDamage: 'The enemy hits: take the damage as wounds.',
        damageSkipped: 'No damage to assign.',
        attackSuccess: 'Attack successful!',
        cardPlayed: 'Card played: {card}',
        wrongPhaseCard: '{card} has no effect in this combat phase — the card stays in hand. Right-click to play it sideways.',
        sidewaysWrongPhase: 'Sideways in this phase can only be {expected} — the card stays in hand.',
        sidewaysNotNow: 'Sideways does not work in the ranged phase — the card stays in hand.',
        sidewaysPlayed: '{card} played sideways: +1 {effect}',
        message: 'Combat against {count} enemies!',
        combatEnded: 'Combat ended',
        uiActions: {
            endRanged: 'End Ranged',
            shoot: 'Shoot',
            endBlock: 'End Block',
            acceptDamage: 'Take damage',
            executeAttack: 'Attack',
            endCombat: 'End Combat'
        },
        fightAgainst: 'Fight against {enemy}!',
        victoryOver: 'Victory over {enemy}!',
        fameReward: '+{amount} Fame for victory.',
        defeatAgainst: 'Defeat against {enemy}.',
        retreatFrom: 'Retreat from combat against {enemy}.',
        autoSkipRanged: 'No ranged cards — phase skipped',
        ui: {
            totalBlock: 'Block',
            totalAttack: 'Attack',
            ranged: 'Ranged',
            woundsExpected: 'wounds expected',
            noDamage: 'No damage expected',
            defeatable: 'Can defeat',
            notEnoughAttack: 'Not enough attack for a kill yet',
            blocked: 'BLOCKED',
            attack: 'Attack'
        },
    },
    // Cards
    crash: {
        toast: 'Something went wrong. See the console for details.',
        log: 'Error: {message}',
        noStack: 'No stack trace',
        title: 'An unexpected error occurred',
        text: 'The game could not go on.',
        unknown: 'Unknown error',
        showStack: 'Show stack trace',
        reload: 'Reload the page (recommended)',
        continue: 'Keep playing (keep this game)',
        copy: 'Copy error report',
        resumed: 'You can keep playing.',
        copied: 'Error report copied to the clipboard',
        copyPrompt: 'Error report (Ctrl+C to copy):'
    },
    free: {
        introTitle: 'Free Game',
        intro: 'Defeat all three orcs in as few turns as you can. You decide whom to attack, when and how. Point at an orc to see its values.',
        rules: 'Each turn you may take one die from the mana source. If you cannot beat an orc, you retreat. With 5 wounds you have lost.',
        best: 'Your best – turns: {turns}, wounds: {wounds}.',
        go: 'Start',
        wonTitle: 'Victory!',
        won: 'All three orcs beaten. Turns: {turns}, wounds: {wounds}.',
        record: 'That is your new best!',
        lostTitle: 'Defeat',
        lost: 'You have {count} wounds. Heal earlier, or beat strong orcs from afar.',
        again: 'Play again',
        lookAround: 'Look at the map',
        oneDie: 'Only one die from the mana source each turn.',
        objective: 'Goal: defeat all three orcs in as few turns as you can.'
    },
    page: {
        chapter1: 'Chapter 1: Basics',
        chapter2: 'Chapter 2: Wounds and Healing',
        chapter3: 'Chapter 3: Ranged Attack',
        chapter4: 'Free Game',
        played: 'Played',
        saveSettings: 'Save & close',
        undo: 'Undo (Ctrl+Z)',
        redo: 'Redo (Ctrl+Y)',
        help: 'Show help',
        settings: 'Settings',
        more: 'More options',
        restart: 'Restart the tutorial',
        language: 'Language',
        switchLanguage: 'Switch language',
        shortcuts: 'Shortcuts',
        togglePanel: 'Toggle info panel',
        sound: 'Sound on/off',
        heroDrawer: '🎴 Hero',
        heroDrawerOpen: 'Open the hero panel',
        logDrawer: '📜 Log',
        logDrawerOpen: 'Open the log panel',
        actions: 'Available actions',
        closeLabel: 'Close',
        keyCards: 'Play cards',
        keySpace: 'End turn',
        keyHelp: 'Help',
        keyMenu: 'This menu',
        keyEsc: 'Cancel',
        settingsTitle: '⚙️ Settings',
        tabGeneral: 'General',
        tabAudio: 'Audio',
        tabGameplay: 'Game',
        soundEffects: 'Sound effects',
        volume: 'Volume',
        animSpeed: 'Animation speed',
        speedNormal: 'Normal',
        speedFast: 'Fast',
        speedFaster: 'Very fast',
        speedInstant: 'Instant',
        showTooltips: 'Show tooltips',
        clickRanged: 'Click for a ranged attack',
        clickBlock: 'Click to block',
        enemyLabel: '{name}, armor {armor}, attack {attack}',
        pathCost: 'Path cost {cost}',
        pathFight: 'A fight starts here',
        pathSteps: '{steps} steps',
        logAll: 'All',
        logCombat: 'Combat',
        logSuccess: 'Success',
        logError: 'Errors',
        logWarning: 'Warnings',
        logInfo: 'Info'
    },
    help: {
        title: '🗡️ Mage Knight Help',
        tabs: {
            basics: 'Basics',
            cards: 'Cards',
            movement: 'Movement',
            combat: 'Combat',
            terrain: 'Terrain'
        },
        restart: '🎓 Restart the tutorial',
        chapter2: '💔 Chapter 2: Wounds and Healing',
        chapter3: '🏹 Chapter 3: Ranged Attack',
        chapter4: '⚔️ Free Game',
        close: 'Esc or a click outside closes the help.'
    },
    cards: {
        types: { action: 'Action', wound: 'Wound' },
        names: {
            rage: 'Rage',
            determination: 'Determination',
            swiftness: 'Swiftness',
            march: 'March',
            stamina: 'Stamina',
            tranquility: 'Tranquility',
            promise: 'Promise',
            bowshot: 'Bowshot',
            threaten: 'Threaten',
            crystallize: 'Crystallize',
            mana_draw: 'Mana Draw',
            concentrate: 'Concentrate',
            wound: 'Wound'
        },
        combatOnly: '{name} gives attack or block, which only counts in a fight. Play it in combat (or sideways for +1 movement).',
        basicEffect: 'Basic Effect',
        sideways: 'Play Sideways',
        sidewaysHint: '+1 Movement/Attack/Block/Influence',
        manaCost: 'Mana Cost',
        colors: {
            red: 'Red',
            blue: 'Blue',
            green: 'Green',
            white: 'White',
            gold: 'Gold'
        },
        actions: {
            ranged: 'Ranged',
            mana: 'Mana token',
            crystal: 'Mana crystal',
            enhanceNext: 'Bonus for the next card',
            attack: 'Attack',
            block: 'Block',
            movement: 'Movement',
            influence: 'Influence',
            healing: 'Healing'
        },
        woundHint: 'Blocks a card slot',
        sidewaysAction: 'Right-click: Sideways (+1)',
        none: 'None',
        basic: 'Basic',
        strong: 'Strong',
        playModal: {
            title: 'Choose effect',
            free: 'Free',
            strongCost: '1 {color} mana'
        },
        preview: {
            strongLabel: 'Strong (1 mana)',
            playBasic: 'Play basic',
            playStrong: 'Play strong',
            close: 'Close',
            needMana: 'Strong play needs 1 {color} mana: take a matching die from the mana source first.'
        }
    },
    // Mana
    mana: {
        armor: 'Armor',
        attack: 'Attack',
        fame: 'Fame',
        none: 'No Mana',
        collected: 'Collected',
        tooltips: {
            red: {
                title: 'Red Mana',
                desc: 'Powers up attack and fire spells.'
            },
            blue: {
                title: 'Blue Mana',
                desc: 'Powers up ice spells and block effects.'
            },
            green: {
                title: 'Green Mana',
                desc: 'Powers up movement and heal spells.'
            },
            white: {
                title: 'White Mana',
                desc: 'Powers up influence and spiritual effects.'
            },
            gold: {
                title: 'Gold Mana',
                desc: 'Wild! Can be used as any basic color.'
            },
            black: {
                title: 'Black Mana',
                desc: 'Night only. It is always day in this tutorial, so the black die stays locked.'
            },
            default: {
                title: 'Mana',
                desc: 'Magical energy.'
            }
        }
    },
    // Terrain
    terrain: {
        plains: {
            name: 'Plains',
            desc: 'Open grasslands'
        },
        forest: {
            name: 'Forest',
            desc: 'Dense forest'
        },
        hills: {
            name: 'Hills',
            desc: 'Hilly terrain'
        },
    },
    // Enemies
    enemies: {
        orc: 'Orc',
        orcChief: 'Orc Chief',
        orcBerserker: 'Orc Berserker',
        abilities: {
            descriptions: {
                physical: 'Physical Attack: A standard attack with no special elemental properties.',
            }
        }
    },
    glossary: {
        block: {
            name: 'Block',
            desc: "Stops an enemy's attack. The block must be at least as high as the attack."
        },
        wound: {
            name: 'Wound',
            desc: 'A useless card that clogs your hand. It cannot be played (except when resting).'
        },
        armor: {
            name: 'Armor',
            desc: "When your attack reaches an enemy's armor, the enemy is defeated."
        },
        ranged: {
            name: 'Ranged',
            desc: 'An attack in the phase before blocking. Defeat the enemy here and it never strikes.'
        },
    },
    // Tutorial
    log: {
        noHealing: 'No healing points available.',
        noWounds: 'No wounds to heal.',
        healed: 'Wound healed!',
        moveConfirmed: 'Movement confirmed.',
        moveCancelled: 'Movement cancelled.',
        touchOn: 'Touch controls enabled',
        redone: 'Action redone.',
        redoneShort: 'Redone',
        turnEnded: 'Turn ended',
        combatStarted: 'Fight against {enemy} started',
        settingsSaved: 'Settings saved',
        enemyFound: 'Enemy found: {name} (armor: {armor}, attack: {attack})',
        hexSelected: 'Hex selected: {q},{r} - {terrain}',
        woundNotPlayable: 'Wounds cannot be played.',
        cardPlayed: '{name} played: {effect}',
        cardPlayedStrong: '{name} played (strong): {effect}',
        cardSideways: '{name} played sideways: {effect}',
        manaTaken: 'Mana taken: {color}',
        cardKey: 'Card {key} played (keyboard)',
        nothingToUndo: 'Nothing to undo.',
        undoAcrossFight: 'Cannot undo across a fight.',
        undone: 'Action undone.',
        undoneShort: 'Undone',
        nothingToRedo: 'Nothing to redo.',
        redoAcrossFight: 'Cannot redo across a fight.',
        adjacentOnly: 'You can only move to adjacent hexes!',
        notEnoughMovement: 'Not enough movement points!'
    },
    move: {
        needMovementShort: 'You need {cost} movement to go there.',
        needMovement: 'You need {cost} movement to go there. Play a movement card first, or a card sideways (+1).'
    },
    explore: {
        tooFar: 'You can only explore from a hex right next to it.',
        needMove: 'Exploring costs {cost} movement.',
        done: 'New land explored.'
    },
    tutorial: {
        welcome: {
            title: 'Welcome to Mage Knight!',
            text: 'In two turns you learn to play cards, move and fight. Goal: defeat the orc at the top right.'
        },
        hand: {
            title: 'Your cards',
            text: 'Cards let you move, block and attack. Green = move, red = attack, blue = block.'
        },
        playMarch: {
            title: 'Get movement',
            text: 'Click March: +2 movement points.'
        },
        sideways: {
            title: 'The trick: play sideways',
            text: 'The hills cost 3, you have 2. Played sideways, any card gives +1: right-click Promise, then pick +1 movement.'
        },
        move: {
            title: 'Move',
            text: 'Click the glowing hills.'
        },
        endTurn: {
            title: 'End the turn',
            text: 'Done for this turn. Click "End Turn", you draw back up to 5 cards.'
        },
        playStamina: {
            title: 'New turn',
            text: 'The orc stands next to you on the plains (cost 2). Click Stamina: +2 movement points.'
        },
        enterFight: {
            title: 'To the orc',
            text: 'Click the orc\'s hex. Entering a hex with an enemy starts a fight.'
        },
        block: {
            title: 'Fight: block',
            text: 'The orc attacks for 2. Click Determination (+2 block), then "End Block".'
        },
        attack: {
            title: 'Fight: attack',
            text: 'The orc has armor 3. Rage gives 2 attack, played strong 4. Strong costs one mana of the card\'s colour: click the red die in the mana source, then Rage and "Strong". Then "Attack".',
            notEnough: 'Not enough attack yet ({have} of {need}). Play cards first, or the orc gets away.',
            button: 'Attack ({have} of {need})'
        },
        won: {
            title: 'Victory!',
            text: 'Orc defeated! You gain fame for it (top).'
        },
        explore: {
            title: 'Explore',
            text: 'Next to the orc lies unknown land ("?"). Click Swiftness (+2 movement), then a glowing "?" hex: exploring costs 2 and reveals the tile.'
        },
        strong: {
            title: 'Remember: strong effects',
            text: 'Every card has a strong effect (March: 4 instead of 2 movement). It costs one mana of the card\'s colour: one die from the source per turn. Shift+click plays a card strong at once.'
        },
        complete: {
            title: 'Done!',
            text: 'You know the basics. Go on with chapter 2, or keep playing freely here.'
        },
        wounds: {
            welcome: {
                title: 'Chapter 2: Wounds and Healing',
                text: 'An orc chief stands next to you: attack 4, armor 4. This time you get hurt, win anyway and heal afterwards.'
            },
            move: {
                title: 'Into the fight',
                text: 'Click Swiftness (+2 movement), then the chief\'s hex.'
            },
            noBlock: {
                title: 'Too strong to block',
                text: 'He attacks with 4, Determination gives only 2 block. Too little block does nothing: it is all or nothing. Click "End Block".'
            },
            damage: {
                title: 'Take the damage',
                text: 'Damage divided by your armor gives the wounds: 4 ÷ 2 = 2. Click "Take damage".'
            },
            hand: {
                title: 'Wounds in your hand',
                text: 'Each wound is a card that does nothing and takes up a place in your hand. With wounds you draw fewer good cards.'
            },
            attack: {
                title: 'Attack anyway',
                text: 'Armor 4: play both Rage cards (+2 attack each), then click "Attack".'
            },
            tranquility: {
                title: 'Get healing',
                text: 'Tranquility heals 1 wound, 2 when played strong. Click a green die in the mana source, then Tranquility and "Strong".'
            },
            heal: {
                title: 'Heal the wounds',
                text: 'Click "Heal" twice. Each point of healing removes one wound.'
            },
            complete: {
                title: 'Chapter 2 done!',
                text: 'Your hand is free again. Blocking saves you wounds, but sometimes it pays to take the damage and heal later.'
            },
            objective: 'Goal: defeat the orc chief and heal your wounds.'
        },
        ranged: {
            welcome: {
                title: 'Chapter 3: Ranged Attack',
                text: 'A berserker stands next to you: attack 6, armor 6. If it hits you, that is 3 wounds. So it must not get to strike at all.'
            },
            card: {
                title: 'A new card',
                text: 'Bowshot gives 2 ranged attack, 4 when played strong. You hold two of them.'
            },
            move: {
                title: 'Into the fight',
                text: 'Click Swiftness (+2 movement), then the berserker\'s hex.'
            },
            phase: {
                title: 'Ranged comes first',
                text: 'Every fight starts with ranged attack, only then does the enemy strike. Only ranged attack counts here: Rage does not help now. Reach its armor and it is beaten before it attacks.'
            },
            strong: {
                title: 'A strong shot',
                text: 'Click a blue die in the mana source, then Bowshot and "Strong": 4 ranged attack.'
            },
            second: {
                title: 'One more shot',
                text: 'You need 2 more. Play the second Bowshot, "Basic" is enough.'
            },
            shoot: {
                title: 'Shoot',
                text: '6 ranged attack against armor 6: enough. Click "Shoot".'
            },
            complete: {
                title: 'Chapter 3 done!',
                text: 'Beaten without a single wound. Remember the order of a fight: ranged first, then block, then attack.'
            },
            notEnough: 'Not enough ranged attack yet ({have} of {need}). Play Bowshot first, or the orc strikes.',
            button: 'Ranged ({have} of {need})',
            objective: 'Goal: defeat the berserker before it strikes.'
        },
        btn: {
            chapter2: 'Next: Wounds and Healing',
            chapter3: 'Next: Ranged Attack',
            chapter4: 'Next: Free Game',
            next: 'Next',
            prev: 'Back',
            skip: 'Skip',
            start: 'Done'
        },
        progress: {
            heal: 'Healed: {have} of {need}',
            ranged: 'Ranged: {have} of {need}',
            block: 'Block: {have} of {need}',
            attack: 'Attack: {have} of {need}'
        },
        offTrack: {
            text: 'That was a different move, so you can\'t go on this way. Undo it and try again.',
            undo: '↩ Undo'
        },
        lock: {
            readFirst: 'Read the box on the left first and click "Next".',
            play: 'Now it is {name}\'s turn.',
            sideways: 'Now play {name} sideways: right-click the card.',
            none: 'No card right now – do what the box on the left says.'
        },
        stuck: {
            text: 'You can\'t go on from here. Just start the tutorial again.',
            restart: '⟲ Restart tutorial'
        },
        hint: {
            doIt: '👉 Do it in the game, the tutorial then moves on by itself.'
        },
        objective: 'Goal: defeat the orc. The tutorial shows you every step.',
        completed: 'Tutorial done! Press T to play it again.'
    }
};

export default en;
