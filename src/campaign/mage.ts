// The mage: creation, experience and levels, perk offers, deck budget, collection and the duel setup
// built from the mage's affinity, perks and relics. Pure functions over plain JSON (no DOM).
import { CARD_LIST, CARDS } from '../data/catalog';
import { getRival } from '../data/rivals';
import { expandDeck, defaultDeck, rivalDeck, DECK_SLOTS, type DeckStore } from '../decks';
import type { CardId, DuelSetup, Element, School, SideModifiers } from '../engine/types';
import type { WorldState } from '../world/world';
import {
  ENCOUNTERS, MAX_LEVEL, PERKS, PORTRAITS, RELICS, STARTING_GOLD, type Bonus, type EncounterDef, type PerkId, type RelicId,
} from './data';

export interface Mage {
  v: 1;
  name: string;
  portrait: number;                  // index into PORTRAITS
  affinity: Element;
  school?: School;
  /** Changed school once already, at a school trial (Cycle 9). */
  schoolChanged?: boolean;
  seed: number;                      // fixes perk offers
  level: number;
  xp: number;                        // towards the next level
  gold: number;
  learned: CardId[];                 // cards the mage may put in decks (up to the normal copy limit)
  perks: PerkId[];
  offers: PerkId[][];                // level-up perk choices waiting, oldest first (3 perks each)
  relics: RelicId[];                 // owned
  equipped: (RelicId | null)[];      // EQUIP_SLOTS long
  cleared: string[];                 // encounter ids won at least once
  claimed: string[];                 // one-time reward keys already granted (first wins, duel results)
  decks: DeckStore;
  /** Overworld position and story flags (Cycle 7); created on first visit. */
  world?: WorldState;
}

export interface NewMage { name: string; portrait: number; affinity: Element; school?: School; seed: number }

export const NAME_MAX = 20;

/** XP needed to go from `level` to the next one. */
export const xpToNext = (level: number): number => 40 + 20 * (level - 1);

/** Starter ownership: every core card of the affinity element, plus two cards of the chosen school. */
export function starterCards(affinity: Element, school?: School): CardId[] {
  const cores = CARD_LIST.filter(c => c.el === affinity && c.rarity === 'core' && !c.school).map(c => c.id);
  const schoolCards = school ? CARD_LIST.filter(c => c.school === school).slice(0, 2).map(c => c.id) : [];
  return [...cores, ...schoolCards];
}

export function createMage(input: NewMage): Mage {
  const name = input.name.trim().slice(0, NAME_MAX) || 'Nameless';
  const portrait = Math.max(0, Math.min(PORTRAITS.length - 1, Math.floor(input.portrait)));
  const learned = starterCards(input.affinity, input.school);
  const mage: Mage = {
    v: 1, name, portrait, affinity: input.affinity, seed: input.seed >>> 0, level: 1, xp: 0, gold: STARTING_GOLD,
    learned, perks: [], offers: [], relics: [], equipped: [null, null], cleared: [], claimed: [],
    decks: { slots: Array.from({ length: DECK_SLOTS }, () => null), active: 0 },
  };
  if (input.school) mage.school = input.school;
  mage.decks.slots[0] = { name: `${name}'s deck`, cards: defaultDeck([input.affinity], learned, deckBudgetOf(mage)) };
  return mage;
}

/** Everything the mage's perks and equipped relics add up to. */
export function bonuses(mage: Mage): Bonus[] {
  const perks = mage.perks.map(id => PERKS.find(p => p.id === id)?.bonus).filter((b): b is Bonus => !!b);
  const relics = mage.equipped.map(id => RELICS.find(r => r.id === id)?.bonus).filter((b): b is Bonus => !!b);
  return [...perks, ...relics];
}

const sum = (mage: Mage, key: 'life' | 'budget' | 'goldPercent' | 'affinityAttune'): number =>
  bonuses(mage).reduce((n, b) => n + (b[key] ?? 0), 0);

/**
 * Campaign deck budget: 120 + 10 per level above 1, plus perks. The ladder keeps its own budget
 * (150 + 12 per beaten rival); each mode sets its own progression rules.
 */
export const deckBudgetOf = (mage: Mage): number => 120 + 10 * (mage.level - 1) + sum(mage, 'budget');
export const goldPercentOf = (mage: Mage): number => sum(mage, 'goldPercent');

