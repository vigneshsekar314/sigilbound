import type { Terrain } from '../engine/types';
// Campaign content for the first progression slice: perks, relics, portraits, the first region's
// encounters and shop. Pure data; the rules live in mage.ts and rewards.ts.
import type { CardId, School, SideModifiers } from '../engine/types';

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

export type RelicId =
  | 'ringOfVigor' | 'swiftBoots' | 'sageLens' | 'heartstone' | 'golemCore' | 'emberCharm' | 'forgeBrand' | 'ogreTooth' | 'tidebell' | 'ghostLantern' | 'rootCharm' | 'mossCharm' | 'stormFeather' | 'windChime' | 'archonSeal' | 'hollowLens';

export interface RelicDef { id: RelicId; name: string; text: string; bonus: Bonus }

export const RELICS: RelicDef[] = [
  { id: 'ringOfVigor', name: 'Ring of Vigor', text: '+3 starting life.', bonus: { life: 3 } },
  { id: 'swiftBoots', name: 'Swift Boots', text: 'The first unit you play each turn gains Swift.', bonus: { modifiers: { firstUnitEachTurnSwift: true } } },
  { id: 'sageLens', name: "Sage's Lens", text: 'Start each duel with an extra card.', bonus: { modifiers: { extraStartingCards: 1 } } },
  { id: 'heartstone', name: 'Heartstone', text: 'Heal 1 at the start of each of your turns.', bonus: { modifiers: { lifePerTurn: 1 } } },
  { id: 'golemCore', name: 'Golem Core', text: 'Begin each duel with a ready Pebble Golem in your leftmost slot.', bonus: { modifiers: { startingUnits: [{ slot: 0, card: 's1' }] } } },
  { id: 'emberCharm', name: 'Ember Charm', text: 'Start each duel with 1 Ember attunement.', bonus: { modifiers: { startingAttune: { ember: 1 } } } },
  { id: 'forgeBrand', name: 'Forge Brand', text: 'Start each duel with 1 Frost attunement and +2 life.', bonus: { life: 2, modifiers: { startingAttune: { frost: 1 } } } },
  { id: 'ogreTooth', name: 'Ogre Tooth', text: 'Your units enter with +1 life.', bonus: { modifiers: { unitBonusHp: 1 } } },
  { id: 'tidebell', name: 'Tidebell', text: 'Start each duel with 1 Tide attunement and an extra card.', bonus: { modifiers: { startingAttune: { tide: 1 }, extraStartingCards: 1 } } },
  { id: 'ghostLantern', name: 'Ghost Lantern', text: 'Start each duel with +1 max mana.', bonus: { modifiers: { startingMaxMana: 1 } } },
  { id: 'rootCharm', name: 'Root Charm', text: 'Begin each duel with a Seedling in your rightmost slot, and 1 Stone attunement.', bonus: { modifiers: { startingUnits: [{ slot: 5, card: 'tok_seedling' }], startingAttune: { stone: 1 } } } },
  { id: 'mossCharm', name: 'Moss Charm', text: '+5 starting life.', bonus: { life: 5 } },
  { id: 'stormFeather', name: 'Storm Feather', text: 'Start each duel with 1 Gale and 1 Storm attunement.', bonus: { modifiers: { startingAttune: { gale: 1, storm: 1 } } } },
  { id: 'windChime', name: 'Wind Chime', text: 'Start each duel with 2 extra cards.', bonus: { modifiers: { extraStartingCards: 2 } } },
  { id: 'archonSeal', name: 'Archon\'s Seal', text: 'Start each duel with +1 max mana and +3 life.', bonus: { life: 3, modifiers: { startingMaxMana: 1 } } },
  { id: 'hollowLens', name: 'Hollow Lens', text: 'Draw an extra card each turn.', bonus: { modifiers: { extraDrawsPerTurn: 1 } } },
];

/** Six sigils to pick a portrait from (drawn as text, no image assets). */
export const PORTRAITS = ['✶', '☾', '❖', '♜', '✷', '⚘'];

export const STARTING_GOLD = 50;
export const MAX_LEVEL = 20;
export const EQUIP_SLOTS = 2;

export interface EncounterReward { xp: number; gold: number; cards?: CardId[]; relics?: RelicId[] }

