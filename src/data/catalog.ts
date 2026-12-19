// Card catalogue: static data only. Effects (summon/cast behaviour) live in src/engine/effects.ts,
// keyed by the same ids. Generated from the legacy game, then edited by hand.
import type { CardDef } from '../engine/types';

export const CARD_LIST: CardDef[] = [
  // ember
  { id: "e1", el: "ember", name: "Cinder Imp", cost: 1, type: "unit", target: "slot", kw: [], atk: 2, hp: 1, text: "", rarity: "core" },
  { id: "e2", el: "ember", name: "Spark", cost: 1, type: "spell", target: "any", kw: [], text: "Deal 2 damage to an enemy unit or the enemy mage.", rarity: "core" },
  { id: "e3", el: "ember", name: "Flame Hound", cost: 3, type: "unit", target: "slot", kw: ["swift"], atk: 3, hp: 2, text: "", rarity: "core" },
  { id: "e4", el: "ember", name: "Fireball", cost: 4, type: "spell", target: "any", kw: [], text: "Deal {dmg} damage to an enemy unit or the enemy mage. (3 + Ember power)", scale: {"base": 3}, rarity: "core" },
  { id: "e5", el: "ember", name: "Ash Drake", cost: 5, type: "unit", target: "slot", kw: [], atk: 4, hp: 4, text: "Summon: deal 1 damage to every enemy unit.", rarity: "core" },
  { id: "e6", el: "ember", name: "Inferno", cost: 5, type: "spell", target: "none", kw: [], text: "Deal 3 damage to EVERY unit, yours included.", rarity: "core" },
  { id: "e7", el: "ember", name: "Pyre Titan", cost: 7, type: "unit", target: "slot", kw: ["pierce"], atk: 6, hp: 6, text: "", rarity: "core" },
  { id: "x_kindle", el: "ember", name: "Kindle", cost: 1, type: "spell", target: "none", kw: [], text: "Gain 2 mana this turn. Your mage takes 2 damage.", rarity: "rare" },
  { id: "x_brute", el: "ember", name: "Magma Brute", cost: 5, type: "unit", target: "slot", kw: [], atk: 5, hp: 5, text: "Summon: deal 3 damage to the unit across.", rarity: "rare" },
  { id: "e8", el: "ember", name: "Ember Acolyte", cost: 2, type: "unit", target: "slot", kw: [], atk: 2, hp: 3, text: "Summon: deal 1 damage to the enemy mage.", rarity: "extra" },
  { id: "e9", el: "ember", name: "Flare Lance", cost: 2, type: "spell", target: "any", kw: [], text: "Deal 3 damage to an enemy unit or the enemy mage.", rarity: "extra" },
  { id: "e10", el: "ember", name: "Blaze Warden", cost: 4, type: "unit", target: "slot", kw: ["pierce"], atk: 4, hp: 4, text: "", rarity: "extra" },
  { id: "e11", el: "ember", name: "Volcano Wyrm", cost: 6, type: "unit", target: "slot", kw: [], atk: 6, hp: 5, text: "Summon: deal 2 damage to the enemy mage.", rarity: "extra" },
  { id: "e12", el: "ember", name: "Ashen Husk", cost: 2, type: "unit", target: "slot", kw: [], atk: 2, hp: 2, text: "Death: deal 2 damage to the enemy mage.", rarity: "extra" },
  { id: "e13", el: "ember", name: "Powder Keg", cost: 1, type: "unit", target: "slot", kw: [], atk: 1, hp: 1, text: "Death: deal 2 damage to a random enemy unit.", rarity: "extra" },
  { id: "e14", el: "ember", name: "Scorch", cost: 1, type: "spell", target: "enemyUnit", kw: [], text: "Scorch an enemy unit: it burns each turn, 1 more every turn (max 5).", rarity: "core" },
  { id: "e15", el: "ember", name: "Cinderbrand", cost: 3, type: "unit", target: "slot", kw: [], atk: 2, hp: 3, text: "Summon: Scorch the enemy unit across.", rarity: "core" },
  { id: "e16", el: "ember", name: "Ashfall", cost: 2, type: "spell", target: "any", kw: [], text: "Needs attunement. Each side loses 1 attunement and 1 max mana. Deal 2 damage to an enemy unit or mage.", rarity: "core" },
  { id: "e17", el: "ember", name: "Blood Pyre", cost: 3, type: "spell", target: "any", kw: [], text: "Deal 6 damage to an enemy unit or the enemy mage. Your mage takes 3.", rarity: "extra" },
  { id: "e18", el: "ember", name: "Smoldering Wyrm", cost: 5, type: "unit", target: "slot", kw: [], atk: 4, hp: 5, text: "End of your turn: Scorch the enemy unit across.", rarity: "extra" },
  // tide
  { id: "t1", el: "tide", name: "Brook Sprite", cost: 2, type: "unit", target: "slot", kw: [], atk: 1, hp: 3, text: "Summon: draw a card. (Draws once a turn.)", rarity: "core" },
  { id: "t2", el: "tide", name: "Brine Sting", cost: 1, type: "spell", target: "enemyUnit", kw: [], text: "Poison an enemy unit 1, then deal 1 damage to it.", rarity: "core" },
  { id: "t3", el: "tide", name: "Riptide", cost: 2, type: "spell", target: "enemyUnit", kw: [], text: "Withdraw an enemy unit: return it to its owner's hand.", rarity: "core" },
  { id: "t4", el: "tide", name: "Mirror Pool", cost: 3, type: "spell", target: "none", kw: [], text: "Draw 2 cards. (Draws once a turn.)", rarity: "core" },
  { id: "t5", el: "tide", name: "Tidecaller", cost: 4, type: "unit", target: "slot", kw: [], atk: 3, hp: 4, text: "Summon: Poison 2 the unit across.", rarity: "core" },
  { id: "t6", el: "tide", name: "Leviathan", cost: 6, type: "unit", target: "slot", kw: [], atk: 5, hp: 8, text: "", rarity: "core" },
  { id: "t7", el: "tide", name: "Maelstrom", cost: 6, type: "spell", target: "none", kw: [], text: "Withdraw EVERY unit to its owner's hand (lost if that hand is full).", rarity: "core" },
  { id: "x_stillwaters", el: "tide", name: "Still Waters", cost: 4, type: "spell", target: "none", kw: [], text: "Poison 1 every enemy unit. Cleanse your units and heal your mage 4.", rarity: "rare" },
  { id: "t8", el: "tide", name: "Kelp Lurker", cost: 2, type: "unit", target: "slot", kw: [], atk: 1, hp: 3, text: "Summon: Poison 1 the unit across.", rarity: "extra" },
  { id: "t9", el: "tide", name: "Undertow", cost: 4, type: "spell", target: "enemyUnit", kw: [], text: "Deal 2 damage to an enemy unit. Draw a card. (Draws once a turn.)", rarity: "extra" },
  { id: "t10", el: "tide", name: "Coral Sentinel", cost: 3, type: "unit", target: "slot", kw: [], atk: 2, hp: 4, text: "Summon: heal your mage 2 and cleanse your units.", rarity: "extra" },
  { id: "t11", el: "tide", name: "Deep Oracle", cost: 5, type: "unit", target: "slot", kw: [], atk: 3, hp: 5, text: "Summon: draw a card. (Draws once a turn.)", rarity: "extra" },
  { id: "t12", el: "tide", name: "Brine Acolyte", cost: 3, type: "unit", target: "slot", kw: [], atk: 1, hp: 4, text: "End of your turn: heal your mage 1.", rarity: "extra" },
  { id: "x_geyser", el: "tide", name: "Geyser", cost: 3, type: "spell", target: "enemyUnit", kw: [], text: "Deal 3 damage to an enemy unit. Flow: Poison it 2. Ebb: draw a card.", rarity: "rare" },
  { id: "t13", el: "tide", name: "Mirrorscale", cost: 3, type: "unit", target: "slot", kw: ["reflect"], atk: 2, hp: 4, text: "", rarity: "core" },
  { id: "t14", el: "tide", name: "Reflecting Pool", cost: 1, type: "spell", target: "ownUnit", kw: [], text: "Give one of your units Reflect and +2 life.", rarity: "extra" },
  { id: "t15", el: "tide", name: "Ebbtide Shaman", cost: 3, type: "unit", target: "slot", kw: [], atk: 2, hp: 3, text: "Summon: Flow: Poison 2 the unit across. Ebb: heal your mage 3.", rarity: "core" },
  { id: "t16", el: "tide", name: "Moonpull", cost: 2, type: "spell", target: "enemyUnit", kw: [], text: "Flow: deal 3 damage to an enemy unit. Ebb: Poison it 3.", rarity: "extra" },
  // gale
  { id: "g1", el: "gale", name: "Wisp", cost: 1, type: "unit", target: "slot", kw: ["soar"], atk: 1, hp: 2, text: "", rarity: "core" },
  { id: "g2", el: "gale", name: "Gust", cost: 1, type: "spell", target: "move", kw: [], text: "Move one of your units to an empty slot. It can strike this turn. Draw a card. (Draws once a turn.)", rarity: "core" },
  { id: "g3", el: "gale", name: "Hawk Rider", cost: 3, type: "unit", target: "slot", kw: ["swift", "soar"], atk: 2, hp: 3, text: "", rarity: "core" },
  { id: "g4", el: "gale", name: "Thunderclap", cost: 3, type: "spell", target: "enemyUnit", kw: [], text: "Deal 2 damage to an enemy unit and to the units beside it.", rarity: "core" },
  { id: "g5", el: "gale", name: "Tailwind", cost: 4, type: "spell", target: "none", kw: [], text: "All your units strike right now, even ones just summoned.", rarity: "core" },
  { id: "g6", el: "gale", name: "Storm Roc", cost: 5, type: "unit", target: "slot", kw: ["soar"], atk: 4, hp: 5, text: "", rarity: "core" },
  { id: "g7", el: "gale", name: "Tempest Djinn", cost: 7, type: "unit", target: "slot", kw: ["soar", "swift"], atk: 5, hp: 5, text: "", rarity: "core" },
  { id: "x_skyblade", el: "gale", name: "Skyblade", cost: 3, type: "unit", target: "slot", kw: ["soar", "swift"], atk: 3, hp: 1, text: "", rarity: "rare" },
  { id: "x_oblivion", el: "gale", name: "Oblivion", cost: 5, type: "spell", target: "enemyUnit", kw: [], text: "Destroy an enemy unit.", rarity: "rare" },
  { id: "g8", el: "gale", name: "Zephyr Scout", cost: 2, type: "unit", target: "slot", kw: ["swift"], atk: 3, hp: 1, text: "", rarity: "extra" },
  { id: "g9", el: "gale", name: "Updraft", cost: 1, type: "spell", target: "ownUnit", kw: [], text: "Give one of your units +1 attack and Soar.", rarity: "extra" },
  { id: "g10", el: "gale", name: "Cyclone", cost: 4, type: "spell", target: "none", kw: [], text: "Deal 1 damage to every enemy unit. Draw a card. (Draws once a turn.)", rarity: "extra" },
  { id: "g11", el: "gale", name: "Gale Harrier", cost: 4, type: "unit", target: "slot", kw: ["soar"], atk: 3, hp: 4, text: "", rarity: "extra" },
  { id: "g12", el: "gale", name: "Quickening", cost: 2, type: "spell", target: "none", kw: [], text: "Cards cost 1 less this turn (at least 1; at most 2 less in total).", rarity: "extra" },
  { id: "x_squall", el: "gale", name: "Squall Kite", cost: 2, type: "unit", target: "slot", kw: ["soar"], atk: 2, hp: 2, text: "Summon: draw a card. (Draws once a turn.)", rarity: "rare" },
  { id: "g13", el: "gale", name: "Windscry", cost: 1, type: "spell", target: "none", kw: [], text: "Draw the costliest of your top 3 cards; the rest go to the bottom. (Draws once a turn.)", rarity: "core" },
  { id: "g14", el: "gale", name: "Second Wind", cost: 2, type: "spell", target: "none", kw: [], text: "Shuffle your hand into your deck and draw that many plus one. (Draws once a turn.)", rarity: "extra" },
  { id: "g15", el: "gale", name: "Recall", cost: 1, type: "spell", target: "ownUnit", kw: [], text: "Return one of your units to your hand. Gain 1 mana.", rarity: "core" },
  { id: "g16", el: "gale", name: "Downdraft", cost: 2, type: "spell", target: "enemyUnit", kw: [], text: "Push an enemy unit to an empty slot beside it and deal 2 damage. If it can't move, deal 4.", rarity: "core" },
  // stone
  { id: "s1", el: "stone", name: "Pebble Golem", cost: 1, type: "unit", target: "slot", kw: [], atk: 1, hp: 3, text: "", rarity: "core" },
  { id: "s2", el: "stone", name: "Harden", cost: 1, type: "spell", target: "ownUnit", kw: [], text: "Give one of your units +1 attack and +3 life.", rarity: "core" },
  { id: "s3", el: "stone", name: "Bulwark", cost: 2, type: "unit", target: "slot", kw: ["ward"], atk: 0, hp: 6, text: "", rarity: "core" },
  { id: "s4", el: "stone", name: "Mossback", cost: 3, type: "unit", target: "slot", kw: ["regen"], atk: 2, hp: 5, text: "", rarity: "core" },
  { id: "s5", el: "stone", name: "Rockslide", cost: 3, type: "spell", target: "enemyUnit", kw: [], text: "Deal {dmg} damage to an enemy unit. (2 + Stone power)", scale: {"base": 2}, rarity: "core" },
  { id: "s6", el: "stone", name: "Quake", cost: 5, type: "spell", target: "none", kw: [], text: "Deal 2 damage to every enemy unit. Your units gain +2 life.", rarity: "core" },
  { id: "s7", el: "stone", name: "Mountain Giant", cost: 7, type: "unit", target: "slot", kw: ["ward"], atk: 5, hp: 9, text: "", rarity: "core" },
  { id: "x_shell", el: "stone", name: "Ancient Shell", cost: 4, type: "unit", target: "slot", kw: ["ward", "regen"], atk: 1, hp: 7, text: "", rarity: "rare" },
  { id: "s8", el: "stone", name: "Sapling", cost: 2, type: "unit", target: "slot", kw: ["regen"], atk: 2, hp: 4, text: "", rarity: "extra" },
  { id: "s9", el: "stone", name: "Stoneskin", cost: 3, type: "spell", target: "none", kw: [], text: "Your units gain +1 attack and +1 life.", rarity: "extra" },
  { id: "s10", el: "stone", name: "Crag Sentry", cost: 4, type: "unit", target: "slot", kw: ["ward"], atk: 3, hp: 6, text: "", rarity: "extra" },
  { id: "s11", el: "stone", name: "Elder Treant", cost: 6, type: "unit", target: "slot", kw: ["regen"], atk: 4, hp: 7, text: "", rarity: "extra" },
  { id: "s12", el: "stone", name: "Mana Geode", cost: 3, type: "unit", target: "slot", kw: [], atk: 0, hp: 4, text: "Start of your turn: gain 1 mana this turn.", rarity: "extra" },
  { id: "x_cliff", el: "stone", name: "Cliffwarden", cost: 5, type: "unit", target: "slot", kw: ["ward"], atk: 4, hp: 6, text: "", rarity: "rare" },
  { id: "s13", el: "stone", name: "Ley Shaper", cost: 3, type: "unit", target: "slot", kw: [], atk: 1, hp: 4, text: "Summon: gain 1 Stone attunement (+1 max mana).", rarity: "core" },
  { id: "s14", el: "stone", name: "Deep Roots", cost: 2, type: "spell", target: "none", kw: [], text: "Gain 1 Stone attunement (+1 max mana) and heal your mage 2.", rarity: "extra" },
  { id: "s15", el: "stone", name: "Living Rock", cost: 2, type: "unit", target: "slot", kw: [], atk: 1, hp: 3, text: "Start of your turn: gains +1 attack and +1 life.", rarity: "core" },
  { id: "s16", el: "stone", name: "Rampart", cost: 2, type: "spell", target: "ownUnit", kw: [], text: "Give one of your units Ward and +3 life.", rarity: "core" },
  // frost
  { id: "f1", el: "frost", name: "Rime Sprite", cost: 1, type: "unit", target: "slot", kw: [], atk: 2, hp: 2, text: "", rarity: "core" },
  { id: "f2", el: "frost", name: "Cold Snap", cost: 1, type: "spell", target: "enemyUnit", kw: [], text: "Freeze an enemy unit. It skips its next strike.", rarity: "core" },
  { id: "f3", el: "frost", name: "Icicle", cost: 2, type: "spell", target: "any", kw: [], text: "Deal 2 damage to an enemy unit or the enemy mage. 4 if the target unit is frozen.", rarity: "core" },
  { id: "f4", el: "frost", name: "Shatter", cost: 2, type: "spell", target: "frozenUnit", kw: [], text: "Deal 5 damage to a frozen enemy unit.", rarity: "core" },
  { id: "f5", el: "frost", name: "Glacier Guard", cost: 3, type: "unit", target: "slot", kw: ["ward"], atk: 2, hp: 6, text: "", rarity: "core" },
  { id: "f6", el: "frost", name: "Frostbite", cost: 2, type: "spell", target: "enemyUnit", kw: [], text: "Slow an enemy unit: its next strike deals 2 less.", rarity: "core" },
  { id: "f7", el: "frost", name: "Snow Wolf", cost: 3, type: "unit", target: "slot", kw: [], atk: 3, hp: 3, text: "Summon: freeze the enemy unit across.", rarity: "core" },
  { id: "f8", el: "frost", name: "Blizzard", cost: 5, type: "spell", target: "none", kw: [], text: "Freeze every enemy unit and deal 1 damage to each.", rarity: "extra" },
  { id: "f9", el: "frost", name: "Ice Wraith", cost: 4, type: "unit", target: "slot", kw: ["soar"], atk: 3, hp: 5, text: "Summon: slow the enemy unit across.", rarity: "extra" },
  { id: "f10", el: "frost", name: "Permafrost Titan", cost: 7, type: "unit", target: "slot", kw: [], atk: 5, hp: 8, text: "Summon: freeze every enemy unit.", rarity: "extra" },
  { id: "f11", el: "frost", name: "Winter's Grasp", cost: 4, type: "spell", target: "none", kw: [], text: "Deal 3 damage to every frozen enemy unit.", rarity: "extra" },
  // storm
  { id: "w1", el: "storm", name: "Spark Wisp", cost: 1, type: "unit", target: "slot", kw: ["swift"], atk: 1, hp: 1, text: "", rarity: "core" },
  { id: "w2", el: "storm", name: "Thunderbolt", cost: 2, type: "spell", target: "any", kw: [], text: "Deal 4 damage to an enemy unit or the enemy mage. Overload 1.", rarity: "core" },
  { id: "w3", el: "storm", name: "Chain Lightning", cost: 3, type: "spell", target: "any", kw: [], text: "Deal 3 damage to the target, then 2 to a random other enemy unit, then 1 to another.", rarity: "core" },
  { id: "w4", el: "storm", name: "Storm Caller", cost: 3, type: "unit", target: "slot", kw: [], atk: 2, hp: 3, text: "Summon: deal 1 damage to a random enemy unit.", rarity: "core" },
  { id: "w5", el: "storm", name: "Scatterbolt", cost: 2, type: "spell", target: "none", kw: [], text: "Three bolts of 1 damage, each at a random enemy unit or the enemy mage.", rarity: "core" },
  { id: "w6", el: "storm", name: "Skyfork Hawk", cost: 5, type: "unit", target: "slot", kw: ["swift"], atk: 4, hp: 3, text: "", rarity: "core" },
  { id: "w7", el: "storm", name: "Tempest Mage", cost: 4, type: "unit", target: "slot", kw: [], atk: 3, hp: 3, text: "End of your turn: 1 damage to a random enemy unit or the enemy mage.", rarity: "core" },
  { id: "w8", el: "storm", name: "Overcharge", cost: 1, type: "spell", target: "none", kw: [], text: "Gain 3 mana this turn. Overload 2.", rarity: "extra" },
  { id: "w9", el: "storm", name: "Lightning Rod", cost: 2, type: "unit", target: "slot", kw: ["ward"], atk: 0, hp: 4, text: "Death: deal 2 damage to a random enemy unit.", rarity: "extra" },
  { id: "w10", el: "storm", name: "Stormfront", cost: 6, type: "spell", target: "none", kw: [], text: "Deal 2 damage to every enemy unit and the enemy mage. Overload 2.", rarity: "extra" },
  { id: "w11", el: "storm", name: "Thunderlord", cost: 7, type: "unit", target: "slot", kw: ["pierce"], atk: 6, hp: 5, text: "Summon: deal 3 damage to a random enemy unit. Overload 1.", rarity: "extra" },
  // ---------- species (Cycle 5): extra rarity, any deck of their elements ----------
  // Dwarfs: Stone + Ember, Shieldwall
  { id: "dw1", el: "stone", name: "Dwarf Shieldbearer", cost: 2, type: "unit", target: "slot", kw: ["shieldwall", "ward"], atk: 1, hp: 4, text: "", rarity: "extra", species: "dwarf" },
  { id: "dw2", el: "ember", name: "Forge Guard", cost: 3, type: "unit", target: "slot", kw: ["shieldwall"], atk: 3, hp: 3, text: "", rarity: "extra", species: "dwarf" },
  { id: "dw3", el: "stone", name: "Runesmith", cost: 3, type: "unit", target: "slot", kw: ["shieldwall"], atk: 2, hp: 4, text: "When you Attune: gains +1 attack and +1 life.", rarity: "extra", species: "dwarf" },
  { id: "dw4", el: "ember", name: "Hearth Thane", cost: 5, type: "unit", target: "slot", kw: ["shieldwall"], atk: 4, hp: 5, text: "Summon: your other Dwarfs gain +1 attack.", rarity: "extra", species: "dwarf" },
  // Elves: Gale + Tide, Volley
  { id: "el1", el: "gale", name: "Elf Archer", cost: 2, type: "unit", target: "slot", kw: ["volley"], atk: 2, hp: 2, text: "", rarity: "extra", species: "elf" },
  { id: "el2", el: "tide", name: "Glade Warden", cost: 3, type: "unit", target: "slot", kw: ["volley"], atk: 2, hp: 4, text: "", rarity: "extra", species: "elf" },
  { id: "el3", el: "gale", name: "Sylvan Marksman", cost: 4, type: "unit", target: "slot", kw: ["volley"], atk: 2, hp: 3, text: "+1 attack for every 2 cards in your hand (max +2).", rarity: "extra", species: "elf" },
  { id: "el4", el: "tide", name: "Mistweaver", cost: 3, type: "unit", target: "slot", kw: ["volley"], atk: 1, hp: 3, text: "Summon: draw a card for each other Elf you have (max 2). (Draws once a turn.)", rarity: "extra", species: "elf" },
  // Orcs: Ember + Storm, Warband
  { id: "or1", el: "ember", name: "Orc Raider", cost: 1, type: "unit", target: "slot", kw: ["warband"], atk: 2, hp: 1, text: "", rarity: "extra", species: "orc" },
  { id: "or2", el: "storm", name: "Storm Reaver", cost: 3, type: "unit", target: "slot", kw: ["warband", "swift"], atk: 2, hp: 3, text: "", rarity: "extra", species: "orc" },
  { id: "or3", el: "ember", name: "Bloodrage Brute", cost: 4, type: "unit", target: "slot", kw: ["warband"], atk: 3, hp: 5, text: "+2 attack while your mage has 20 life or less.", rarity: "extra", species: "orc" },
  { id: "or4", el: "storm", name: "Warchief Grol", cost: 6, type: "unit", target: "slot", kw: ["warband"], atk: 5, hp: 5, text: "Summon: your other Orcs can strike this turn.", rarity: "extra", species: "orc" },
  // Beasts: Gale + Stone + Frost, Pack
  { id: "bs1", el: "stone", name: "Timber Wolf", cost: 2, type: "unit", target: "slot", kw: ["pack"], atk: 2, hp: 3, text: "", rarity: "extra", species: "beast" },
  { id: "bs2", el: "frost", name: "Frost Lynx", cost: 3, type: "unit", target: "slot", kw: ["pack", "swift"], atk: 3, hp: 2, text: "", rarity: "extra", species: "beast" },
  { id: "bs3", el: "gale", name: "Hunting Hawk", cost: 2, type: "unit", target: "slot", kw: ["pack", "soar"], atk: 2, hp: 1, text: "", rarity: "extra", species: "beast" },
  { id: "bs4", el: "stone", name: "Cave Bear", cost: 5, type: "unit", target: "slot", kw: ["pack"], atk: 4, hp: 6, text: "Summon: Beasts beside it gain +1 attack and +1 life.", rarity: "extra", species: "beast" },
  { id: "bs5", el: "frost", name: "Snow Stalker", cost: 4, type: "unit", target: "slot", kw: ["pack"], atk: 3, hp: 4, text: "Summon: Slow the enemy unit across.", rarity: "extra", species: "beast" },
  // Tidefolk: Tide + Frost + Storm, Current
  { id: "tf1", el: "tide", name: "Reef Skirmisher", cost: 2, type: "unit", target: "slot", kw: ["current"], atk: 2, hp: 2, text: "Summon: Flow: Poison 1 the unit across. Ebb: gains +2 life.", rarity: "extra", species: "tidefolk" },
  { id: "tf2", el: "frost", name: "Rime Siren", cost: 3, type: "unit", target: "slot", kw: ["current"], atk: 2, hp: 3, text: "Summon: Flow: Freeze the unit across. Ebb: draw a card. (Draws once a turn.)", rarity: "extra", species: "tidefolk" },
  { id: "tf3", el: "storm", name: "Surge Trident", cost: 4, type: "unit", target: "slot", kw: ["current"], atk: 3, hp: 3, text: "End of your turn: Flow: 2 damage to a random enemy unit. Ebb: Poison 1 a random enemy unit.", rarity: "extra", species: "tidefolk" },
  { id: "tf4", el: "tide", name: "Deepcurrent Oracle", cost: 5, type: "unit", target: "slot", kw: ["current"], atk: 3, hp: 5, text: "Start of your turn: Flow: heal your mage 2. Ebb: gain 1 mana this turn.", rarity: "extra", species: "tidefolk" },
  // Counters to species stacking
  { id: "w12", el: "storm", name: "Fracture", cost: 3, type: "spell", target: "none", kw: [], text: "Deal 2 damage to each enemy unit that shares a species with another enemy unit.", rarity: "extra" },
  // Ogres (Cycle 9): unlocked in the Rimeforge Hollows. In hand, an Ogre costs 1 less for each of your Ogres that has fallen (max 3).
  { id: "og1", el: "ember", name: "Ogre Glutton", cost: 4, type: "unit", target: "slot", kw: ["hunger"], atk: 3, hp: 5, text: "", rarity: "extra", species: "ogre", campaign: "Rimeforge Hollows" },
  { id: "og2", el: "frost", name: "Rime Ogre", cost: 5, type: "unit", target: "slot", kw: ["hunger"], atk: 4, hp: 6, text: "Summon: freeze the enemy unit across.", rarity: "extra", species: "ogre", campaign: "Rimeforge Hollows" },
  { id: "og3", el: "ember", name: "Ogre Chieftain", cost: 7, type: "unit", target: "slot", kw: ["hunger"], atk: 6, hp: 8, text: "Summon: deal 2 damage to the enemy unit across.", rarity: "rare", species: "ogre", campaign: "Rimeforge Hollows" },
  { id: "og4", el: "ember", name: "Feast", cost: 2, type: "spell", target: "ownUnit", kw: [], text: "Destroy one of your units. Draw 2 cards.", rarity: "extra", campaign: "Rimeforge Hollows" },
  { id: "x_rimeheart", el: "frost", name: "Rimeheart Golem", cost: 5, type: "unit", target: "slot", kw: ["ward"], atk: 3, hp: 7, text: "Summon: freeze the enemy unit across and the ones beside it.", rarity: "rare", campaign: "Rimeforge Hollows" },
  { id: "x_forgeheart", el: "ember", name: "Forgeheart", cost: 6, type: "spell", target: "none", kw: [], text: "Deal 3 damage to every enemy unit. Each of your Hunger units grows +1/+1.", rarity: "rare", campaign: "Rimeforge Hollows" },
  // Spirits (Cycle 9): unlocked in the Mistral Shoals. Echo: the first time one dies it returns to your hand as its Echo.
  { id: "sp1", el: "gale", name: "Drifting Wisp", cost: 2, type: "unit", target: "slot", kw: ["echo", "soar"], atk: 2, hp: 1, text: "", rarity: "extra", species: "spirit", campaign: "Mistral Shoals" },
  { id: "sp2", el: "storm", name: "Storm Shade", cost: 3, type: "unit", target: "slot", kw: ["echo", "swift"], atk: 3, hp: 2, text: "", rarity: "extra", species: "spirit", campaign: "Mistral Shoals" },
  { id: "sp3", el: "gale", name: "Mourning Gale", cost: 4, type: "unit", target: "slot", kw: ["echo", "soar"], atk: 3, hp: 3, text: "Summon: draw a card. (Draws once a turn.)", rarity: "extra", species: "spirit", campaign: "Mistral Shoals" },
  { id: "sp4", el: "storm", name: "Banshee Squall", cost: 5, type: "unit", target: "slot", kw: ["echo"], atk: 4, hp: 3, text: "Summon: deal 1 damage to each enemy unit.", rarity: "extra", species: "spirit", campaign: "Mistral Shoals" },
  { id: "sp5", el: "gale", name: "Seance", cost: 2, type: "spell", target: "none", kw: [], text: "Return the last unit that fell on your side to your hand.", rarity: "extra", campaign: "Mistral Shoals" },
  { id: "x_mistveil", el: "gale", name: "Mistveil", cost: 3, type: "spell", target: "enemyUnit", kw: [], text: "Withdraw an enemy unit. Draw a card.", rarity: "rare", campaign: "Mistral Shoals" },
  { id: "x_tidewraith", el: "tide", name: "Tidewraith", cost: 6, type: "unit", target: "slot", kw: ["echo", "soar"], atk: 5, hp: 5, text: "Summon: withdraw the enemy unit across.", rarity: "rare", species: "spirit", campaign: "Mistral Shoals" },
  // Verdant (Cycle 9): unlocked in the Greenmarrow. Seed: a Seedling grows where one falls.
  { id: "vd1", el: "stone", name: "Thornling", cost: 1, type: "unit", target: "slot", kw: ["seed"], atk: 1, hp: 2, text: "", rarity: "extra", species: "verdant", campaign: "Greenmarrow" },
  { id: "vd2", el: "stone", name: "Mossback", cost: 3, type: "unit", target: "slot", kw: ["seed", "regen"], atk: 2, hp: 4, text: "", rarity: "extra", species: "verdant", campaign: "Greenmarrow" },
  { id: "vd3", el: "tide", name: "Bloomcaller", cost: 3, type: "unit", target: "slot", kw: ["seed"], atk: 2, hp: 3, text: "Summon: each of your Seedlings gains +1/+1.", rarity: "extra", species: "verdant", campaign: "Greenmarrow" },
  { id: "vd4", el: "stone", name: "Elder Oak", cost: 6, type: "unit", target: "slot", kw: ["seed", "ward"], atk: 4, hp: 7, text: "", rarity: "extra", species: "verdant", campaign: "Greenmarrow" },
  { id: "vd5", el: "tide", name: "Overgrowth", cost: 2, type: "spell", target: "none", kw: [], text: "Plant a Seedling in up to 2 of your empty slots.", rarity: "extra", campaign: "Greenmarrow" },
  { id: "x_heartwood", el: "stone", name: "Heartwood", cost: 5, type: "unit", target: "slot", kw: ["seed"], atk: 3, hp: 6, text: "Summon: plant a Seedling in each empty slot beside it.", rarity: "rare", species: "verdant", campaign: "Greenmarrow" },
  { id: "x_verdantcrown", el: "tide", name: "Verdant Crown", cost: 4, type: "spell", target: "none", kw: [], text: "Each of your Seedlings gains +2/+2. Draw a card.", rarity: "rare", campaign: "Greenmarrow" },
  // Drakes (Cycle 9): unlocked in the Stormcrown Eyries. Hoard: cheaper for each other Drake in hand.
  { id: "dr1", el: "gale", name: "Gale Whelp", cost: 2, type: "unit", target: "slot", kw: ["hoard", "soar"], atk: 2, hp: 2, text: "", rarity: "extra", species: "drake", campaign: "Stormcrown Eyries" },
  { id: "dr2", el: "storm", name: "Thunder Drake", cost: 4, type: "unit", target: "slot", kw: ["hoard", "soar"], atk: 3, hp: 4, text: "Summon: deal 2 damage to the enemy unit across.", rarity: "extra", species: "drake", campaign: "Stormcrown Eyries" },
  { id: "dr3", el: "gale", name: "Skyfire Drake", cost: 5, type: "unit", target: "slot", kw: ["hoard", "soar", "swift"], atk: 4, hp: 4, text: "", rarity: "extra", species: "drake", campaign: "Stormcrown Eyries" },
  { id: "dr4", el: "storm", name: "Elder Wyrm", cost: 7, type: "unit", target: "slot", kw: ["hoard", "soar"], atk: 6, hp: 7, text: "Summon: deal 1 damage to each enemy unit and the enemy mage.", rarity: "extra", species: "drake", campaign: "Stormcrown Eyries" },
  { id: "dr5", el: "storm", name: "Clutch", cost: 3, type: "spell", target: "none", kw: [], text: "Add two Gale Whelps to your hand.", rarity: "extra", campaign: "Stormcrown Eyries" },
  { id: "x_stormheart", el: "storm", name: "Stormheart Drake", cost: 6, type: "unit", target: "slot", kw: ["hoard", "soar"], atk: 5, hp: 5, text: "Summon: your other Drakes gain +1/+1.", rarity: "rare", species: "drake", campaign: "Stormcrown Eyries" },
  { id: "x_skycrown", el: "gale", name: "Skycrown", cost: 3, type: "spell", target: "none", kw: [], text: "Each of your Soar units gains +1/+1. Draw a card.", rarity: "rare", campaign: "Stormcrown Eyries" },
  { id: "e19", el: "ember", name: "Infighting", cost: 2, type: "spell", target: "none", kw: [], text: "Deal 3 damage to each enemy unit beside a unit of its own species.", rarity: "extra" },
  // ---------- schools (Cycle 5): cost charge (Summoning, Holy) or life (Shadow), never mana ----------
  // Summoning: +1 charge whenever any unit enters play
  { id: "su1", el: "gale", name: "Spirit Wolf", cost: 2, type: "unit", target: "slot", kw: [], atk: 2, hp: 2, text: "", rarity: "extra", school: "summoning" },
  { id: "su2", el: "gale", name: "Mirror Image", cost: 3, type: "spell", target: "ownUnit", kw: [], text: "Conjure a fresh copy of one of your units into the nearest empty slot.", rarity: "extra", school: "summoning" },
  { id: "su3", el: "gale", name: "Call the Swarm", cost: 4, type: "spell", target: "none", kw: [], text: "Conjure a 1/1 Soar Wispling into each of your first two empty slots.", rarity: "extra", school: "summoning" },
  { id: "su4", el: "gale", name: "Bound Elemental", cost: 6, type: "unit", target: "slot", kw: ["ward"], atk: 5, hp: 6, text: "", rarity: "extra", school: "summoning" },
  { id: "su5", el: "gale", name: "Summoner's Focus", cost: 1, type: "spell", target: "none", kw: [], text: "Draw a card. (Draws once a turn.)", rarity: "extra", school: "summoning" },
  // Shadow: pay life (you must stay at 1 or more)
  { id: "sh1", el: "ember", name: "Shadow Bolt", cost: 3, type: "spell", target: "any", kw: [], text: "Deal 4 damage to an enemy unit or the enemy mage.", rarity: "extra", school: "shadow" },
  { id: "sh2", el: "ember", name: "Wither", cost: 2, type: "spell", target: "enemyUnit", kw: [], text: "An enemy unit loses 2 attack for good.", rarity: "extra", school: "shadow" },
  { id: "sh3", el: "ember", name: "Raise Dead", cost: 4, type: "spell", target: "slot", kw: [], text: "Raise a 3/3 Risen in one of your empty slots.", rarity: "extra", school: "shadow" },
  { id: "sh4", el: "ember", name: "Blood Pact", cost: 5, type: "spell", target: "none", kw: [], text: "Draw 2 cards. (Draws once a turn.)", rarity: "extra", school: "shadow" },
  { id: "sh5", el: "ember", name: "Life Leech", cost: 3, type: "unit", target: "slot", kw: [], atk: 2, hp: 3, text: "End of your turn: deal 1 damage to the enemy mage and heal your mage 1.", rarity: "extra", school: "shadow" },
  // Holy: +1 charge per point you heal or prevent
  { id: "ho1", el: "tide", name: "Mending Light", cost: 1, type: "spell", target: "none", kw: [], text: "Heal your mage 3.", rarity: "extra", school: "holy" },
  { id: "ho2", el: "tide", name: "Aegis", cost: 1, type: "spell", target: "ownUnit", kw: [], text: "Shield one of your units: the next damage to it is prevented.", rarity: "extra", school: "holy" },
  { id: "ho3", el: "tide", name: "Radiance", cost: 2, type: "spell", target: "none", kw: [], text: "Heal your mage 4 and each of your units 2.", rarity: "extra", school: "holy" },
  { id: "ho4", el: "tide", name: "Guardian Angel", cost: 3, type: "unit", target: "slot", kw: ["ward"], atk: 2, hp: 5, text: "Summon: Shield the units beside it.", rarity: "extra", school: "holy" },
  { id: "ho5", el: "tide", name: "Resurrection", cost: 4, type: "spell", target: "slot", kw: [], text: "Return the last unit that fell on your side to one of your empty slots, at full life.", rarity: "extra", school: "holy" },
  // Chrono school (Cycle 9): learned at the Chrono trial in the Mistral Shoals. Costs charge, banked from unspent mana.
  { id: "ch1", el: "storm", name: "Rewind", cost: 1, type: "spell", target: "ownUnit", kw: [], text: "Restore one of your units to full life and clear its Poison, Scorch, Freeze and Slow.", rarity: "extra", school: "chrono" },
  { id: "ch2", el: "storm", name: "Borrowed Time", cost: 2, type: "spell", target: "none", kw: [], text: "Gain 2 mana this turn.", rarity: "extra", school: "chrono" },
  { id: "ch3", el: "storm", name: "Glimpse Ahead", cost: 2, type: "spell", target: "none", kw: [], text: "Draw 2 cards. (Draws once a turn.)", rarity: "extra", school: "chrono" },
  { id: "ch4", el: "storm", name: "Stasis", cost: 3, type: "spell", target: "enemyUnit", kw: [], text: "Freeze an enemy unit and Slow it.", rarity: "extra", school: "chrono" },
  { id: "ch5", el: "storm", name: "Moment Unbound", cost: 5, type: "spell", target: "none", kw: [], text: "Your units strike right now, even those summoned this turn.", rarity: "extra", school: "chrono" },
  // Artifice school (Cycle 9): learned at the Artifice trial in the Greenmarrow. Costs mana; units enter as blueprints.
  { id: "ar1", el: "stone", name: "Clockwork Sentry", cost: 2, type: "unit", target: "slot", kw: [], atk: 3, hp: 4, build: 2, text: "Blueprint 2.", rarity: "extra", school: "artifice" },
  { id: "ar2", el: "stone", name: "Spark Engine", cost: 3, type: "unit", target: "slot", kw: [], atk: 2, hp: 5, build: 2, text: "Blueprint 2. Complete: deal 3 damage to the enemy mage.", rarity: "extra", school: "artifice" },
  { id: "ar3", el: "stone", name: "Iron Colossus", cost: 5, type: "unit", target: "slot", kw: ["ward"], atk: 7, hp: 9, build: 3, text: "Blueprint 3.", rarity: "extra", school: "artifice" },
  { id: "ar4", el: "stone", name: "Tinker's Kit", cost: 1, type: "spell", target: "none", kw: [], text: "Each of your blueprints is 1 turn closer to complete. Draw a card. (Draws once a turn.)", rarity: "extra", school: "artifice" },
  { id: "ar5", el: "stone", name: "Arc Turret", cost: 4, type: "unit", target: "slot", kw: [], atk: 4, hp: 4, build: 2, text: "Blueprint 2. Complete: deal 2 damage to each enemy unit.", rarity: "extra", school: "artifice" },
  // tokens (made by effects only)
  { id: "tok_wisp", el: "gale", name: "Wispling", cost: 0, type: "unit", target: "slot", kw: ["soar"], atk: 1, hp: 1, text: "", rarity: "token" },
  { id: "tok_seedling", el: "stone", name: "Seedling", cost: 0, type: "unit", target: "slot", kw: [], atk: 1, hp: 1, text: "", rarity: "token", species: "verdant" },
  { id: "tok_risen", el: "ember", name: "Risen", cost: 0, type: "unit", target: "slot", kw: [], atk: 3, hp: 3, text: "", rarity: "token" },
];

/** Echo cards: what an Echo unit leaves in your hand the first time it dies (the same card without Echo). */
export const echoId = (id: string): string => `${id}_echo`;
for (const c of [...CARD_LIST]) {
  if (!c.kw.includes('echo')) continue;
  CARD_LIST.push({ ...c, id: echoId(c.id), name: `${c.name} (Echo)`, kw: c.kw.filter(k => k !== 'echo'), rarity: 'token' });
}

export const CARDS: Readonly<Record<string, CardDef>> = Object.fromEntries(CARD_LIST.map(c => [c.id, c]));

export function getCard(id: string): CardDef {
  const card = CARDS[id];
  if (!card) throw new Error(`Unknown card: ${id}`);
  return card;
}
