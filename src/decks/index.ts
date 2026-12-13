// THE DECK SYSTEM'S PUBLIC API (contract). The deck agent implements it; the UI imports only this.
// The bodies below are minimal placeholders so the app runs before the real implementation lands.
import { CARD_LIST } from '../data/catalog';
import type { RivalDef } from '../data/rivals';
import type { CardId, Element } from '../engine/types';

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

export const DECK_MIN = 20;
export const DECK_MAX = 40;
export const MAX_COPIES = 3;
export const MAX_ELEMENTS = 3;
export const DECK_SLOTS = 8;

/** Card ids the player may put in decks: all core and extra cards, plus rares of beaten rivals. */
export function playerCollection(beatenRivalIds: string[]): CardId[] {
  void beatenRivalIds;
  return CARD_LIST.filter(c => c.rarity !== 'rare').map(c => c.id);
}

/** The deck-point budget, rising with progress. */
export function deckBudget(beatenRivalIds: string[]): number { void beatenRivalIds; return 999; }

export function validateDeck(cards: DeckCards, collection: CardId[], budget: number): DeckValidation {
  void collection;
  const size = Object.values(cards).reduce((a, b) => a + b, 0);
  return { ok: true, errors: [], size, elements: deckElements(cards), points: { raw: 0, multiplier: 1, total: 0, budget } };
}

export function deckElements(cards: DeckCards): Element[] {
  const els = new Set<Element>();
  for (const c of CARD_LIST) if ((cards[c.id] ?? 0) > 0) els.add(c.el);
  return [...els];
}

/** The deck as a flat list of card ids (unshuffled; the engine shuffles). */
export function expandDeck(cards: DeckCards): CardId[] {
  return Object.entries(cards).flatMap(([id, n]) => Array<CardId>(n).fill(id));
}

/** The rival's duel deck. */
export function rivalDeck(rival: RivalDef): CardId[] {
  const ids = CARD_LIST.filter(c => rival.els.includes(c.el) && c.rarity !== 'rare').flatMap(c => [c.id, c.id]);
  return [...ids, rival.rare, rival.rare];
}

/** Loads saved decks (migrating legacy saves), guaranteeing a valid active deck. */
export function loadDeckStore(beatenRivalIds: string[]): DeckStore {
  void beatenRivalIds;
  const cards: DeckCards = {};
  for (const c of CARD_LIST) if ((c.el === 'ember' || c.el === 'tide') && c.rarity === 'core') cards[c.id] = 2;
  return { slots: [{ name: 'Starter', cards }, ...Array<null>(DECK_SLOTS - 1).fill(null)], active: 0 };
}

export function saveDeckStore(store: DeckStore): void { void store; }

/** The active deck's cards. */
export function activeDeck(store: DeckStore): NamedDeck {
  const deck = store.slots[store.active];
  if (!deck) throw new Error('No active deck');
  return deck;
}
