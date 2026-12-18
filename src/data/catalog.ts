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
  // tide
  { id: "t1", el: "tide", name: "Brook Sprite", cost: 2, type: "unit", target: "slot", kw: [], atk: 1, hp: 3, text: "Summon: draw a card. (Draws once a turn.)", rarity: "core" },
  { id: "t2", el: "tide", name: "Chill", cost: 1, type: "spell", target: "enemyUnit", kw: [], text: "Deal 1 damage to an enemy unit and Freeze it: it skips its next strike.", rarity: "core" },
  { id: "t3", el: "tide", name: "Riptide", cost: 2, type: "spell", target: "enemyUnit", kw: [], text: "Withdraw an enemy unit: return it to its owner's hand.", rarity: "core" },
  { id: "t4", el: "tide", name: "Mirror Pool", cost: 3, type: "spell", target: "none", kw: [], text: "Draw 2 cards. (Draws once a turn.)", rarity: "core" },
  { id: "t5", el: "tide", name: "Tidecaller", cost: 4, type: "unit", target: "slot", kw: [], atk: 3, hp: 4, text: "Summon: Freeze the unit across.", rarity: "core" },
  { id: "t6", el: "tide", name: "Leviathan", cost: 6, type: "unit", target: "slot", kw: [], atk: 5, hp: 8, text: "", rarity: "core" },
  { id: "t7", el: "tide", name: "Maelstrom", cost: 6, type: "spell", target: "none", kw: [], text: "Withdraw EVERY unit to its owner's hand (lost if that hand is full).", rarity: "core" },
  { id: "x_stillwaters", el: "tide", name: "Still Waters", cost: 4, type: "spell", target: "none", kw: [], text: "Freeze every enemy unit and heal your mage 4.", rarity: "rare" },
  { id: "t8", el: "tide", name: "Kelp Lurker", cost: 2, type: "unit", target: "slot", kw: [], atk: 1, hp: 3, text: "Summon: Freeze the unit across.", rarity: "extra" },
  { id: "t9", el: "tide", name: "Undertow", cost: 4, type: "spell", target: "enemyUnit", kw: [], text: "Deal 2 damage to an enemy unit. Draw a card. (Draws once a turn.)", rarity: "extra" },
  { id: "t10", el: "tide", name: "Coral Sentinel", cost: 3, type: "unit", target: "slot", kw: [], atk: 2, hp: 4, text: "Summon: heal your mage 2.", rarity: "extra" },
  { id: "t11", el: "tide", name: "Deep Oracle", cost: 5, type: "unit", target: "slot", kw: [], atk: 3, hp: 5, text: "Summon: draw a card. (Draws once a turn.)", rarity: "extra" },
  { id: "t12", el: "tide", name: "Brine Acolyte", cost: 3, type: "unit", target: "slot", kw: [], atk: 1, hp: 4, text: "End of your turn: heal your mage 1.", rarity: "extra" },
  { id: "x_geyser", el: "tide", name: "Geyser", cost: 3, type: "spell", target: "enemyUnit", kw: [], text: "Deal 3 damage to an enemy unit and Freeze the units beside it.", rarity: "rare" },
  // gale
  { id: "g1", el: "gale", name: "Wisp", cost: 1, type: "unit", target: "slot", kw: ["soar"], atk: 1, hp: 1, text: "", rarity: "core" },
  { id: "g2", el: "gale", name: "Gust", cost: 1, type: "spell", target: "move", kw: [], text: "Move one of your units to an empty slot. It can strike this turn. Draw a card. (Draws once a turn.)", rarity: "core" },
  { id: "g3", el: "gale", name: "Hawk Rider", cost: 3, type: "unit", target: "slot", kw: ["swift", "soar"], atk: 2, hp: 2, text: "", rarity: "core" },
  { id: "g4", el: "gale", name: "Thunderclap", cost: 3, type: "spell", target: "enemyUnit", kw: [], text: "Deal 2 damage to an enemy unit and to the units beside it.", rarity: "core" },
  { id: "g5", el: "gale", name: "Tailwind", cost: 4, type: "spell", target: "none", kw: [], text: "All your units strike right now, even ones just summoned.", rarity: "core" },
  { id: "g6", el: "gale", name: "Storm Roc", cost: 5, type: "unit", target: "slot", kw: ["soar"], atk: 4, hp: 4, text: "", rarity: "core" },
  { id: "g7", el: "gale", name: "Tempest Djinn", cost: 7, type: "unit", target: "slot", kw: ["soar", "swift"], atk: 5, hp: 5, text: "", rarity: "core" },
  { id: "x_skyblade", el: "gale", name: "Skyblade", cost: 3, type: "unit", target: "slot", kw: ["soar", "swift"], atk: 3, hp: 1, text: "", rarity: "rare" },
  { id: "x_oblivion", el: "gale", name: "Oblivion", cost: 5, type: "spell", target: "enemyUnit", kw: [], text: "Destroy an enemy unit.", rarity: "rare" },
  { id: "g8", el: "gale", name: "Zephyr Scout", cost: 2, type: "unit", target: "slot", kw: ["swift"], atk: 3, hp: 1, text: "", rarity: "extra" },
  { id: "g9", el: "gale", name: "Updraft", cost: 1, type: "spell", target: "ownUnit", kw: [], text: "Give one of your units +1 attack and Soar.", rarity: "extra" },
  { id: "g10", el: "gale", name: "Cyclone", cost: 4, type: "spell", target: "none", kw: [], text: "Deal 1 damage to every enemy unit. Draw a card. (Draws once a turn.)", rarity: "extra" },
  { id: "g11", el: "gale", name: "Gale Harrier", cost: 4, type: "unit", target: "slot", kw: ["soar"], atk: 3, hp: 4, text: "", rarity: "extra" },
  { id: "g12", el: "gale", name: "Quickening", cost: 2, type: "spell", target: "none", kw: [], text: "Cards cost 1 less this turn (at least 1; at most 2 less in total).", rarity: "extra" },
  { id: "x_squall", el: "gale", name: "Squall Kite", cost: 2, type: "unit", target: "slot", kw: ["soar"], atk: 2, hp: 2, text: "Summon: draw a card. (Draws once a turn.)", rarity: "rare" },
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
];

export const CARDS: Readonly<Record<string, CardDef>> = Object.fromEntries(CARD_LIST.map(c => [c.id, c]));

export function getCard(id: string): CardDef {
  const card = CARDS[id];
  if (!card) throw new Error(`Unknown card: ${id}`);
  return card;
}
