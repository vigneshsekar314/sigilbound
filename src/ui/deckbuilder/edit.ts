// Immutable edits to the deck store, used by the deck builder. Each returns a new store, or a
// string explaining why the edit is refused.
import { getCard } from '../../data/catalog';
import {
  DECK_MAX, MAX_COPIES, MAX_ELEMENTS, NAME_MAX, deckElements, deckSize,
  type DeckCards, type DeckStore, type NamedDeck,
} from '../../decks';

export type Edit = DeckStore | string;

const withSlot = (store: DeckStore, i: number, deck: NamedDeck | null, active = store.active): DeckStore =>
  ({ slots: store.slots.map((s, k) => (k === i ? deck : s)), active });

const defaultName = (i: number) => `Deck ${i + 1}`;

/** The active deck, or an empty one if the active slot is empty. */
export const currentDeck = (store: DeckStore): NamedDeck =>
  store.slots[store.active] ?? { name: defaultName(store.active), cards: {} };

export function addCopy(store: DeckStore, id: string): Edit {
  const deck = currentDeck(store), n = deck.cards[id] ?? 0;
  if (n >= MAX_COPIES) return `${getCard(id).name}: already ${MAX_COPIES} copies`;
  if (deckSize(deck.cards) >= DECK_MAX) return `The deck is full (${DECK_MAX} cards)`;
  const els = deckElements({ ...deck.cards, [id]: 1 });
  if (els.length > MAX_ELEMENTS) return `At most ${MAX_ELEMENTS} elements in a deck`;
  return withSlot(store, store.active, { ...deck, cards: { ...deck.cards, [id]: n + 1 } });
}

export function removeCopy(store: DeckStore, id: string): Edit {
  const deck = currentDeck(store), n = deck.cards[id] ?? 0;
  if (n <= 0) return `No ${getCard(id).name} in the deck`;
  const cards: DeckCards = { ...deck.cards, [id]: n - 1 };
  if (!cards[id]) delete cards[id];
  return withSlot(store, store.active, { ...deck, cards });
}

/** Renames a slot while typing (empty allowed until `finishName`). */
export function rename(store: DeckStore, i: number, name: string): Edit {
  const deck = store.slots[i];
  if (!deck) return 'Empty slot';
  return withSlot(store, i, { ...deck, name: name.slice(0, NAME_MAX) });
}

/** Trims a name when editing ends; an empty name falls back to "Deck n". */
export function finishName(store: DeckStore, i: number): DeckStore {
  const deck = store.slots[i];
  if (!deck) return store;
  const name = deck.name.replace(/\s+/g, ' ').trim() || defaultName(i);
  return name === deck.name ? store : withSlot(store, i, { ...deck, name });
}

export function selectSlot(store: DeckStore, i: number): Edit {
  if (!store.slots[i]) return 'Empty slot';
  return i === store.active ? store : { ...store, active: i };
}

/** A new empty deck in slot i (or the first empty slot), made active. */
export function newDeck(store: DeckStore, i = store.slots.indexOf(null)): Edit {
  if (i < 0 || store.slots[i]) return 'No empty slot';
  return withSlot(store, i, { name: defaultName(i), cards: {} }, i);
}

export function duplicate(store: DeckStore, i: number): Edit {
  const deck = store.slots[i], free = store.slots.indexOf(null);
  if (!deck) return 'Empty slot';
  if (free < 0) return 'No empty slot';
  const name = `${deck.name.slice(0, NAME_MAX - 5)} copy`;
  return withSlot(store, free, { name, cards: { ...deck.cards } }, free);
}

export function deleteSlot(store: DeckStore, i: number): Edit {
  if (!store.slots[i]) return 'Empty slot';
  if (store.slots.filter(Boolean).length <= 1) return 'Keep at least one deck';
  const slots = store.slots.map((s, k) => (k === i ? null : s));
  const active = i === store.active ? slots.findIndex(Boolean) : store.active;
  return { slots, active };
}
