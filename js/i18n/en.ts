/**
 * English (en) Translation File for Mage Knight
 */

const en = {
    // Game Core
    game: {
        title: 'Mage Knight',
        welcome: 'Welcome to Mage Knight!',
        day: 'Day',
        night: 'Night',
        victory: 'Victory!',
        endTurnCombatBlocked: 'Finish the combat before ending your turn!',
        turnEnded: 'Turn {number} ended',
        cardsDrawn: 'Drew {count} card(s)',
        manaRecharged: 'Mana source recharged',
        timeAdvanced: 'Time of day changes to {time}',
        nextTurn: 'Next turn!',
        extraTurn: 'Time Walk: extra turn ({left} left)'
    },
    // UI Elements
    ui: {
        buttons: {
            endTurn: 'End Turn',
            heal: 'Heal',
            rest: 'Rest'
        },
        labels: {
            fame: 'Fame',
            reputation: 'Reputation',
            armor: 'Armor',
            movement: 'Movement',
            wounds: 'Wounds',
            handLimit: 'Hand limit',
            units: 'Units',
            skills: 'Skills',
            round: 'Round',
            hero: 'Hero',
            manaSource: 'Mana Source',
            log: 'Log',
            ready: 'Ready',
            exhausted: 'Exhausted',
            noUnits: 'No Units',
            noSkills: 'No Skills'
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
            combatStarts: 'Combat vs {enemy}!',
            enemyFallback: 'enemy',
            ranged: 'Ranged: play siege/ranged cards or skip phase',
            rangedFortified: 'Ranged: 🏰 Fortified needs siege — else skip phase',
            block: 'Block: play block cards (highlighted), then end block',
            blockProgress: 'Block {have}/{need}{swift}{outcome}',
            blockSafe: ' · safe',
            blockWounds: ' · else {wounds} wounds',
            swiftNote: ' · 💨 2× block',
            damage: 'Damage is being resolved…',
            attackProgress: 'Attack {attack} — play attack cards, then execute',
            attackCanDefeat: 'Attack {attack} — can defeat: {names}',
            combatEnd: 'Combat over — finish',
            combat: 'Combat in progress',
            heal: 'Healing ready — use Heal',
            hasMp: '{points} MP — click a reachable hex · number = cost',
            playCards: 'Play cards: 🟢 move · 🔴 attack · 🔵 block · right-click = sideways',
            rest: 'Wounds? Rest heals and refreshes your hand',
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
            siteHere: 'You are on a site — visit first?',
            moveCards: 'Movement cards still in hand'
        },
        cardReasons: {
            wound: 'Wound — occupies this hand slot',
            wrongPhaseBlock: 'Block phase — this card does not block',
            wrongPhaseAttack: 'Attack phase — this card does not attack',
            wrongPhaseRanged: 'Ranged phase — not a ranged/siege card',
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
            damage: 'Assign damage to units or take wounds',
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
            phase1: 'Phase 1',
            phase2: 'Phase 2',
            phase3: 'Phase 3',
            phase4: 'Phase 4',
            enraged: 'Enraged'
        },
        tooltips: {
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
            reset: 'Reset Defaults'
        }
    },
    // Combat
    combat: {
        summoning: '{summoner} summons {summoned}!',
        phaseRanged: 'Ranged Phase',
        rangedAttack: '{enemy} takes {amount} ranged damage! ({current}/{max} HP)',
        bossDefeated: '🏆 {enemy} defeated in ranged! +{amount} Fame!',
        defeatedInCombat: '{enemy} defeated in {type}!',
        fortifiedImmunity: '{enemy} is fortified and can only be attacked with siege!',
        rangedWeak: 'Ranged too weak ({attack} vs {armor})',
        blockStarted: 'Block phase started.',
        totalDamage: 'Total damage: {amount}',
        alreadyBlocked: 'Enemy already blocked',
        blockSuccess: '{enemy} blocked! {note}',
        blockWeak: 'Block too weak ({attack} vs {armor}){note}',
        woundsReceived: 'Received {amount} wounds!',
        unitNotReady: 'Unit not ready',
        unitAlreadyActivated: 'Unit already activated',
        unitActivated: '{unit} activated: {applied}',
        enemiesDefeated: '{count} enemies defeated!',
        vampiricHeal: '🩸 Vampirism: healed {amount} wound(s)!',
        painWeave: '🕸️ Pain Weave: +{amount} attack from your wounds.',
        chaosEmbrace: '🌀 Chaos Embrace: suffered {amount} wound(s) less.',
        tacticalRead: '📖 Tactical Read: {info}',
        enemiesDestroyed: '{count} enemy(ies) destroyed!',
        destroyBossImmune: '{enemy} is a boss and cannot be destroyed — the card is wasted.',
        attackWeak: 'Attack too weak for normal enemies ({attack} vs {armor})',
        bossDamaged: '{enemy} takes {amount} damage! ({current}/{max} HP)',
        bossDefeatedAttack: '🏆 {enemy} defeated! +{amount} Fame!',
        critHit: '💥 CRITICAL HIT!',
        heroStatusDamage: 'Hero takes {amount} damage from status effects!',
        enemyStatusDamage: '{enemy} takes {amount} damage!',
        paralyzeEffect: 'Paralyze! Hero must discard all non-wound cards.',
        assassinateRestriction: '{enemy} is an assassin! Damage cannot be assigned to units.',
        phaseDamageOnly: 'Damage assignment is only possible in the damage phase.',
        assignDamage: 'Assign the enemy damage to a unit or the hero.',
        noEnemyToAssign: 'No enemy to assign damage to.',
        alreadyAssigned: 'Damage was already assigned to this enemy.',
        damageSkipped: 'No damage to assign.',
        damageAssignedTo: '{unit} takes the damage from {enemy}.',
        attackSuccess: 'Attack successful!',
        paralyzeDiscard: '{count} cards discarded to paralyze.',
        cumbersomeUsed: '{enemy} had to give up {amount} attack for being cumbersome.',
        cardPlayed: 'Card played: {card}',
        wrongPhaseCard: '{card} has no effect in this combat phase — the card stays in hand. Right-click to play it sideways.',
        sidewaysWrongPhase: 'Sideways in this phase can only be {expected} — the card stays in hand.',
        sidewaysPlayed: '{card} played sideways: +1 {effect}',
        message: 'Combat against {count} enemies!',
        combatEnded: 'Combat ended',
        uiActions: {
            endRanged: 'End Ranged',
            endBlock: 'End Block',
            acceptDamage: 'Accept Damage (Rest on Hero)',
            executeAttack: 'Attack',
            endCombat: 'End Combat'
        },
        boss: {
            enraged: '{name} gets angry! Attack increased!',
            summons: '{name} summons {count} {enemy}!',
            heals: '{name} heals for {amount}!',
            doubleAttack: '{name} now attacks twice!',
            manaburn: '{name} burns {amount} mana from Hero!'
        },
        fightAgainst: 'Fight against {enemy}!',
        victoryOver: 'Victory over {enemy}!',
        fameReward: '+{amount} Fame for victory.',
        defensiveJoin: '{count} defensive enemies join the fight!',
        defeatAgainst: 'Defeat against {enemy}.',
        retreatFrom: 'Retreat from combat against {enemy}.',
        efficiency: {
            generic: 'Inefficient Block',
            fire_vs_fire: 'Fire Block halved vs Fire Attack',
            physical_vs_fire: 'Physical Block halved vs Fire Attack',
            ice_vs_ice: 'Ice Block halved vs Ice Attack',
            physical_vs_ice: 'Physical Block halved vs Ice Attack',
            physical_vs_cold_fire: 'Physical Block halved vs Cold Fire Attack',
            fire_vs_cold_fire: 'Fire Block halved vs Cold Fire Attack',
            ice_vs_cold_fire: 'Ice Block halved vs Cold Fire Attack',
            unit_vs_elemental: 'Unit Block halved vs Elemental Attack'
        },
        autoSkipRanged: 'No ranged cards — phase skipped',
        ui: {
            totalBlock: 'Block',
            totalAttack: 'Attack',
            ranged: 'Ranged',
            siege: 'Siege',
            prediction: 'Preview',
            woundsExpected: 'wounds expected',
            poison: '+ POISON!',
            noDamage: 'No damage expected',
            defeatable: 'Can defeat',
            notEnoughAttack: 'Not enough attack for a kill yet',
            assassin: 'Assassin!',
            assassinHint: 'Damage must hit the hero.',
            needsBlock: 'Needs',
            blocked: 'BLOCKED',
            attack: 'Attack'
        },
        traits: {
            fortifiedShort: 'siege only',
            swiftShort: '2× block',
            poisonShort: 'poison wounds',
            vampiricShort: '+armor',
            brutalShort: '2× damage',
            paralyzeShort: 'paralyze',
            cumbersomeShort: 'MP lowers block',
            assassinShort: 'hero only',
            summonerShort: 'summons',
            elusiveShort: 'high armor',
            bossShort: 'Boss'
        }
    },
    // Cards
    cards: {
        combatOnly: '{name} gives attack or block, which only counts in a fight. Play it in combat (or sideways for +1 movement).',
        wish: {
            title: 'Wish',
            pick: 'Choose one effect',
            remaining: '{count} wishes left',
            heal: '❤️ Heal {amount} wounds',
            attack: '⚔️ +{amount} Attack',
            artifact: '💎 Gain an artifact'
        },
        copy: {
            title: 'Improvisation',
            pickOne: 'Choose a card from the discard pile',
            remaining: 'Choose {count} cards',
            pick: '📋 Bring back {card}',
            copied: 'Recovered {cards} from the discard pile',
            missing: 'Card not found',
            empty: 'The discard pile is empty'
        },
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
        strong: 'Strong'
    },
    // Skills
    skills: {
        ready: 'Ready',
        used: 'Used',
        nextRound: 'Next round'
    },
    // Mana
    mana: {
        armor: 'Armor',
        attack: 'Attack',
        fame: 'Fame',
        fortified: 'fortified',
        brutal: 'Brutal',
        swift: 'Swift',
        poison: 'Poison',
        vampiric: 'Vampirism',
        paralyze: 'Paralyze',
        cumbersome: 'Cumbersome',
        assassin: 'Assassin',
        summoner: 'Summoner',
        elusive: 'Elusive',
        boss: 'Boss',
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
                desc: 'Wild! Can be used as any color (except black). Day only.'
            },
            black: {
                title: 'Black Mana',
                desc: 'Powerful but dangerous mana. Powers up dark spells. Night only.'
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
        mountains: {
            name: 'Mountains',
            desc: 'High mountains'
        },
        desert: {
            name: 'Desert',
            desc: 'Arid desert'
        },
        wasteland: {
            name: 'Wasteland',
            desc: 'Cursed wasteland'
        },
        water: {
            name: 'Water',
            desc: 'Water (impassable)'
        }
    },
    // Sites
    sites: {
        village: 'Village',
        keep: 'Keep',
        mageTower: 'Mage Tower',
        monastery: 'Monastery',
        dungeon: 'Dungeon',
        city: 'City',
        ruin: 'Ruin',
        tomb: 'Tomb',
        labyrinth: 'Labyrinth',
        spawningGrounds: 'Spawning Grounds',
        conquered: 'Conquered',
        visited: 'Visited',
        actions: {
            heal: 'Heal',
            recruit: 'Recruit',
            attack: 'Attack',
            train: 'Train',
            learn: 'Learn',
            explore: 'Explore'
        }
    },
    // Enemies
    enemies: {
        orc: 'Orc',
        weakling: 'Weakling',
        guard: 'Guard',
        draconum: 'Draconum',
        robber: 'Robber',
        mage: 'Mage',
        dragon: 'Dragon',
        phantom: 'Phantom',
        golem: 'Golem',
        vampire: 'Vampir',
        necromancer: 'Necromancer',
        elemental: 'Fire Elemental',
        boss: 'Dark Lord',
        dark_lord: 'Dark Lord',
        dragon_lord: 'Dragon King',
        lich_king: 'Lich King',
        dragonlord: 'Dragon King',
        volkare: 'Volkare',
        abilities: {
            descriptions: {
                fortified: 'Fortified: Immune to Ranged Attacks (unless Siege).',
                vampiric: 'Vampiric: Gains Armor equal to wounds dealt to Hero.',
                poison: 'Poison: Wounds go to Discard pile. Double wounds to Units.',
                swift: 'Swift: Requires double Block to block efficiently.',
                brutal: 'Brutal: Deals double damage if not blocked.',
                paralyze: 'Paralyze: If wounded, Hero must discard non-wound cards. Destroys Units.',
                cumbersome: 'Cumbersome: Requires Movement points to reduce Block requirement.',
                assassin: 'Assassin: Damage cannot be assigned to Units.',
                fire: 'Fire Attack: Inefficient to block with non-Ice/Cold Fire.',
                ice: 'Ice Attack: Inefficient to block with non-Fire/Cold Fire.',
                cold_fire: 'Cold Fire Attack: Only efficiently blocked by Cold Fire.',
                physical: 'Physical Attack: A standard attack with no special elemental properties.',
                summoner: 'Summoner: Summons a brown enemy token before blocking phase.',
                elusive: 'Elusive: Higher armor against Ranged attacks.',
                defensive: 'Defensive: Enemies with this ability support each other. When you attack a defensive enemy at a city or keep, adjacent defensive enemies at city and keep locations join the fight.',
                manaburn: 'Mana Burn: Burns 2-4 mana crystals from Hero.',
                boss: 'Boss: A powerful enemy with multiple phases and unique mechanics.'
            }
        }
    },
    // Tutorial
    log: {
        enemyFound: 'Enemy found: {name} (armor: {armor}, attack: {attack})',
        hexSelected: 'Hex selected: {q},{r} - {terrain}',
        woundNotPlayable: 'Wounds cannot be played.',
        cardPlayed: '{name} played: {effect}',
        cardPlayedStrong: '{name} played (strong): {effect}',
        cardSideways: '{name} played sideways: {effect}',
        cardKey: 'Card {key} played (keyboard)',
        turnEnded: 'Turn ended.',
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
            text: 'The orc has armor 3. Click Rage (+2), play a card sideways (+1 attack), then "Attack".',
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
            title: 'For later: strong effects',
            text: 'Shift+click plays a card strong (March: 4 instead of 2). It costs one mana of the card\'s colour from the source at the top right.'
        },
        complete: {
            title: 'Done!',
            text: 'You know the basics. Keep playing or press T to start over.'
        },
        btn: {
            next: 'Next',
            prev: 'Back',
            skip: 'Skip',
            start: 'Done'
        },
        progress: {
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
