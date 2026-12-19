import { describe, expect, it } from 'vitest';
import { CARD_LIST, getCard } from '../data/catalog';
import { RIVALS } from '../data/rivals';
import type { Element } from '../engine/types';
import {
  BASE_BUDGET, BUDGET_PER_RIVAL, DECK_MAX, DECK_MIN, cardPoints, deckBudget, deckElements, deckSize, defaultDeck,
  elementMultiplier, expandDeck, playerCollection, rivalDeck, validateDeck, type DeckCards,
} from './index';

const ALL_RIVALS = RIVALS.map(r => r.id);
/** The first seven core cards of each element (the original core sets), n copies each. */
const coreOf = (els: Element[], n = 2): DeckCards =>
  Object.fromEntries(els.flatMap(el => CARD_LIST.filter(c => c.el === el && c.rarity === 'core').slice(0, 7)).map(c => [c.id, n]));

describe('points', () => {
  it('prices cards at cost + 1, rares +2', () => {
    expect(cardPoints('e2')).toBe(2);        // Spark, cost 1
    expect(cardPoints('e7')).toBe(8);        // Pyre Titan, cost 7
    expect(cardPoints('x_kindle')).toBe(4);  // Kindle, cost 1, rare
    expect(cardPoints('x_oblivion')).toBe(8);
    for (const c of CARD_LIST) expect(Number.isInteger(cardPoints(c.id)) && cardPoints(c.id) >= 1).toBe(true);
  });

  it('multiplies by element count', () => {
    expect(elementMultiplier(1)).toBe(1);
    expect(elementMultiplier(2)).toBe(1.15);
    expect(elementMultiplier(3)).toBe(1.35);
  });

  it('reports raw × multiplier = total', () => {
    const mono: DeckCards = { e1: 3, e2: 3, e3: 3, e4: 3, e8: 3, e9: 3, e10: 2 }; // 20 ember cards
    const v = validateDeck(mono, playerCollection([]), 999);
    expect(v.points).toEqual({ raw: 3 * (2 + 2 + 4 + 5 + 3 + 3) + 2 * 5, multiplier: 1, total: 67, budget: 999 });
    const two = validateDeck({ ...mono, t1: 1 }, playerCollection([]), 999);
    expect(two.points.multiplier).toBe(1.15);
    expect(two.points.total).toBe(Math.round((67 + 3) * 1.15));
  });
});

describe('budget', () => {
  it('starts at the base and grows with each beaten rival', () => {
    expect(deckBudget([])).toBe(BASE_BUDGET);
    expect(deckBudget(['pip'])).toBe(BASE_BUDGET + BUDGET_PER_RIVAL);
    expect(deckBudget(['pip', 'marrow', 'pip', 'nobody'])).toBe(BASE_BUDGET + 2 * BUDGET_PER_RIVAL);
    expect(deckBudget(ALL_RIVALS)).toBeGreaterThan(deckBudget(ALL_RIVALS.slice(0, 8)));
  });

  it('fits a sensible two-element deck at the start', () => {
    const pairs: Element[][] = [['ember', 'tide'], ['ember', 'gale'], ['gale', 'stone'], ['tide', 'stone'], ['ember', 'stone'], ['tide', 'gale']];
    for (const els of pairs) {
      const v = validateDeck(coreOf(els), playerCollection([]), deckBudget([]));
      expect(v.size).toBe(28);
      expect(v.errors).toEqual([]);
    }
  });

  it('never fits a 40-card three-element deck of expensive cards', () => {
    const els: Element[] = ['ember', 'tide', 'gale'];
    const pricey = CARD_LIST.filter(c => els.includes(c.el) && c.rarity !== 'rare' && c.cost >= 4);
    const cards: DeckCards = {};
    for (let i = 0; deckSize(cards) < DECK_MAX; i++) { const id = pricey[i % pricey.length]!.id; cards[id] = (cards[id] ?? 0) + 1; }
    const v = validateDeck(cards, playerCollection(ALL_RIVALS), deckBudget(ALL_RIVALS));
    expect(v.errors.some(e => e.startsWith('Over budget'))).toBe(true);
  });

  it('lets a full collection afford a broad 40-card three-element deck only late', () => {
    // Every core card of three elements ×2 is 42; drop the two priciest copies.
    const cards = coreOf(['ember', 'tide', 'stone']);
    cards.e7 = 1; cards.s7 = 1;
    const early = validateDeck(cards, playerCollection([]), deckBudget([]));
    const late = validateDeck(cards, playerCollection(ALL_RIVALS), deckBudget(ALL_RIVALS));
    expect(early.size).toBe(40);
    expect(early.ok).toBe(false);
    expect(late.ok).toBe(true);
  });
});