export type RegionId = 'vale' | 'hollows' | 'shoals' | 'greenmarrow' | 'stormcrown' | 'hollow';
export interface RegionDef { id: RegionId; name: string; blurb: string; /** Encounter cleared to open it. */ requires?: string }

export const REGIONS: RegionDef[] = [
  { id: 'vale', name: 'The Kindling Vale', blurb: 'Ember and Gale country around Emberford.' },
  { id: 'hollows', name: 'The Rimeforge Hollows', blurb: 'Ember and Frost: the Ogres\' cold forge beyond the vale.', requires: 'vale-morrow' },
  { id: 'shoals', name: 'The Mistral Shoals', blurb: 'Tide, Gale and Storm: a haunted coast where the dead keep singing.', requires: 'hollows-forgemother' },
  { id: 'greenmarrow', name: 'The Greenmarrow', blurb: 'Stone and Tide: an old forest that grows back as fast as it falls.', requires: 'shoals-cantor' },
  { id: 'stormcrown', name: 'The Stormcrown Eyries', blurb: 'Gale and Storm: cliffs where the Drakes nest above the clouds.', requires: 'green-rootking' },
  { id: 'hollow', name: 'The Hollow', blurb: 'All six elements: the sealed place where the Archon drinks the sigils dry.', requires: 'storm-vharra' },
];

export interface EncounterDef {
  id: string;
  region: RegionId;
  rivalId: string;          // deck, AI, traits and lines come from the rival catalog
  title: string;
  tier: number;             // 1 regular, 2 boss
  boss?: boolean;
  /** The engine boss script (phases and telegraphed spells), for bosses. */
  bossScript?: string;
  /** The rival's life in this encounter, if not the rival catalog's (a boss trades life for its script). */
  rivalLife?: number;
  /** The rival's modifiers in this encounter, replacing the catalog's (e.g. a boss trades a trait for its script). */
  rivalModifiers?: SideModifiers;
  /** Slot terrain for this encounter's duel (one entry per slot). */
  terrain?: (Terrain | null)[];
  /** Granted once, the first time it is won (scrolls teach the cards). */
  firstWin: EncounterReward;
  /** Encounter that must be cleared first. */
  requires?: string;
  /** The campaign's last encounter: winning it finishes the main story. */
  final?: boolean;
}

