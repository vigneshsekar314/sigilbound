import { beforeEach, describe, expect, it } from 'vitest';
import { DECK_SLOTS, activeDeck, deckBudget, loadDeckStore, playerCollection, saveDeckStore, validateDeck } from './index';

// A minimal in-memory localStorage for the node test environment.
const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
};
const KEY = (k: string) => `omarchy-game:sigilbound:${k}`;
const put = (k: string, v: unknown) => mem.set(KEY(k), typeof v === 'string' ? v : JSON.stringify(v));
const stored = () => JSON.parse(mem.get(KEY('deckStore')) ?? 'null') as { slots: unknown[]; active: number } | null;

const isValid = (cards: Record<string, number>, beaten: string[] = []) =>
  validateDeck(cards, playerCollection(beaten), deckBudget(beaten)).ok;

beforeEach(() => mem.clear());

describe('loadDeckStore: fresh', () => {
  it('creates a valid starter deck and saves it', () => {
    const store = loadDeckStore([]);
    expect(store.slots.length).toBe(DECK_SLOTS);
    expect(activeDeck(store).name).toBe('Starter');
    expect(isValid(activeDeck(store).cards)).toBe(true);
    expect(stored()?.active).toBe(store.active);
  });
  it('round-trips through saveDeckStore', () => {
    const store = loadDeckStore([]);
    const next = { slots: store.slots.map((s, i) => (i === 3 ? { name: 'Mine', cards: { e1: 2 } } : s)), active: 3 };
    saveDeckStore(next);
    expect(loadDeckStore([])).toEqual(next);
  });
});

describe('loadDeckStore: legacy migration', () => {
  it('turns legacy slots into named slots, clamping copies and dropping unknown cards', () => {
    put('slots', [
      { name: 'Burn', els: ['ember', 'gale'], cards: { e1: 2, e2: 9, g1: 2, nope: 2 } },
      null,
      { name: '', els: ['tide', 'stone'], cards: { t1: 2, s1: 1 } },
    ]);
    const store = loadDeckStore([]);
    expect(store.slots[0]).toEqual({ name: 'Burn', cards: { e1: 2, e2: 3, g1: 2 } });
    expect(store.slots[2]).toEqual({ name: 'Tide + Stone 3', cards: { t1: 2, s1: 1 } });
    // None of these is a legal deck now, so a Starter is added in the first free slot.
    expect(store.slots[1]?.name).toBe('Starter');
    expect(isValid(store.slots[1]!.cards)).toBe(true);
  });

  it('adds legacy per-pair decks as slots named after the pair, and activates the sel pair', () => {
    const emberTide = Object.fromEntries(['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 't1', 't2', 't3', 't4', 't5', 't6', 't7'].map(id => [id, 2]));
    const galeStone = Object.fromEntries(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 's1', 's2', 's3', 's4', 's5', 's6', 's7'].map(id => [id, 2]));
    put('slots', [{ name: 'Saved ET', els: ['ember', 'tide'], cards: emberTide }]);
    put('decks', { 'ember+tide': emberTide, 'gale+stone': galeStone, 'bogus+pair': { e1: 2 }, 'ember+gale': {} });
    put('sel', { opp: 0, els: ['stone', 'gale'] });
    const store = loadDeckStore([]);
    expect(store.slots[0]?.name).toBe('Saved ET');       // the identical pair deck is not duplicated
    expect(store.slots[1]).toEqual({ name: 'Gale + Stone', cards: galeStone });
    expect(store.slots.filter(Boolean).length).toBe(2);   // valid decks exist: no Starter
    expect(store.active).toBe(1);
  });

  it('gives the sel pair its default deck when it had no custom deck', () => {
    put('decks', { 'ember+tide': { e1: 2, t1: 2 } });
    put('sel', { opp: 2, els: ['gale', 'ember'] });
    const store = loadDeckStore([]);
    const act = activeDeck(store);
    expect(act.name).toBe('Ember + Gale');
    expect(isValid(act.cards)).toBe(true);
  });

  it('keeps an over-budget legacy deck active, alongside a valid Starter', () => {
    const fat: Record<string, number> = {};
    for (const id of ['e3', 'e4', 'e5', 'e6', 'e7', 'e10', 'e11', 't4', 't5', 't6', 't7', 't9', 't10', 't11']) fat[id] = 2;
    for (const id of ['e8', 'e9', 't1', 't3', 't8', 't2']) fat[id] = 2; // 40 cards
    put('decks', { 'ember+tide': fat });
    put('sel', { opp: 0, els: ['tide', 'ember'] });
    const store = loadDeckStore([]);
    expect(activeDeck(store).cards).toEqual(fat);
    expect(isValid(fat)).toBe(false);
    expect(store.slots.some(s => s?.name === 'Starter' && isValid(s.cards))).toBe(true);
  });

  it('migrates only once: an existing store wins over legacy keys', () => {
    loadDeckStore([]);
    put('slots', [{ name: 'Late', els: ['ember', 'tide'], cards: { e1: 2 } }]);
    expect(loadDeckStore([]).slots.some(s => s?.name === 'Late')).toBe(false);
  });

  it('respects beaten rivals when judging migrated decks', () => {
    const cards: Record<string, number> = { e1: 2, e2: 2, e3: 2, e4: 2, e5: 2, e6: 2, g1: 2, g2: 2, g3: 2, g4: 2, g6: 2, x_skyblade: 2 };
    put('decks', { 'ember+gale': cards });
    const store = loadDeckStore(['sable']);
    expect(isValid(cards, ['sable'])).toBe(true);
    expect(store.slots.filter(Boolean).length).toBe(1);
  });
});

describe('loadDeckStore: junk', () => {
  const junk: unknown[] = [
    'not json{', '42', 'null', '[]', '"str"', { slots: 'x' }, { slots: [1, 'a', null, { name: 5, cards: 'q' }], active: 99 },
    { slots: [{ name: 'A', cards: { e1: -3, e2: 'x', e3: 1.7, zz: 2, t1: Infinity } }], active: -1 },
  ];
  it.each(junk.map((j, i) => [i, j] as const))('survives junk #%s', (_, value) => {
    put('deckStore', value);
    put('slots', 'garbage'); put('decks', [1, 2]); put('sel', { els: 'no' });
    const store = loadDeckStore(['nobody', 'pip']);
    expect(store.slots.length).toBe(DECK_SLOTS);
    expect(store.active).toBeGreaterThanOrEqual(0);
    expect(() => activeDeck(store)).not.toThrow();
    expect(store.slots.some(s => s && isValid(s.cards, ['pip']))).toBe(true);
    for (const s of store.slots) if (s) for (const n of Object.values(s.cards)) expect(Number.isInteger(n) && n >= 1 && n <= 3).toBe(true);
  });
  it('sanitises card counts', () => {
    put('deckStore', { slots: [{ name: '  A  ', cards: { e1: -3, e2: 'x', e3: 1.7, zz: 2, e4: 7 } }], active: 0 });
    expect(loadDeckStore([]).slots[0]).toEqual({ name: 'A', cards: { e3: 1, e4: 3 } });
  });
  it('survives a throwing localStorage', () => {
    const real = globalThis.localStorage;
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    try { expect(activeDeck(loadDeckStore([])).name).toBe('Starter'); }
    finally { (globalThis as { localStorage?: unknown }).localStorage = real; }
  });
});