describe('validateDeck', () => {
  const col = playerCollection([]);
  it('accepts a legal deck', () => {
    const v = validateDeck(coreOf(['ember', 'tide']), col, 150);
    expect(v).toMatchObject({ ok: true, errors: [], size: 28, elements: ['ember', 'tide'] });
  });
  it('reports size', () => {
    expect(validateDeck(coreOf(['ember'], 2), col, 999).errors).toEqual(['Too few cards: 14 / 20']);
    const big = coreOf(['ember', 'tide', 'gale'], 2);
    expect(validateDeck(big, col, 999).errors).toEqual(['Too many cards: 42 / 40']);
  });
  it('reports copies', () => {
    const cards = { ...coreOf(['ember', 'tide']), e7: 4 };
    expect(validateDeck(cards, col, 999).errors).toEqual(['Pyre Titan: 4 copies (max 3)']);
  });
  it('reports elements', () => {
    const cards: DeckCards = { e1: 3, e2: 3, t1: 3, t2: 3, g1: 3, g2: 3, s1: 3 };
    expect(validateDeck(cards, col, 999).errors).toEqual(['4 elements (max 3)']);
  });
  it('reports budget', () => {
    const v = validateDeck(coreOf(['ember', 'tide']), col, 120);
    expect(v.errors).toEqual(['Over budget: 147 / 120 points']);
  });
  it('reports cards outside the collection', () => {
    const cards = { ...coreOf(['gale', 'stone']), x_skyblade: 1 };
    expect(validateDeck(cards, col, 999).errors).toEqual(['Not in your collection: Skyblade']);
    expect(validateDeck(cards, playerCollection(['sable']), 999).ok).toBe(true);
  });
});

describe('collection', () => {
  it('holds every core and extra card, and no rares or campaign-only cards, at the start', () => {
    const col = playerCollection([]);
    expect(col.length).toBe(CARD_LIST.filter(c => (c.rarity === 'core' || c.rarity === 'extra') && !c.campaign).length);
    expect(col).not.toContain('og1');
    expect(col.some(id => getCard(id).rarity === 'rare')).toBe(false);
  });
  it('adds the rare of each beaten rival', () => {
    const col = playerCollection(['pip', 'archon']);
    expect(col).toContain('x_kindle');
    expect(col).toContain('x_oblivion');
    expect(col).not.toContain('x_skyblade');
    expect(playerCollection(ALL_RIVALS).length).toBe(playerCollection([]).length + RIVALS.length);
  });
});

describe('deck helpers', () => {
  it('lists elements in canonical order', () => {
    expect(deckElements({ s1: 1, e1: 2 })).toEqual(['ember', 'stone']);
    expect(deckElements({})).toEqual([]);
  });
  it('expands counts to a flat list', () => {
    const list = expandDeck({ e1: 2, t1: 3 });
    expect(list.length).toBe(5);
    expect(list.filter(id => id === 't1').length).toBe(3);
    expect(expandDeck({})).toEqual([]);
  });
  it('builds a valid default deck for every pair, at every stage', () => {
    for (const beaten of [[], ALL_RIVALS]) {
      const col = playerCollection(beaten), budget = deckBudget(beaten);
      for (const a of ['ember', 'tide', 'gale', 'stone'] as Element[]) {
        for (const b of ['ember', 'tide', 'gale', 'stone'] as Element[]) {
          if (a >= b) continue;
          const v = validateDeck(defaultDeck([a, b], col, budget), col, budget);
          expect(v.errors).toEqual([]);
          expect(v.elements.length).toBe(2);
        }
      }
    }
  });
  it('trims the default deck to a tight budget', () => {
    const col = playerCollection([]);
    const v = validateDeck(defaultDeck(['ember', 'tide'], col, 100), col, 100);
    expect(v.ok).toBe(true);
    expect(v.size).toBeGreaterThanOrEqual(DECK_MIN);
  });
});

describe('rivalDeck', () => {
  it.each(RIVALS.map(r => [r.id, r] as const))('%s has a 30-62 card deck of its elements and its rare ×2', (_, rival) => {
    const deck = rivalDeck(rival);
    expect(deck.length).toBeGreaterThanOrEqual(30);
    const school = rival.school ? 5 : 0;
    expect(deck.length).toBeLessThanOrEqual((rival.els.length > 2 ? 62 : 40) + school);
    expect(deck.filter(id => id === rival.rare).length).toBe(2);
    for (const id of deck) {
      const c = getCard(id);
      if (c.school) expect(c.school).toBe(rival.school);
      else expect(rival.els).toContain(c.el);
    }
    expect(deck.filter(id => getCard(id).rarity === 'rare' && id !== rival.rare)).toEqual([]);
  });
  it('trims two-element decks to 40 and gives the Archon one of every core card', () => {
    const pip = rivalDeck(RIVALS.find(r => r.id === 'pip')!);
    expect(pip.length).toBe(40);
    for (const c of CARD_LIST) if (['ember', 'gale'].includes(c.el) && c.rarity === 'core') expect(pip).toContain(c.id);
    const archon = rivalDeck(RIVALS.find(r => r.id === 'archon')!);
    expect(archon.length).toBe(CARD_LIST.filter(c => c.rarity === 'core').length + 2 + 5);   // + Shadow school
  });

  it('puts Frost and Storm in rival decks', () => {
    const all = RIVALS.flatMap(r => rivalDeck(r).map(id => getCard(id).el));
    expect(all).toContain('frost');
    expect(all).toContain('storm');
  });
});
