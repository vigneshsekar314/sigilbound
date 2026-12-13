// Saved decks: sanitising, loading, saving, and the one-time migration of legacy saves.
//
// New saves live under the key "deckStore" as { v: 1, slots: (NamedDeck | null)[8], active }.
// Legacy saves (still read, never written or deleted) were:
//   "slots": up to 8 × { name, els: [2 elements], cards: { id: n } }   named decks
//   "decks": { "ember+tide": { id: n }, ... }                           the deck in use per element pair
//   "sel":   { opp, els: [2 elements] }                                  the pair last played
import { CARDS } from '../data/catalog';
import { ELEMENTS } from '../data/elements';
import type { Element } from '../engine/types';
import { saved } from '../platform/storage';
import type { DeckCards, DeckStore, NamedDeck } from './index';
import { DECK_SLOTS, MAX_COPIES, NAME_MAX } from './limits';
import { budgetForRivals, collectionFor, elementsLabel, elementsOf, makeDefaultDeck, validate } from './rules';

export const STORE_KEY = 'deckStore';
const STORE_VERSION = 1;
const STARTER_ELEMENTS: Element[] = ['ember', 'tide'];

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Known card ids only, copies as integers clamped to 1..MAX_COPIES. */
export function sanitizeCards(raw: unknown): DeckCards {
  const cards: DeckCards = {};
  if (!isObject(raw)) return cards;
  for (const [id, n] of Object.entries(raw)) {
    if (!CARDS[id] || typeof n !== 'number' || !Number.isFinite(n)) continue;
    const copies = Math.min(MAX_COPIES, Math.floor(n));
    if (copies >= 1) cards[id] = copies;
  }
  return cards;
}

export function cleanName(name: unknown, fallback: string): string {
  const s = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) : '';
  return s || fallback;
}

function sanitizeDeck(raw: unknown, index: number): NamedDeck | null {
  if (!isObject(raw)) return null;
  return { name: cleanName(raw.name, `Deck ${index + 1}`), cards: sanitizeCards(raw.cards) };
}

/** Any value to a well-formed store (exactly DECK_SLOTS slots; active points at a deck if any). */
export function sanitizeStore(raw: unknown): DeckStore {
  const rawSlots = isObject(raw) && Array.isArray(raw.slots) ? raw.slots : [];
  const slots = Array.from({ length: DECK_SLOTS }, (_, i) => sanitizeDeck(rawSlots[i], i));
  let active = isObject(raw) && typeof raw.active === 'number' && Number.isInteger(raw.active) ? raw.active : 0;
  if (active < 0 || active >= DECK_SLOTS || !slots[active]) active = Math.max(0, slots.findIndex(Boolean));
  return { slots, active };
}

const sameCards = (a: DeckCards, b: DeckCards) => {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => a[k] === b[k]);
};
const sameElements = (a: Element[], b: Element[]) => a.length === b.length && a.every(e => b.includes(e));
const legalPair = (els: unknown): Element[] | null => {
  if (!Array.isArray(els)) return null;
  const pair = ELEMENTS.filter(e => els.includes(e));
  return pair.length === 2 ? pair : null;
};

/** Builds a store from legacy saves, or returns null if there is nothing usable. */
export function migrateLegacy(collection: string[], budget: number): DeckStore | null {
  const slots: (NamedDeck | null)[] = Array<NamedDeck | null>(DECK_SLOTS).fill(null);
  let any = false;

  const legacySlots = saved.get<unknown>('slots', null);
  if (Array.isArray(legacySlots)) {
    legacySlots.slice(0, DECK_SLOTS).forEach((d, i) => {
      if (!isObject(d)) return;
      const cards = sanitizeCards(d.cards);
      if (!Object.keys(cards).length) return;
      slots[i] = { name: cleanName(d.name, `${elementsLabel(elementsOf(cards))} ${i + 1}`), cards };
      any = true;
    });
  }

  // The per-pair decks: added as slots named after the pair, unless a slot already holds that deck.
  const inUse = new Map<string, number>(); // pair key -> slot index of the deck in use for that pair
  const legacyDecks = saved.get<unknown>('decks', null);
  if (isObject(legacyDecks)) {
    for (const [key, raw] of Object.entries(legacyDecks)) {
      const pair = legalPair(key.split('+'));
      const cards = sanitizeCards(raw);
      if (!pair || !Object.keys(cards).length) continue;
      let i = slots.findIndex(s => s !== null && sameCards(s.cards, cards));
      if (i < 0) {
        i = slots.indexOf(null);
        if (i < 0) continue; // no room
        slots[i] = { name: elementsLabel(pair), cards };
        any = true;
      }
      inUse.set(pair.join('+'), i);
    }
  }

  // Legacy "sel.els" was the pair you last played: its deck becomes active.
  const sel = saved.get<unknown>('sel', null);
  const selPair = isObject(sel) ? legalPair(sel.els) : null;
  let active = -1;
  if (selPair) {
    active = inUse.get(selPair.join('+')) ?? slots.findIndex(s => s !== null && sameElements(elementsOf(s.cards), selPair));
    if (active < 0 && any) {
      // That pair still used the legacy default deck: give it a slot of its own.
      const free = slots.indexOf(null);
      if (free >= 0) { slots[free] = { name: elementsLabel(selPair), cards: makeDefaultDeck(selPair, collection, budget) }; active = free; }
    }
  }
  if (!any) return null;
  if (active < 0) active = slots.findIndex(Boolean);
  return { slots, active };
}

/**
 * Makes sure there is at least one deck that is valid for the current collection and budget (adds
 * a "Starter" deck to the first empty slot if needed; full slots are never overwritten) and that
 * the active slot holds a deck. Returns the same object if nothing changed.
 */
export function ensurePlayable(store: DeckStore, collection: string[], budget: number): DeckStore {
  const hasValid = store.slots.some(s => s && validate(s.cards, collection, budget).ok);
  let { slots, active } = store;
  if (!hasValid) {
    const free = slots.indexOf(null);
    if (free >= 0) {
      slots = slots.map((s, i) => (i === free ? { name: 'Starter', cards: makeDefaultDeck(STARTER_ELEMENTS, collection, budget) } : s));
      if (!slots[active] || slots.every((s, i) => !s || i === free)) active = free;
    }
  }
  if (!slots[active]) active = Math.max(0, slots.findIndex(Boolean));
  return slots === store.slots && active === store.active ? store : { slots, active };
}

export function loadStore(beatenRivalIds: string[]): DeckStore {
  const collection = collectionFor(beatenRivalIds), budget = budgetForRivals(beatenRivalIds);
  const raw = saved.get<unknown>(STORE_KEY, null);
  let store: DeckStore;
  let dirty = false;
  if (raw !== null && isObject(raw)) store = sanitizeStore(raw);
  else {
    store = migrateLegacy(collection, budget) ?? sanitizeStore(null);
    dirty = true;
  }
  const playable = ensurePlayable(store, collection, budget);
  if (dirty || playable !== store) saveStore(playable);
  return playable;
}

export function saveStore(store: DeckStore): void {
  const clean = sanitizeStore(store);
  saved.set(STORE_KEY, { v: STORE_VERSION, slots: clean.slots, active: clean.active });
}