/** Encounters, region by region, each opened by the one before. */
export const ENCOUNTERS: EncounterDef[] = [
  { id: 'vale-pip', region: 'vale', rivalId: 'pip', title: 'The apprentice at the bridge', tier: 1, firstWin: { xp: 0, gold: 0, cards: ['x_kindle', 'e8'] } },
  { id: 'vale-marrow', region: 'vale', rivalId: 'marrow', title: 'The hermit of the cairn', tier: 1, requires: 'vale-pip',
    terrain: [null, 'ley', 'ruins', 'ruins', 'bog', null], firstWin: { xp: 0, gold: 0, cards: ['x_shell', 's8'] } },
  { id: 'vale-sable', region: 'vale', rivalId: 'sable', title: 'The duelist on the ridge', tier: 1, requires: 'vale-marrow', firstWin: { xp: 0, gold: 0, cards: ['x_skyblade', 'g8'], relics: ['swiftBoots'] } },
  { id: 'vale-morrow', region: 'vale', rivalId: 'morrow', title: 'Boss: the Abbess of the Still Tide', tier: 2, boss: true, bossScript: 'morrow', rivalLife: 28, requires: 'vale-sable', firstWin: { xp: 40, gold: 60, cards: ['x_stillwaters'], relics: ['heartstone'] } },
  // Region 2: the Rimeforge Hollows. Beating Mok unlocks the Ogres.
  { id: 'hollows-mok', region: 'hollows', rivalId: 'mok', title: 'The Ogre on the Ashen Pass', tier: 2, requires: 'vale-morrow',
    firstWin: { xp: 0, gold: 0, cards: ['og3', 'og1'] } },
  { id: 'hollows-grudge', region: 'hollows', rivalId: 'grudge', title: 'The warden in the slag fields', tier: 2, requires: 'hollows-mok',
    terrain: ['ruins', null, 'bog', 'bog', null, 'ruins'], firstWin: { xp: 0, gold: 0, cards: ['x_brute'] } },
  { id: 'hollows-ysolde', region: 'hollows', rivalId: 'ysolde', title: 'The keeper at the forge gate', tier: 2, requires: 'hollows-grudge',
    firstWin: { xp: 0, gold: 0, cards: ['x_rimeheart', 'og2'] } },
  { id: 'hollows-forgemother', region: 'hollows', rivalId: 'forgemother', title: 'Boss: the Matriarch of the Rimeforge', tier: 3, boss: true,
    bossScript: 'forgemother', rivalLife: 30, requires: 'hollows-ysolde',
    firstWin: { xp: 60, gold: 90, cards: ['x_forgeheart'], relics: ['forgeBrand'] } },
  // Region 3: the Mistral Shoals. Beating Lisle unlocks the Spirits.
  { id: 'shoals-lisle', region: 'shoals', rivalId: 'lisle', title: 'The spirit-caller on the strand', tier: 3, requires: 'hollows-forgemother',
    firstWin: { xp: 0, gold: 0, cards: ['sp1', 'sp2', 'sp5'] } },
  { id: 'shoals-nerissa', region: 'shoals', rivalId: 'nerissa', title: 'The corsair at low tide', tier: 3, requires: 'shoals-lisle',
    terrain: ['bog', 'ley', null, null, 'ley', 'bog'], firstWin: { xp: 0, gold: 0, cards: ['x_squall', 'sp3'] } },
  { id: 'shoals-corra', region: 'shoals', rivalId: 'corra', title: 'The warden at the choir gate', tier: 3, requires: 'shoals-nerissa',
    firstWin: { xp: 0, gold: 0, cards: ['x_mistveil'] } },
  { id: 'shoals-trial-chrono', region: 'shoals', rivalId: 'tessaly', title: 'Trial: the Chrono school (optional)', tier: 3, requires: 'hollows-forgemother',
    firstWin: { xp: 30, gold: 0, cards: ['ch1', 'ch2', 'ch3'] } },
  { id: 'shoals-cantor', region: 'shoals', rivalId: 'cantor', title: 'Boss: the Voice of the Drowned Choir', tier: 4, boss: true,
    bossScript: 'cantor', rivalLife: 28, requires: 'shoals-corra',
    terrain: [null, 'ruins', null, null, 'ruins', null],
    firstWin: { xp: 80, gold: 120, cards: ['x_tidewraith', 'sp4'], relics: ['tidebell'] } },
  // Region 4: the Greenmarrow. Beating Bramble unlocks the Verdant.
  { id: 'green-bramble', region: 'greenmarrow', rivalId: 'bramble', title: 'The warden of the Thornway', tier: 4, requires: 'shoals-cantor',
    firstWin: { xp: 0, gold: 0, cards: ['vd1', 'vd2', 'vd5'] } },
  { id: 'green-brannoc', region: 'greenmarrow', rivalId: 'brannoc', title: 'The shepherd in the clearing', tier: 4, requires: 'green-bramble',
    terrain: ['ruins', 'ley', null, null, 'ley', 'ruins'], firstWin: { xp: 0, gold: 0, cards: ['x_cliff', 'vd3'] } },
  { id: 'green-sela', region: 'greenmarrow', rivalId: 'sela', title: 'The keeper at the Heartgrove gate', tier: 4, requires: 'green-brannoc',
    firstWin: { xp: 0, gold: 0, cards: ['x_heartwood'] } },
  { id: 'green-trial-artifice', region: 'greenmarrow', rivalId: 'orrin', title: 'Trial: the Artifice school (optional)', tier: 4, requires: 'shoals-cantor',
    firstWin: { xp: 40, gold: 0, cards: ['ar1', 'ar2', 'ar3'] } },
  { id: 'green-rootking', region: 'greenmarrow', rivalId: 'rootking', title: 'Boss: the Heart of the Greenmarrow', tier: 5, boss: true,
    bossScript: 'rootking', rivalLife: 28, requires: 'green-sela',
    terrain: ['bog', null, null, null, null, 'bog'],
    firstWin: { xp: 100, gold: 150, cards: ['x_verdantcrown', 'vd4'], relics: ['rootCharm'] } },
  // Region 5: the Stormcrown Eyries. Beating Kestrel unlocks the Drakes.
  { id: 'storm-kestrel', region: 'stormcrown', rivalId: 'kestrel', title: 'The drake-rider on the Thunderstep', tier: 5, requires: 'green-rootking',
    firstWin: { xp: 0, gold: 0, cards: ['dr1', 'dr2', 'dr5'] } },
  { id: 'storm-vesper', region: 'stormcrown', rivalId: 'vesper', title: 'The alchemist on the ledge', tier: 5, requires: 'storm-kestrel',
    terrain: ['ley', null, 'ruins', 'ruins', null, 'ley'], firstWin: { xp: 0, gold: 0, cards: ['x_geyser', 'dr3'] } },
  { id: 'storm-zephra', region: 'stormcrown', rivalId: 'zephra', title: 'The keeper at the eyrie gate', tier: 5, requires: 'storm-vesper',
    firstWin: { xp: 0, gold: 0, cards: ['x_skycrown'] } },
  { id: 'storm-vharra', region: 'stormcrown', rivalId: 'vharra', title: 'Boss: the Matriarch of the Stormcrown', tier: 6, boss: true,
    bossScript: 'vharra', rivalLife: 34, requires: 'storm-zephra',
    terrain: ['ley', null, null, null, null, 'ley'],
    firstWin: { xp: 120, gold: 180, cards: ['x_stormheart', 'dr4'], relics: ['stormFeather'] } },
  // Region 6: the Hollow. Three Hollow Knights, then the Archon (the final encounter).
  { id: 'hollow-cinders', region: 'hollow', rivalId: 'knight_flame', title: 'The first seal: the Knight of Cinders', tier: 6, requires: 'storm-vharra',
    terrain: ['ruins', null, 'bog', 'bog', null, 'ruins'], firstWin: { xp: 0, gold: 60, cards: ['og3'] } },
  { id: 'hollow-bells', region: 'hollow', rivalId: 'knight_tide', title: 'The second seal: the Knight of Drowned Bells', tier: 6, requires: 'hollow-cinders',
    terrain: ['bog', 'ley', null, null, 'ley', 'bog'], firstWin: { xp: 0, gold: 60, cards: ['sp3'] } },
  { id: 'hollow-thorns', region: 'hollow', rivalId: 'knight_root', title: 'The last seal: the Knight of Thorns', tier: 6, requires: 'hollow-bells',
    terrain: ['ley', 'ruins', null, null, 'ruins', 'ley'], firstWin: { xp: 0, gold: 60, cards: ['vd4', 'dr4'] } },
  { id: 'hollow-archon', region: 'hollow', rivalId: 'archon', title: 'Final: the Hollow Archon', tier: 7, boss: true, final: true,
    bossScript: 'archon', rivalLife: 38, rivalModifiers: {}, requires: 'hollow-thorns',
    terrain: ['ley', null, 'ruins', 'ruins', null, 'ley'],
    firstWin: { xp: 200, gold: 300, cards: ['x_oblivion'], relics: ['archonSeal'] } },
];

