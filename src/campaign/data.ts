import type { Terrain } from '../engine/types';
// Campaign content for the first progression slice: perks, relics, portraits, the first region's
// encounters and shop. Pure data; the rules live in mage.ts and rewards.ts.
import type { CardId, SideModifiers } from '../engine/types';

export type PerkId =
  | 'vigor' | 'quickStudy' | 'manaSpring' | 'toughHide' | 'meditation' | 'attunedSoul' | 'deepPockets' | 'bountyHunter';

/** What a perk or relic changes. Duel effects become SideModifiers; the rest are campaign bonuses. */
export interface Bonus {
  life?: number;                 // starting life in campaign duels
  modifiers?: SideModifiers;     // passed to the duel engine as-is (merged)
  affinityAttune?: number;       // extra starting attunement in the mage's affinity element
  budget?: number;               // deck points
  goldPercent?: number;          // extra duel gold, in percent
}

export interface PerkDef { id: PerkId; name: string; text: string; bonus: Bonus }

export const PERKS: PerkDef[] = [
  { id: 'vigor', name: 'Vigor', text: '+4 starting life in campaign duels.', bonus: { life: 4 } },
  { id: 'quickStudy', name: 'Quick Study', text: 'Start each duel with an extra card.', bonus: { modifiers: { extraStartingCards: 1 } } },
  { id: 'manaSpring', name: 'Mana Spring', text: 'Start each duel with +1 max mana.', bonus: { modifiers: { startingMaxMana: 1 } } },
  { id: 'toughHide', name: 'Tough Hide', text: 'Your units enter with +1 life.', bonus: { modifiers: { unitBonusHp: 1 } } },
  { id: 'meditation', name: 'Meditation', text: 'Heal 1 at the start of each of your turns.', bonus: { modifiers: { lifePerTurn: 1 } } },
  { id: 'attunedSoul', name: 'Attuned Soul', text: '+1 more starting attunement in your affinity.', bonus: { affinityAttune: 1 } },
  { id: 'deepPockets', name: 'Deep Pockets', text: '+15 deck points.', bonus: { budget: 15 } },
  { id: 'bountyHunter', name: 'Bounty Hunter', text: '+50% gold from duels.', bonus: { goldPercent: 50 } },
];

export type RelicId = 'ringOfVigor' | 'swiftBoots' | 'sageLens' | 'heartstone' | 'golemCore' | 'emberCharm';

export interface RelicDef { id: RelicId; name: string; text: string; bonus: Bonus }

export const RELICS: RelicDef[] = [
  { id: 'ringOfVigor', name: 'Ring of Vigor', text: '+3 starting life.', bonus: { life: 3 } },
  { id: 'swiftBoots', name: 'Swift Boots', text: 'The first unit you play each turn gains Swift.', bonus: { modifiers: { firstUnitEachTurnSwift: true } } },
  { id: 'sageLens', name: "Sage's Lens", text: 'Start each duel with an extra card.', bonus: { modifiers: { extraStartingCards: 1 } } },
  { id: 'heartstone', name: 'Heartstone', text: 'Heal 1 at the start of each of your turns.', bonus: { modifiers: { lifePerTurn: 1 } } },
  { id: 'golemCore', name: 'Golem Core', text: 'Begin each duel with a ready Pebble Golem in your leftmost slot.', bonus: { modifiers: { startingUnits: [{ slot: 0, card: 's1' }] } } },
  { id: 'emberCharm', name: 'Ember Charm', text: 'Start each duel with 1 Ember attunement.', bonus: { modifiers: { startingAttune: { ember: 1 } } } },
];

/** Six sigils to pick a portrait from (drawn as text, no image assets). */
export const PORTRAITS = ['✶', '☾', '❖', '♜', '✷', '⚘'];

export const STARTING_GOLD = 50;
export const MAX_LEVEL = 20;
export const EQUIP_SLOTS = 2;

export interface EncounterReward { xp: number; gold: number; cards?: CardId[]; relics?: RelicId[] }

export interface EncounterDef {
  id: string;
  rivalId: string;          // deck, AI, traits and lines come from the rival catalog
  title: string;
  tier: number;             // 1 regular, 2 boss
  boss?: boolean;
  /** The engine boss script (phases and telegraphed spells), for bosses. */
  bossScript?: string;
  /** The rival's life in this encounter, if not the rival catalog's (a boss trades life for its script). */
  rivalLife?: number;
  /** Slot terrain for this encounter's duel (one entry per slot). */
  terrain?: (Terrain | null)[];
  /** Granted once, the first time it is won (scrolls teach the cards). */
  firstWin: EncounterReward;
  /** Encounter that must be cleared first. */
  requires?: string;
}

/** Region 1, the Kindling Vale: a stand-in route until the overworld (Cycle 7). */
export const ENCOUNTERS: EncounterDef[] = [
  { id: 'vale-pip', rivalId: 'pip', title: 'The apprentice at the bridge', tier: 1, firstWin: { xp: 0, gold: 0, cards: ['x_kindle', 'e8'] } },
  { id: 'vale-marrow', rivalId: 'marrow', title: 'The hermit of the cairn', tier: 1, requires: 'vale-pip',
    terrain: [null, 'ley', 'ruins', 'ruins', 'bog', null], firstWin: { xp: 0, gold: 0, cards: ['x_shell', 's8'] } },
  { id: 'vale-sable', rivalId: 'sable', title: 'The duelist on the ridge', tier: 1, requires: 'vale-marrow', firstWin: { xp: 0, gold: 0, cards: ['x_skyblade', 'g8'], relics: ['swiftBoots'] } },
  { id: 'vale-morrow', rivalId: 'morrow', title: 'Boss: the Abbess of the Still Tide', tier: 2, boss: true, bossScript: 'morrow', rivalLife: 28, requires: 'vale-sable', firstWin: { xp: 40, gold: 60, cards: ['x_stillwaters'], relics: ['heartstone'] } },
];

/** XP and gold for a duel result (before perks); a repeat win pays half. */
export function duelPay(tier: number, outcome: 'win' | 'loss' | 'draw', repeat: boolean): { xp: number; gold: number } {
  if (outcome === 'loss') return { xp: 10, gold: 3 };
  if (outcome === 'draw') return { xp: 15, gold: 5 };
  const xp = 30 + 10 * tier, gold = 15 + 10 * tier;
  return repeat ? { xp: Math.floor(xp / 2), gold: Math.floor(gold / 2) } : { xp, gold };
}

export interface ShopItem { id: string; card?: CardId; relic?: RelicId; price: number; requires?: string }

/** The Kindling Vale market: every core card (to branch into other elements), these extras, and relics. Card prices follow priceOfCard. */
export const VALE_SHOP_CARDS: CardId[] = [
  'e12', 'e13', 'e17', 't9', 't10', 't14', 'g9', 'g12', 'g14', 's9', 's10', 's12', 'f3', 'f6', 'w5', 'w8',
  'dw1', 'dw2', 'el1', 'or1', 'bs1', 'tf1', 'w12', 'e19',
  // school cards (each mage only sees its own school's)
  'su1', 'su2', 'su3', 'su4', 'su5', 'sh1', 'sh2', 'sh3', 'sh4', 'sh5', 'ho1', 'ho2', 'ho3', 'ho4', 'ho5',
];
export const VALE_SHOP_RELICS: { relic: RelicId; price: number; requires?: string }[] = [
  { relic: 'ringOfVigor', price: 120 },
  { relic: 'sageLens', price: 160, requires: 'vale-marrow' },
  { relic: 'golemCore', price: 140, requires: 'vale-sable' },
];