/** Merges modifiers: numbers add, flags OR, starting units and attunement combine. */
export function mergeModifiers(list: SideModifiers[]): SideModifiers {
  const out: SideModifiers = {};
  const add = (k: 'startingMaxMana' | 'extraStartingCards' | 'lifePerTurn' | 'extraDrawsPerTurn' | 'unitBonusHp', n?: number) => {
    if (n) out[k] = (out[k] ?? 0) + n;
  };
  for (const m of list) {
    add('startingMaxMana', m.startingMaxMana);
    add('extraStartingCards', m.extraStartingCards);
    add('lifePerTurn', m.lifePerTurn);
    add('extraDrawsPerTurn', m.extraDrawsPerTurn);
    add('unitBonusHp', m.unitBonusHp);
    if (m.firstUnitEachTurnSwift) out.firstUnitEachTurnSwift = true;
    for (const u of m.startingUnits ?? []) {
      if (!(out.startingUnits ??= []).some(x => x.slot === u.slot)) out.startingUnits.push({ ...u });
    }
    for (const [el, n] of Object.entries(m.startingAttune ?? {})) {
      const a = (out.startingAttune ??= {});
      a[el as Element] = (a[el as Element] ?? 0) + (n ?? 0);
    }
  }
  return out;
}

/** The mage's duel modifiers: affinity (1 starting attunement in it), perks and equipped relics. */
export function mageModifiers(mage: Mage): SideModifiers {
  const affinity: SideModifiers = { startingAttune: { [mage.affinity]: 1 + sum(mage, 'affinityAttune') } };
  return mergeModifiers([affinity, ...bonuses(mage).map(b => b.modifiers ?? {})]);
}

export const mageLife = (mage: Mage): number => 40 + sum(mage, 'life');

export function encounter(id: string): EncounterDef {
  const e = ENCOUNTERS.find(x => x.id === id);
  if (!e) throw new Error(`Unknown encounter: ${id}`);
  return e;
}

export const isUnlocked = (mage: Mage, e: EncounterDef): boolean => !e.requires || mage.cleared.includes(e.requires);

/** The duel for an encounter: the mage's active deck, life, school and modifiers against the rival. */
export function campaignSetup(mage: Mage, encounterId: string, seed: number): DuelSetup {
  const e = encounter(encounterId), rival = getRival(e.rivalId);
  const deck = mage.decks.slots[mage.decks.active];
  const setup: DuelSetup = {
    context: `campaign:${encounterId}`,
    seed,
    player: { name: mage.name, deck: expandDeck(deck?.cards ?? {}), life: mageLife(mage), modifiers: mageModifiers(mage) },
    rival: { id: rival.id, name: rival.name, short: rival.short, deck: rivalDeck(rival), life: e.rivalLife ?? rival.life, modifiers: e.rivalModifiers ?? rival.modifiers, ai: rival.ai },
  };
  if (mage.school) setup.player.school = mage.school;
  if (e.terrain) setup.terrain = [...e.terrain];
  if (e.bossScript) setup.rival.boss = e.bossScript;
  return setup;
}

/** Up to 3 perks offered at a level-up: untaken perks, in an order fixed by the mage's seed and level. */
export function perkOffer(mage: Mage, level: number, taken: PerkId[]): PerkId[] {
  const pool = PERKS.map(p => p.id).filter(id => !taken.includes(id));
  let h = (mage.seed ^ Math.imul(level, 0x9e3779b1)) >>> 0;
  const out: PerkId[] = [];
  while (pool.length > 0 && out.length < 3) {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    out.push(pool.splice(h % pool.length, 1)[0]!);
  }
  return out;
}

/** Adds XP, levelling up as often as it allows (to MAX_LEVEL); each level queues a perk offer. */
export function addXp(mage: Mage, xp: number): { mage: Mage; levels: number } {
  let { level, xp: have } = mage;
  have += Math.max(0, xp);
  const offers = mage.offers.map(o => [...o]);
  let levels = 0;
  while (level < MAX_LEVEL && have >= xpToNext(level)) {
    have -= xpToNext(level);
    level += 1;
    levels += 1;
    const taken = [...mage.perks, ...offers.flat()];
    const offer = perkOffer(mage, level, taken);
    if (offer.length) offers.push(offer);
  }
  if (level >= MAX_LEVEL) have = 0;
  return { mage: { ...mage, level, xp: have, offers }, levels };
}

/** Takes one perk from the oldest waiting offer. Returns the mage unchanged if the perk isn't offered. */
export function choosePerk(mage: Mage, perk: PerkId): Mage {
  const [offer, ...rest] = mage.offers;
  if (!offer?.includes(perk) || mage.perks.includes(perk)) return mage;
  return { ...mage, perks: [...mage.perks, perk], offers: rest };
}

/** Card ids the builder offers the mage: what it has learned (known ids only). */
export const mageCollection = (mage: Mage): CardId[] => mage.learned.filter(id => CARDS[id]);
