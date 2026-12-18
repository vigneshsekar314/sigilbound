import { describe, expect, it } from 'vitest';
import { CARD_LIST } from '../data/catalog';
import { BEATS, ELEMENTS } from '../data/elements';
import { deckBudget, defaultDeck, playerCollection, validateDeck } from '../decks';
import { applyAction, chooseAiAction, createDuel } from './index';
import { act, clean, makeSetup, place, started } from './test-helpers';
import type { DuelState, Target } from './types';

const play = (s: DuelState, handIndex: number, target: Target | null = null) => act(s, { type: 'play', handIndex, target });
const slot = (side: 'p' | 'e', n: number): Target => ({ kind: 'slot', side, slot: n });

describe('six-element wheel', () => {
  it('is one cycle through all six elements', () => {
    const seen = new Set<string>();
    let el = ELEMENTS[0]!;
    for (let i = 0; i < 6; i++) { seen.add(el); el = BEATS[el]; }
    expect(seen.size).toBe(6);
    expect(el).toBe(ELEMENTS[0]);
  });

  it('every element can build a legal mono-element deck, and the starter deck still works', () => {
    const collection = playerCollection([]), budget = deckBudget([]);
    for (const element of ELEMENTS) {
      const cards = defaultDeck([element], collection, budget);
      const v = validateDeck(cards, collection, budget);
      expect(v.ok, `${element}: ${v.errors.join('; ')}`).toBe(true);
      expect(v.elements).toEqual([element]);
    }
    const starter = defaultDeck(['ember', 'tide'], collection, budget);
    expect(validateDeck(starter, collection, budget).ok).toBe(true);
  });
});

describe('Frost', () => {
  it('Shatter only targets frozen enemy units and hits for 5', () => {
    const s = clean(started(), ['f4', 'f2'], 10);
    place(s, 'e', 0, 's7');
    expect(s.p.hand[0]).toBe('f4');
    const frozen = play(s, 1, slot('e', 0));     // Cold Snap freezes Mountain Giant (9 life)
    expect(frozen.e.slots[0]?.frozen).toBe(1);
    const shattered = play(frozen, 0, slot('e', 0));
    expect(shattered.e.slots[0]?.hp).toBe(4);
  });

  it('Slow cuts the next strike by 2, once', () => {
    let s = clean(started(), ['f6'], 10);
    place(s, 'e', 0, 'e7');                       // Pyre Titan 6 atk
    s = play(s, 0, slot('e', 0));
    expect(s.e.slots[0]?.slow).toBe(2);
    s = act(s, { type: 'endTurn' });
    s = act(s, { type: 'endTurn' });              // the Titan strikes the empty lane: the mage takes 6 - 2
    expect(s.p.life).toBe(36);
    expect(s.e.slots[0]?.slow).toBeUndefined();
  });
});

describe('Storm', () => {
  it('Overload takes mana from the next own turn only', () => {
    let s = clean(started(), ['w2'], 10);
    s = play(s, 0, { kind: 'mage', side: 'e' });
    expect(s.p.overload).toBe(1);
    expect(s.e.life).toBe(36);
    s = act(s, { type: 'endTurn' });
    s = act(s, { type: 'endTurn' });
    expect(s.p.mana).toBe(s.p.maxMana - 1);
    expect(s.p.overload).toBe(0);
    s = act(s, { type: 'endTurn' });
    s = act(s, { type: 'endTurn' });
    expect(s.p.mana).toBe(s.p.maxMana);
  });

  it('random effects replay exactly for a fixed seed and action sequence', () => {
    const run = (seed: number) => {
      let s = clean(started({ seed }), ['w3', 'w5'], 10);
      for (let i = 0; i < 4; i++) place(s, 'e', i, 's7');
      s = play(s, 0, slot('e', 0));
      s = play(s, 0);
      return s;
    };
    expect(run(77)).toEqual(run(77));
    const outcomes = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(seed => JSON.stringify(run(seed).e.slots.map(u => u?.hp))));
    expect(outcomes.size).toBeGreaterThan(1);
  });

  it('chain lightning never hits the same unit twice', () => {
    for (let seed = 1; seed <= 10; seed++) {
      let s = clean(started({ seed }), ['w3'], 10);
      for (let i = 0; i < 3; i++) place(s, 'e', i, 's7');
      s = play(s, 0, slot('e', 1));
      expect(s.e.slots.flatMap(u => (u ? [9 - u.hp] : [])).sort()).toEqual([1, 2, 3]);
    }
  });

  it('the AI plays whole duels with Frost and Storm decks', () => {
    const frost = CARD_LIST.filter(c => c.el === 'frost').flatMap(c => [c.id, c.id]);
    const storm = CARD_LIST.filter(c => c.el === 'storm').flatMap(c => [c.id, c.id]);
    for (let seed = 1; seed <= 8; seed++) {
      let s = createDuel(makeSetup({ seed, player: { name: 'P', deck: frost }, rival: { ...makeSetup().rival, deck: storm } }));
      for (let n = 0; s.phase !== 'over' && n < 800; n++) s = applyAction(s, chooseAiAction(s)).state;
      expect(s.phase).toBe('over');
    }
  });
});
