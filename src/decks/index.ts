// THE DECK SYSTEM'S PUBLIC API (contract). The deck agent implements it; the UI imports only this.
// Implementation: limits.ts (numbers), points.ts (card points, budget), rules.ts (validation, rival
// and default decks), store.ts (saving, legacy migration).
import type { RivalDef } from '../data/rivals';
import type { CardId, Element } from '../engine/types';
import { budgetForRivals, collectionFor, elementsOf, expand, rivalCards, validate } from './rules';
import { loadStore, saveStore } from './store';

/** card id -> copies (1..MAX_COPIES). */
export type DeckCards = Record<CardId, number>;

export interface NamedDeck { name: string; cards: DeckCards }

/** The player's saved decks: a fixed number of named slots, one of them active. */
export interface DeckStore { slots: (NamedDeck | null)[]; active: number }

export interface DeckValidation {
  ok: boolean;
  errors: string[];          // human-readable, shown in the builder
  size: number;
  elements: Element[];
  points: { raw: number; multiplier: number; total: number; budget: number };
}

export { DECK_MIN, DECK_MAX, MAX_COPIES, MAX_ELEMENTS, DECK_SLOTS } from './limits';

/** Card ids the player may put in decks: all core and extra cards, plus rares of beaten rivals. */
export function playerCollection(beatenRivalIds: string[]): CardId[] {
  return collectionFor(beatenRivalIds);
}

/** The deck-point budget, rising with progress (see points.ts for the numbers). */
export function deckBudget(beatenRivalIds: string[]): number { return budgetForRivals(beatenRivalIds); }

export function validateDeck(cards: DeckCards, collection: CardId[], budget: number): DeckValidation {
  return validate(cards, collection, budget);
}

export function deckElements(cards: DeckCards): Element[] {
  return elementsOf(cards);
}

/** The deck as a flat list of card ids (unshuffled; the engine shuffles). */
export function expandDeck(cards: DeckCards): CardId[] {
  return expand(cards);
}

/** The rival's duel deck. */
export function rivalDeck(rival: RivalDef): CardId[] {
  return expand(rivalCards(rival));
}

/** Loads saved decks (migrating legacy saves), guaranteeing a valid active deck. */
export function loadDeckStore(beatenRivalIds: string[]): DeckStore {
  return loadStore(beatenRivalIds);
}

export function saveDeckStore(store: DeckStore): void { saveStore(store); }

/** The active deck's cards. */
export function activeDeck(store: DeckStore): NamedDeck {
  const deck = store.slots[store.active];
  if (!deck) throw new Error('No active deck');
  return deck;
}

// Extras beyond the contract, for the deck builder and tests.
export { cardPoints, elementMultiplier, BASE_BUDGET, BUDGET_PER_RIVAL, RARE_BONUS } from './points';
export { compareCards, deckSize, makeDefaultDeck as defaultDeck, schoolsOf as deckSchools, SCHOOLS } from './rules';
export { sanitizeCards, sanitizeStore } from './store';
export { NAME_MAX } from './limits';
