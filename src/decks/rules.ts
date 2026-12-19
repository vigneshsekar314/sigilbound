// Deck rules: collection, validation, rival decks and the default deck. Pure functions, no DOM.
import { CARD_LIST, CARDS } from '../data/catalog';
import { ELEMENTS, ELEMENT_NAME } from '../data/elements';
import { RIVALS, type RivalDef } from '../data/rivals';
import type { CardDef, CardId, Element, School } from '../engine/types';

export const SCHOOLS: School[] = ['summoning', 'shadow', 'holy'];
const SCHOOL_LABEL: Record<School, string> = { summoning: 'Summoning', shadow: 'Shadow', holy: 'Holy', chrono: 'Chrono', artifice: 'Artifice' };
import type { DeckCards, DeckValidation } from './index';
import { DECK_MAX, DECK_MIN, MAX_COPIES, MAX_ELEMENTS } from './limits';
import { budgetFor, cardPoints, elementMultiplier, rawPoints, totalPoints } from './points';

const isRival = (id: string) => RIVALS.some(r => r.id === id);

/** Beaten rival ids, deduplicated and limited to real rivals. */
export function beatenRivals(beatenRivalIds: string[]): string[] {
  return [...new Set(Array.isArray(beatenRivalIds) ? beatenRivalIds : [])].filter(isRival);
}

export function collectionFor(beatenRivalIds: string[]): CardId[] {
  const rares = new Set(RIVALS.filter(r => beatenRivals(beatenRivalIds).includes(r.id)).map(r => r.rare));
  // campaign-only cards (Ogres and others unlocked in later regions) never join the ladder collection
  return CARD_LIST.filter(c => c.rarity !== 'token' && !c.campaign && (c.rarity !== 'rare' || rares.has(c.id))).map(c => c.id);
}

export function budgetForRivals(beatenRivalIds: string[]): number {
  return budgetFor(beatenRivals(beatenRivalIds).length);
}

export function deckSize(cards: DeckCards): number {
  return Object.values(cards).reduce((a, b) => a + b, 0);
}

/** Elements used by the deck, in the canonical element order. School cards don't count. */
export function elementsOf(cards: DeckCards): Element[] {
  const used = new Set<Element>();
  for (const [id, n] of Object.entries(cards)) if (n > 0 && CARDS[id] && !CARDS[id].school) used.add(CARDS[id].el);
  return ELEMENTS.filter(e => used.has(e));
}

/** Schools of the deck's school cards (a legal deck has at most one), in a fixed order. */
export function schoolsOf(cards: DeckCards): School[] {
  const used = new Set<School>();
  for (const [id, n] of Object.entries(cards)) { const sc = CARDS[id]?.school; if (n > 0 && sc) used.add(sc); }
  return SCHOOLS.filter(sc => used.has(sc));
}

/** Canonical card order: element, then cost, then name. */
export function compareCards(a: CardId, b: CardId): number {
  const ca = CARDS[a], cb = CARDS[b];
  if (!ca || !cb) return ca ? -1 : cb ? 1 : a.localeCompare(b);
  return ELEMENTS.indexOf(ca.el) - ELEMENTS.indexOf(cb.el) || ca.cost - cb.cost || ca.name.localeCompare(cb.name);
}

export function validate(cards: DeckCards, collection: CardId[], budget: number): DeckValidation {
  const errors: string[] = [];
  const size = deckSize(cards);
  const elements = elementsOf(cards);
  const raw = rawPoints(cards), multiplier = elementMultiplier(elements.length), total = totalPoints(raw, elements.length);

  if (size < DECK_MIN) errors.push(`Too few cards: ${size} / ${DECK_MIN}`);
  if (size > DECK_MAX) errors.push(`Too many cards: ${size} / ${DECK_MAX}`);
  const ids = Object.keys(cards).filter(id => (cards[id] ?? 0) > 0).sort(compareCards);
  for (const id of ids) {
    const n = cards[id] ?? 0, card = CARDS[id];
    if (!card) { errors.push(`Unknown card: ${id}`); continue; }
    if (n > MAX_COPIES) errors.push(`${card.name}: ${n} copies (max ${MAX_COPIES})`);
  }
  if (elements.length > MAX_ELEMENTS) errors.push(`${elements.length} elements (max ${MAX_ELEMENTS})`);
  const schools = schoolsOf(cards);
  if (schools.length > 1) errors.push(`One school per deck: ${schools.map(sc => SCHOOL_LABEL[sc]).join(' and ')}`);
  for (const id of ids) if (CARDS[id]?.rarity === 'token') errors.push(`${CARDS[id].name} can't be put in a deck`);
  if (total > budget) errors.push(`Over budget: ${total} / ${budget} points`);
  const owned = new Set(collection);
  for (const id of ids) if (CARDS[id] && !owned.has(id)) errors.push(`Not in your collection: ${CARDS[id].name}`);

  return { ok: errors.length === 0, errors, size, elements, points: { raw, multiplier, total, budget } };
}

