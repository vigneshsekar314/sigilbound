// Grants and purchases: the shared rules every campaign reward and shop uses. All functions are
// pure and return the mage unchanged when nothing should happen (a reward already claimed, a
// failed purchase), so a caller can't double-grant or half-apply.
import { CARDS, getCard } from '../data/catalog';
import type { CardId, DuelResult, School } from '../engine/types';
import {
  EQUIP_SLOTS, HOLLOWS_SHOP_CARDS, HOLLOWS_SHOP_RELICS, HOLLOW_SHOP_CARDS, HOLLOW_SHOP_RELICS, GREEN_SHOP_CARDS, GREEN_SHOP_RELICS, SCHOOL_CHANGE_COST, SCHOOL_TRIALS, SHOALS_SHOP_CARDS, SHOALS_SHOP_RELICS, STORM_SHOP_CARDS, STORM_SHOP_RELICS, RELICS, VALE_SHOP_CARDS, VALE_SHOP_RELICS, duelPay, type EncounterReward, type RelicId, type ShopId, type ShopItem,
} from './data';
import { addXp, encounter, goldPercentOf, type Mage } from './mage';

export interface Grant { xp?: number; gold?: number; cards?: CardId[]; relics?: RelicId[] }

export interface GrantReport { xp: number; gold: number; cards: CardId[]; relics: RelicId[]; levels: number }

const EMPTY: GrantReport = { xp: 0, gold: 0, cards: [], relics: [], levels: 0 };

/**
 * Applies a grant. With a key, it is granted once: a key already in `claimed` changes nothing.
 * Cards already learned and relics already owned are skipped (reported as not gained).
 */
export function grant(mage: Mage, reward: Grant, key?: string): { mage: Mage; report: GrantReport } {
  if (key && mage.claimed.includes(key)) return { mage, report: EMPTY };
  const cards = (reward.cards ?? []).filter(id => CARDS[id] && !mage.learned.includes(id));
  const relics = (reward.relics ?? []).filter(id => RELICS.some(r => r.id === id) && !mage.relics.includes(id));
  const gold = Math.max(0, reward.gold ?? 0);
  let next: Mage = {
    ...mage,
    gold: mage.gold + gold,
    learned: [...mage.learned, ...cards],
    relics: [...mage.relics, ...relics],
    claimed: key ? [...mage.claimed, key] : mage.claimed,
  };
  const lv = addXp(next, reward.xp ?? 0);
  next = lv.mage;
  return { mage: next, report: { xp: Math.max(0, reward.xp ?? 0), gold, cards, relics, levels: lv.levels } };
}

/**
 * A campaign duel finished. `resultKey` names this particular duel (e.g. its seed) so a resumed or
 * repeated report is applied once. Pays XP and gold (half for a repeat win, plus Bounty Hunter),
 * and the encounter's first-win rewards the first time it is won.
 */
export function applyDuelResult(mage: Mage, encounterId: string, result: DuelResult, resultKey: string): { mage: Mage; report: GrantReport } {
  const key = `duel:${resultKey}`;
  if (mage.claimed.includes(key)) return { mage, report: EMPTY };
  const e = encounter(encounterId);
  const outcome = result.winner === 'player' ? 'win' : result.winner === 'rival' ? 'loss' : 'draw';
  const repeat = mage.cleared.includes(e.id);
  const pay = duelPay(e.tier, outcome, repeat);
  const gold = Math.floor(pay.gold * (100 + goldPercentOf(mage)) / 100);
  let { mage: next, report } = grant(mage, { xp: pay.xp, gold }, key);
  if (outcome === 'win' && !repeat) {
    next = { ...next, cleared: [...next.cleared, e.id] };
    const first = grant(next, e.firstWin satisfies EncounterReward, `first:${e.id}`);
    next = first.mage;
    report = {
      xp: report.xp + first.report.xp, gold: report.gold + first.report.gold, cards: first.report.cards,
      relics: first.report.relics, levels: report.levels + first.report.levels,
    };
  }
  return { mage: next, report };
}

/** Shop price of a card: core 20 + 5 × cost, extra 30 + 8 × cost, school cards 40 + 8 × cost. Rares aren't sold. */
export function priceOfCard(id: CardId): number | null {
  const c = getCard(id);
  if (c.rarity === 'rare' || c.rarity === 'token') return null;
  if (c.school) return 40 + 8 * c.cost;
  return c.rarity === 'core' ? 20 + 5 * c.cost : 30 + 8 * c.cost;
}

/** The Kindling Vale shop: every core card, the listed extras, and its relics. */
export function valeShop(): ShopItem[] {
  const cores = Object.values(CARDS).filter(c => c.rarity === 'core' && !c.school).map(c => c.id);
  const cards = [...new Set([...cores, ...VALE_SHOP_CARDS])].map(id => ({ id: `card:${id}`, card: id, price: priceOfCard(id) ?? 0 }));
  const relics = VALE_SHOP_RELICS.map(r => ({ id: `relic:${r.relic}`, relic: r.relic, price: r.price, ...(r.requires ? { requires: r.requires } : {}) }));
  return [...cards, ...relics];
}

export function hollowsShop(): ShopItem[] {
  const cards = HOLLOWS_SHOP_CARDS.map(c => ({ id: `card:${c.card}`, card: c.card, price: priceOfCard(c.card) ?? 0, ...(c.requires ? { requires: c.requires } : {}) }));
  const relics = HOLLOWS_SHOP_RELICS.map(r => ({ id: `relic:${r.relic}`, relic: r.relic, price: r.price, ...(r.requires ? { requires: r.requires } : {}) }));
  return [...cards, ...relics];
}