/** School trials: winning one lets the mage change to that school, once, for gold. */
export const SCHOOL_TRIALS: Partial<Record<School, string>> = { chrono: 'shoals-trial-chrono', artifice: 'green-trial-artifice' };
export const SCHOOL_CHANGE_COST = 150;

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
/** Kettleby's smithy (region 2): Ember and Frost extras, the Ogres once Mok is beaten, and relics. */
export const HOLLOWS_SHOP_CARDS: { card: CardId; requires?: string }[] = [
  ...['e12', 'e13', 'e14', 'e15', 'e16', 'e17', 'e18', 'f5', 'f7', 'f8', 'f9', 'f10', 'f11', 'bs2', 'tf2'].map(card => ({ card })),
  { card: 'og1', requires: 'hollows-mok' }, { card: 'og2', requires: 'hollows-mok' }, { card: 'og4', requires: 'hollows-mok' },
];
export const HOLLOWS_SHOP_RELICS: { relic: RelicId; price: number; requires?: string }[] = [
  { relic: 'ogreTooth', price: 180, requires: 'hollows-grudge' },
  { relic: 'ringOfVigor', price: 120 },
];
/** Saltmere's chandlery (region 3): Tide, Gale and Storm extras, the Spirits once Lisle is beaten, and relics. */
export const SHOALS_SHOP_CARDS: { card: CardId; requires?: string }[] = [
  ...['t8', 't10', 't11', 't12', 't16', 'g8', 'g10', 'g11', 'g12', 'w9', 'w10', 'w11', 'el2', 'el4', 'tf3', 'tf4', 'or2'].map(card => ({ card })),
  { card: 'sp1', requires: 'shoals-lisle' }, { card: 'sp2', requires: 'shoals-lisle' }, { card: 'sp3', requires: 'shoals-nerissa' },
  { card: 'sp5', requires: 'shoals-lisle' },
  // Chrono cards beyond the trial's three (only a Chrono mage sees them)
  { card: 'ch4', requires: 'shoals-trial-chrono' }, { card: 'ch5', requires: 'shoals-trial-chrono' },
];
export const SHOALS_SHOP_RELICS: { relic: RelicId; price: number; requires?: string }[] = [
  { relic: 'ghostLantern', price: 240, requires: 'shoals-nerissa' },
  { relic: 'ogreTooth', price: 180 },
];
/** Mossford's herbalist (region 4): Stone and Tide extras, the Verdant once Bramble is beaten, and relics. */
export const GREEN_SHOP_CARDS: { card: CardId; requires?: string }[] = [
  ...['s8', 's9', 's11', 's14', 't9', 't14', 'dw1', 'dw3', 'bs1', 'bs4', 'tf1', 'el2'].map(card => ({ card })),
  { card: 'vd1', requires: 'green-bramble' }, { card: 'vd2', requires: 'green-bramble' }, { card: 'vd5', requires: 'green-bramble' },
  { card: 'vd3', requires: 'green-brannoc' },
  // Artifice cards beyond the trial's three (only an Artifice mage sees them)
  { card: 'ar4', requires: 'green-trial-artifice' }, { card: 'ar5', requires: 'green-trial-artifice' },
];
export const GREEN_SHOP_RELICS: { relic: RelicId; price: number; requires?: string }[] = [
  { relic: 'mossCharm', price: 220, requires: 'green-brannoc' },
  { relic: 'ghostLantern', price: 240 },
];
/** Highaerie's roost-market (region 5): Gale and Storm extras, the Drakes once Kestrel is beaten, and relics. */
export const STORM_SHOP_CARDS: { card: CardId; requires?: string }[] = [
  ...['g9', 'g10', 'g11', 'g14', 'w8', 'w9', 'w10', 'w11', 'el3', 'or4', 'bs3', 'tf3'].map(card => ({ card })),
  { card: 'dr1', requires: 'storm-kestrel' }, { card: 'dr2', requires: 'storm-kestrel' }, { card: 'dr5', requires: 'storm-kestrel' },
  { card: 'dr3', requires: 'storm-vesper' },
];
export const STORM_SHOP_RELICS: { relic: RelicId; price: number; requires?: string }[] = [
  { relic: 'windChime', price: 280, requires: 'storm-vesper' },
  { relic: 'mossCharm', price: 220 },
];
/** Lastlight camp's quartermaster (region 6): the best of every element, and the last relics. */
export const HOLLOW_SHOP_CARDS: { card: CardId; requires?: string }[] = [
  ...['e14', 'e15', 'e16', 't11', 'g10', 's11', 'f9', 'f10', 'w10', 'w11', 'or4', 'tf4', 'bs4', 'el3', 'dw3'].map(card => ({ card })),
  ...['og2', 'sp2', 'vd2', 'dr2'].map(card => ({ card, requires: 'hollow-cinders' })),
];
export const HOLLOW_SHOP_RELICS: { relic: RelicId; price: number; requires?: string }[] = [
  { relic: 'hollowLens', price: 400, requires: 'hollow-bells' },
  { relic: 'windChime', price: 280 },
];
export type ShopId = 'vale' | 'hollows' | 'shoals' | 'greenmarrow' | 'stormcrown' | 'hollow';

export const VALE_SHOP_RELICS: { relic: RelicId; price: number; requires?: string }[] = [
  { relic: 'ringOfVigor', price: 120 },
  { relic: 'sageLens', price: 160, requires: 'vale-marrow' },
  { relic: 'golemCore', price: 140, requires: 'vale-sable' },
];