export function expand(cards: DeckCards): CardId[] {
  return Object.keys(cards).sort(compareCards).flatMap(id => Array<CardId>(Math.max(0, cards[id] ?? 0)).fill(id));
}

/** A two-element rival's deck holds at most this many cards before its rare. */
const RIVAL_DECK_CORE = 38;

/**
 * The rival's duel deck: core ×2 and extras ×1 of each of its elements, trimmed to 38 cards by
 * dropping the second copy of the priciest core cards first, then the priciest extras, plus its rare ×2 (40 cards). A rival
 * with more than two elements (the Hollow Archon, all six) takes one of every core card instead, plus
 * its rare ×2. A rival with a school adds one of each of its school cards. Rivals are not bound by
 * the player's limits.
 */
export function rivalCards(rival: RivalDef): DeckCards {
  const wide = rival.els.length > 2;
  const cards: DeckCards = {};
  for (const c of CARD_LIST) {
    if (!rival.els.includes(c.el) || c.rarity === 'rare' || c.rarity === 'token' || c.school || c.campaign) continue;
    if (wide && c.rarity !== 'core') continue;
    cards[c.id] = c.rarity === 'core' && !wide ? 2 : 1;
  }
  if (!wide) {
    const doubles = Object.keys(cards).filter(id => cards[id] === 2)
      .sort((a, b) => cardPoints(b) - cardPoints(a) || compareCards(a, b));
    for (const id of doubles) {
      if (deckSize(cards) <= RIVAL_DECK_CORE) break;
      cards[id] = 1;
    }
    // Still too big: drop the priciest extras (every core card stays).
    const extras = Object.keys(cards).filter(id => CARDS[id]?.rarity === 'extra')
      .sort((a, b) => cardPoints(b) - cardPoints(a) || compareCards(a, b));
    for (const id of extras) {
      if (deckSize(cards) <= RIVAL_DECK_CORE) break;
      delete cards[id];
    }
  }
  for (const [id, n] of Object.entries(rival.extraCards ?? {})) cards[id] = n;
  if (CARDS[rival.rare]) cards[rival.rare] = 2;
  if (rival.school) for (const c of CARD_LIST) if (c.school === rival.school) cards[c.id] = 1;
  return cards;
}

/**
 * A valid starter deck for the given elements (normally two), from the collection, within the
 * budget: every core card ×2, then trimmed (priciest first) if over budget or too big, then topped
 * up with one copy of extras and rares while it still fits and stays at most 30 cards.
 */
export function makeDefaultDeck(elements: Element[], collection: CardId[], budget: number): DeckCards {
  const els = ELEMENTS.filter(e => elements.includes(e)).slice(0, MAX_ELEMENTS);
  const pool = collection.filter(id => CARDS[id] && !CARDS[id].school && CARDS[id].rarity !== 'token' && els.includes(CARDS[id].el)).sort(compareCards);
  const cards: DeckCards = {};
  const fits = (c: DeckCards) => totalPoints(rawPoints(c), elementsOf(c).length) <= budget;
  const byRarity = (r: CardDef['rarity']) => pool.filter(id => CARDS[id]?.rarity === r);

  for (const id of byRarity('core')) cards[id] = 2;
  // Too expensive or too big: drop a copy of the priciest card until it fits (never below DECK_MIN).
  while ((!fits(cards) || deckSize(cards) > DECK_MAX) && deckSize(cards) > DECK_MIN) {
    const priciest = Object.keys(cards).sort((a, b) => cardPoints(b) - cardPoints(a) || compareCards(a, b))[0];
    if (!priciest) break;
    if ((cards[priciest] = (cards[priciest] ?? 0) - 1) <= 0) delete cards[priciest];
  }
  // Room to spare: one copy of each extra, then rare, cheapest first, while it fits.
  const extras = [...byRarity('extra'), ...byRarity('rare')].sort((a, b) => cardPoints(a) - cardPoints(b) || compareCards(a, b));
  for (const id of extras) {
    if (deckSize(cards) >= 30) break;
    if (cards[id]) continue;
    const next = { ...cards, [id]: 1 };
    if (fits(next)) Object.assign(cards, next);
  }
  // Too small (a tiny collection): pad with cheap copies up to DECK_MIN.
  for (const id of [...pool].sort((a, b) => cardPoints(a) - cardPoints(b))) {
    while (deckSize(cards) < DECK_MIN && (cards[id] ?? 0) < MAX_COPIES) cards[id] = (cards[id] ?? 0) + 1;
  }
  return cards;
}

export const elementsLabel = (els: Element[]) => els.map(e => ELEMENT_NAME[e]).join(' + ');