export function shoalsShop(): ShopItem[] {
  const cards = SHOALS_SHOP_CARDS.map(c => ({ id: `card:${c.card}`, card: c.card, price: priceOfCard(c.card) ?? 0, ...(c.requires ? { requires: c.requires } : {}) }));
  const relics = SHOALS_SHOP_RELICS.map(r => ({ id: `relic:${r.relic}`, relic: r.relic, price: r.price, ...(r.requires ? { requires: r.requires } : {}) }));
  return [...cards, ...relics];
}

export function greenShop(): ShopItem[] {
  const cards = GREEN_SHOP_CARDS.map(c => ({ id: `card:${c.card}`, card: c.card, price: priceOfCard(c.card) ?? 0, ...(c.requires ? { requires: c.requires } : {}) }));
  const relics = GREEN_SHOP_RELICS.map(r => ({ id: `relic:${r.relic}`, relic: r.relic, price: r.price, ...(r.requires ? { requires: r.requires } : {}) }));
  return [...cards, ...relics];
}

export function stormShop(): ShopItem[] {
  const cards = STORM_SHOP_CARDS.map(c => ({ id: `card:${c.card}`, card: c.card, price: priceOfCard(c.card) ?? 0, ...(c.requires ? { requires: c.requires } : {}) }));
  const relics = STORM_SHOP_RELICS.map(r => ({ id: `relic:${r.relic}`, relic: r.relic, price: r.price, ...(r.requires ? { requires: r.requires } : {}) }));
  return [...cards, ...relics];
}

export function hollowShop(): ShopItem[] {
  const cards = HOLLOW_SHOP_CARDS.map(c => ({ id: `card:${c.card}`, card: c.card, price: priceOfCard(c.card) ?? 0, ...(c.requires ? { requires: c.requires } : {}) }));
  const relics = HOLLOW_SHOP_RELICS.map(r => ({ id: `relic:${r.relic}`, relic: r.relic, price: r.price, ...(r.requires ? { requires: r.requires } : {}) }));
  return [...cards, ...relics];
}

export const SHOPS: Record<ShopId, () => ShopItem[]> = {
  vale: valeShop, hollows: hollowsShop, shoals: shoalsShop, greenmarrow: greenShop, stormcrown: stormShop, hollow: hollowShop,
};

export type BuyResult = { ok: true; mage: Mage } | { ok: false; mage: Mage; error: string };

/** The items this mage could ever buy here (no other school's cards). */
export const shopFor = (mage: Mage, shop: ShopItem[] = valeShop()): ShopItem[] =>
  shop.filter(i => !i.card || !getCard(i.card).school || getCard(i.card).school === mage.school);

/** Buys a shop item. On any failure the mage comes back unchanged with the reason. */
export function buy(mage: Mage, itemId: string, shop: ShopItem[] = valeShop()): BuyResult {
  const item = shop.find(i => i.id === itemId);
  if (!item) return { ok: false, mage, error: 'Not sold here.' };
  if (item.requires && !mage.cleared.includes(item.requires)) return { ok: false, mage, error: 'Not available yet.' };
  if (item.card && mage.learned.includes(item.card)) return { ok: false, mage, error: 'Already learned.' };
  const school = item.card ? getCard(item.card).school : undefined;
  if (school && school !== mage.school) return { ok: false, mage, error: 'That belongs to another school.' };
  if (item.relic && mage.relics.includes(item.relic)) return { ok: false, mage, error: 'Already owned.' };
  if (mage.gold < item.price) return { ok: false, mage, error: 'Not enough gold.' };
  const next = grant({ ...mage, gold: mage.gold - item.price }, item.card ? { cards: [item.card] } : { relics: item.relic ? [item.relic] : [] });
  return { ok: true, mage: next.mage };
}

/** Can this mage change to `school` now? (A reason when not.) */
export function schoolChangeBlock(mage: Mage, school: School): string | null {
  const trial = SCHOOL_TRIALS[school];
  if (!trial || !mage.cleared.includes(trial)) return 'Pass that school\'s trial first.';
  if (mage.school === school) return 'You already follow that school.';
  if (mage.schoolChanged) return 'You have already changed school once.';
  if (mage.gold < SCHOOL_CHANGE_COST) return 'Not enough gold.';
  return null;
}

/** Changes the mage's school (once, after its trial, for gold). Other schools' cards leave every deck. */
export function changeSchool(mage: Mage, school: School): BuyResult {
  const block = schoolChangeBlock(mage, school);
  if (block) return { ok: false, mage, error: block };
  const keep = (cards: Record<string, number>) => Object.fromEntries(Object.entries(cards).filter(([id]) => !CARDS[id]?.school || CARDS[id]!.school === school));
  const decks = { ...mage.decks, slots: mage.decks.slots.map(d => (d ? { ...d, cards: keep(d.cards) } : d)) };
  return { ok: true, mage: { ...mage, school, schoolChanged: true, gold: mage.gold - SCHOOL_CHANGE_COST, decks } };
}

/** Puts an owned relic in an equip slot (moving it if it was in the other one), or empties the slot with null. */
export function equip(mage: Mage, slot: number, relic: RelicId | null): Mage {
  if (slot < 0 || slot >= EQUIP_SLOTS) return mage;
  if (relic && !mage.relics.includes(relic)) return mage;
  const equipped = mage.equipped.map(r => (r === relic ? null : r));
  equipped[slot] = relic;
  return { ...mage, equipped };
}
