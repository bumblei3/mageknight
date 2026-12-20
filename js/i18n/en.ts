/**
 * English (en) Translation File for Mage Knight
 */

const en = {
    // Game Core
    game: {
        title: 'Mage Knight',
        welcome: 'Welcome to Mage Knight!',
        started: 'Game started. Good luck!',
        round: 'Round {round}: {time}',
        day: 'Day',
        night: 'Night',
        victory: 'Victory!',
        defeat: 'Defeat!',
        gameOver: 'Game Over',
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
            endRound: 'End Round',
            attack: 'Attack',
            block: 'Block',
            heal: 'Heal',
            artifactStrong: 'Use Strong',
            artifactUnequip: 'Unequip',
            rest: 'Rest',
            cancel: 'Cancel',
            confirm: 'Confirm',
            close: 'Close',
            settings: 'Settings',
            newGame: 'New Game',
            save: 'Save',
            load: 'Load',
            explore: 'Explore'
        },
        labels: {
            empty: '—',
            fame: 'Fame',
            reputation: 'Reputation',
            armor: 'Armor',
            movement: 'Movement',
            handLimit: 'Hand Limit',
            wounds: 'Wounds',
            crystals: 'Crystals',
            units: 'Units',
            skills: 'Skills',
            equippedArtifact: 'Artifact',
            round: 'Round',
            hero: 'Hero',
            actions: 'Actions',
            manaSource: 'Mana Source',
            log: 'Log',
            deckSize: 'Deck Size',
            unlocked: '{count}/{total} Unlocked ({percent}%)',
            victoryReward: 'Select Reward!',
            artifactFound: 'You found an ancient treasure! Choose an artifact:',
            artifact: 'Artifact',
            ready: 'Ready',
            exhausted: 'Exhausted',
            noUnits: 'No Units',
            noSkills: 'No Skills'
        },
        stats: {
            gamesPlayed: 'Games Played',
            wins: 'Wins',
            losses: 'Losses',
            enemiesDefeated: 'Enemies Defeated (Total)',
            highestLevel: 'Highest Level',
            perfectCombats: 'Perfect Combats'
        },
        actions: {
            confirmMove: 'Confirm Move',
            cancelMove: 'Cancel',
            playBasic: 'Play Basic',
            playStrong: 'Play Strong',
            playSideways: 'Play Sideways',
            skipRanged: 'Skip Ranged',
            skipBlock: 'End Block',
            block: 'Block',
            attack: 'Attack',
            endCombat: 'End Combat',
            explore: 'Explore',
            visit: 'Visit',
            takeMana: 'Take Mana',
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
            attack: 'Attack: play attack cards (highlighted), then execute',
            attackProgress: 'Attack {attack} — play attack cards, then execute',
            attackCanDefeat: 'Attack {attack} — can defeat: {names}',
            combatEnd: 'Combat over — finish',
            combat: 'Combat in progress',
            heal: 'Healing ready — use Heal',
            site: 'Site here — visit/explore',
            explore: 'Unknown land adjacent — explore (2 MP)',
            hasMp: '{points} MP — click a reachable hex · number = cost',
            playCards: 'Play cards: 🟢 move · 🔴 attack · 🔵 block · right-click = sideways',
            rest: 'Wounds? Rest heals and refreshes your hand',
            endTurn: 'Nothing left? End turn for new cards',
            clickHint: 'Click to highlight / execute',
        },
        endTurn: {
            confirmTitle: 'End turn?',
            confirmFooter: 'End turn anyway?',
            hintTitle: '💡 Before you end your turn…',
            dismiss: 'Hide',
            mpLeft: '{points} movement points left',
            healAvailable: 'Healing ready — wounds could be healed',
            siteHere: 'You are on a site — visit first?',
            moveCards: 'Movement cards still in hand',
        },
        cardReasons: {
            wound: 'Wound — occupies this hand slot',
            wrongPhaseBlock: 'Block phase — this card does not block',
            wrongPhaseAttack: 'Attack phase — this card does not attack',
            wrongPhaseRanged: 'Ranged phase — not a ranged/siege card',
            recommendedBlock: 'Recommended: Block',
            recommendedAttack: 'Recommended: Attack',
            recommendedMove: 'Recommended: Move',
            recommendedRanged: 'Recommended: Ranged',
        },
        hints: {
            end: '🏁 Combat ends',
            movement: '👣 {points} points - Click a hex',
            exploration: '🎴 Play cards or move (1-5)',
            moveHint: 'Select target hex, then Enter to confirm',
            rangedHint: 'Highlighted cards = ranged · Space = skip',
            blockHint: 'Highlighted cards = block · then “End Block”',
            attackHint: 'Highlighted cards = attack · Space = execute',
            cardPlayHint: 'Left-click = Basic, Shift+Click = Strong (+Mana)',
            exploreHint: 'Explore site for rewards',
            manaHint: 'Click mana die to collect',
            restHint: 'Rest heals wounds & resets cards',
            shortcut: 'Shortcut',
            damage: 'Assign damage to units or take wounds',
            attack: 'Attack cards are highlighted · Space = execute',
            block: 'Block cards are highlighted · then "End Block"',
        },
        phases: {
            exploration: 'Exploration',
            combat: 'Combat',
            ranged: 'Ranged',
            block: 'Block-Phase',
            attack: 'Attack-Phase',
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
        started: 'Combat started!',
        summoning: '{summoner} summons {summoned}!',
        victory: 'Enemy defeated!',
        wounded: 'You took wounds!',
        blocked: 'Attack blocked!',
        damage: 'Dealt {amount} damage',
        fameGained: 'Gained +{amount} Fame',
        enemyDefeated: '{enemy} defeated!',
        phaseRanged: 'Ranged Phase',
        phaseBlock: 'Block Phase',
        phaseAttack: 'Attack Phase',
        rangedAttack: '{enemy} takes {amount} ranged damage! ({current}/{max} HP)',
        bossDefeated: '🏆 {enemy} defeated in ranged! +{amount} Fame!',
        defeatedInCombat: '{enemy} defeated in {type}!',
        fortifiedImmunity: '{enemy} is fortified and can only be attacked with siege!',
        rangedWeak: 'Ranged too weak ({attack} vs {armor})',
        blockStarted: 'Block phase started.',
        totalDamage: 'Total damage: {amount}',
        alreadyBlocked: 'Enemy already blocked',
        blockSuccess: '{enemy} blocked! {note}',
        blockInefficient: '(Inefficient block!)',
        blockWeak: 'Block too weak ({attack} vs {armor}){note}',
        weakInefficient: ' - Inefficient!',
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
        labyrinthCleared: 'The labyrinth is cleared!',
        spawningCleared: 'The spawning ground is cleared!',
        tombCleared: 'The tomb is cleared!',
        paralyzeDiscard: '{count} cards discarded to paralyze.',
        cumbersomeUsed: '{enemy} had to give up {amount} attack for being cumbersome.',
        cardPlayed: 'Card played: {card}',
        wrongPhaseCard: '{card} has no effect in this combat phase — the card stays in hand. Right-click to play it sideways.',
        sidewaysWrongPhase: 'Sideways in this phase can only be {expected} — the card stays in hand.',
        sidewaysPlayed: '{card} played sideways: +1 {effect}',
        message: 'Combat against {count} enemies!',
        combatEnded: 'Combat ended',
        uiActions: {
            endRanged: 'End Ranged -> Block',
            endBlock: 'End Block -> Damage',
            acceptDamage: 'Accept Damage (Rest on Hero)',
            executeAttack: 'Execute Attack',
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
        dungeonCleared: 'Dungeon cleared! You found an artifact.',
        ruinCleared: 'Ruin cleared! You found a treasure.',
        rewardClaimed: '{card} claimed!',
        siteConquered: '{site} conquered!',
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
        types: {
            action: 'Action',
            spell: 'Spell',
            artifact: 'Artifact',
            wound: 'Wound'
        },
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

    // Achievements
    achievements: {
        first_blood: { name: 'First Blood', desc: 'Defeat your first enemy' },
        slayer: { name: 'Slayer', desc: 'Defeat 10 enemies' },
        perfect_combat: { name: 'Perfect Combat', desc: 'Win a combat without taking wounds' },
        dragon_slayer: { name: 'Dragon Slayer', desc: 'Defeat a dragon' },
        explorer: { name: 'Explorer', desc: 'Explore 3 new tiles' },
        cartographer: { name: 'Cartographer', desc: 'Explore 10 new tiles' },
        site_visitor: { name: 'Site Visitor', desc: 'Visit 5 different sites' },
        level_up: { name: 'Level Up', desc: 'Reach level 2' },
        master: { name: 'Master', desc: 'Reach level 5' },
        deck_builder: { name: 'Deck Builder', desc: 'Collect 20 cards' },
        speed_runner: { name: 'Speed Runner', desc: 'Win in under 20 turns' },
        mana_master: { name: 'Mana Master', desc: 'Use 50 mana dice' },
        card_master: { name: 'Card Master', desc: 'Play 100 cards' },
        survivor: { name: 'Survivor', desc: 'Survive with only 1 HP' },
        pacifist_win: { name: 'Pacifist', desc: 'Win without playing an attack card' }
    },

    // Skills
    skills: {
        flight: { name: 'Flight', desc: 'Ignore movement costs' },
        motivation: { name: 'Motivation', desc: '+2 cards, +1 White Mana' },
        dragon_scales: { name: 'Dragon Scales', desc: '+2 Armor, Fire Resistance' },
        freezing_breath: { name: 'Freezing Breath', desc: 'Freeze enemies' },
        crystal_mastery: { name: 'Crystal Mastery', desc: 'Wild Mana' },
        glittering_fortune: { name: 'Glittering Fortune', desc: 'Round Crystal' },
        siege_mastery: { name: 'Siege Mastery', desc: '+2 Siege' },
        essence_flow: { name: 'Essence Flow', desc: 'Card + Mana' },
        natural_healing: { name: 'Natural Healing', desc: 'Heal Wound' },
        noble_manners: { name: 'Noble Manners', desc: '+2 Influence' },
        avenging_spirit: { name: 'Avenging Spirit', desc: '+2 Attack' },
        header: 'Skills',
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
        fireResist: 'Fire Resistance',
        iceResist: 'Ice Resistance',
        physicalResist: 'Physical Resistance',
        red: 'Red Mana',
        blue: 'Blue Mana',
        green: 'Green Mana',
        white: 'White Mana',
        gold: 'Gold Mana (Wild)',
        black: 'Black Mana',
        none: 'No Mana',
        collected: 'Collected',
        tooltips: {
            red: { title: 'Red Mana', desc: 'Powers up attack and fire spells.' },
            blue: { title: 'Blue Mana', desc: 'Powers up ice spells and block effects.' },
            green: { title: 'Green Mana', desc: 'Powers up movement and heal spells.' },
            white: { title: 'White Mana', desc: 'Powers up influence and spiritual effects.' },
            gold: { title: 'Gold Mana', desc: 'Wild! Can be used as any color (except black). Day only.' },
            black: { title: 'Black Mana', desc: 'Powerful but dangerous mana. Powers up dark spells. Night only.' },
            default: { title: 'Mana', desc: 'Magical energy.' }
        }
    },

    // Terrain
    terrain: {
        plains: { name: 'Plains', desc: 'Open grasslands' },
        forest: { name: 'Forest', desc: 'Dense forest' },
        hills: { name: 'Hills', desc: 'Hilly terrain' },
        mountains: { name: 'Mountains', desc: 'High mountains' },
        desert: { name: 'Desert', desc: 'Arid desert' },
        wasteland: { name: 'Wasteland', desc: 'Cursed wasteland' },
        water: { name: 'Water', desc: 'Water (impassable)' }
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
    // PWA
    pwa: {
        ready_offline: 'Game is now available offline! 🚀'
    },

    // Tutorial
    tutorial: {
        welcome: {
            title: 'Welcome to Mage Knight!',
            text: 'In two turns you learn the essentials: playing cards, moving and fighting. Your goal: defeat the orc on the glowing hex at the top right.'
        },
        hand: {
            title: 'Your cards',
            text: 'Your cards are everything you have: you move, block and attack with them. Green = move, red = attack, blue = block. At the end of a turn you draw back up to 5 cards.'
        },
        playMarch: {
            title: 'Get movement',
            text: 'Click March. It gives you 2 movement points (on the left, next to the footprints).'
        },
        sideways: {
            title: 'The trick: play sideways',
            text: 'The hills cost 3 movement points, you have 2. Any card can be played sideways for +1. Right-click Promise and choose +1 move.'
        },
        move: {
            title: 'Move',
            text: 'Now you have 3 movement points. Click the glowing hills.'
        },
        endTurn: {
            title: 'End the turn',
            text: 'You are done for this turn. Click "End Turn" (or Space). Your remaining cards stay in your hand, you draw up to 5.'
        },
        playStamina: {
            title: 'New turn',
            text: 'You have two new cards. The orc stands right next to you on the plains (cost 2). Click Stamina for 2 movement points.'
        },
        enterFight: {
            title: 'To the orc',
            text: 'Click the orc\'s hex. Entering a hex with an enemy starts a fight.'
        },
        block: {
            title: 'Fight: block',
            text: 'The orc attacks first: 2 damage. Click Determination (+2 block), then "Block done". Blocked damage gives you no wounds.'
        },
        attack: {
            title: 'Fight: attack',
            text: 'Your turn. The orc has armor 3: your attack must reach at least 3. Click Rage (+2), play another card sideways (right-click, +1 attack), then click "Attack".'
        },
        won: {
            title: 'Victory!',
            text: 'The orc is defeated and you gain fame (top). With enough fame you level up and get new skills and cards.'
        },
        strong: {
            title: 'For later: strong effects',
            text: 'Shift+click plays a card strong, e.g. March for 4 instead of 2 movement. It costs one mana of the card\'s color from the mana source at the top right.'
        },
        explore: {
            title: 'For later: explore',
            text: 'In real scenarios unknown land lies at the edge. "Explore" (E key) reveals new hexes: villages, mines, keeps and enemies. That is where the scenario goals are.'
        },
        complete: {
            title: 'Ready!',
            text: 'You know the basics now. Next, pick a scenario; "Mining Expedition" is a good start. Press T to play the tutorial again any time.'
        },
        btn: {
            next: 'Next',
            prev: 'Back',
            skip: 'Skip',
            never: 'Don\'t show again',
            start: 'To the scenarios'
        },
        hint: {
            doIt: '👉 Do it in the game, the tutorial then moves on by itself.'
        },
        confirmLeave: 'Start the tutorial? The current game ends (the last autosave is kept).',
        completed: 'Tutorial completed!'
    }
};

export default en;
