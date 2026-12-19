// Cycle 5: the five launch species and the stacking counters.
import { describe, expect, it } from 'vitest';
import { CARD_LIST } from '../data/catalog';
import { aimChoice } from './ai';
import { applyAction, aimTargets, chooseAiAction, legalActions, unitView } from './index';
import { act, clean, place, started } from './test-helpers';
import type { DuelState, Target } from './types';

const play = (s: DuelState, handIndex: number, target: Target | null = null) => act(s, { type: 'play', handIndex, target });
const slot = (side: 'p' | 'e', n: number): Target => ({ kind: 'slot', side, slot: n });
const endTurn = (s: DuelState) => act(s, { type: 'endTurn' });

describe('species data', () => {
  it('each launch species spans its documented elements and has its signature keyword', () => {
    const els = { dwarf: ['stone', 'ember'], elf: ['gale', 'tide'], orc: ['ember', 'storm'], beast: ['gale', 'stone', 'frost'], tidefolk: ['tide', 'frost', 'storm'] };
    const sig = { dwarf: 'shieldwall', elf: 'volley', orc: 'warband', beast: 'pack', tidefolk: 'current' };
    for (const [sp, list] of Object.entries(els)) {
      const cards = CARD_LIST.filter(c => c.species === sp);
      expect(cards.length, sp).toBeGreaterThanOrEqual(4);
      expect(new Set(cards.map(c => c.el))).toEqual(new Set(list));
      for (const c of cards) expect(c.kw, c.id).toContain(sig[sp as keyof typeof sig]);
    }
  });
});

describe('Dwarfs: Shieldwall', () => {
  it('armour counts Dwarfs beside it and updates after movement and removal', () => {
    const s = clean(started(), ['e9', 'g2'], 10);
    place(s, 'p', 1, 'dw2');
    place(s, 'p', 2, 'dw2');
    place(s, 'p', 3, 'dw1');
    expect(unitView(s, 'p', 2)?.armour).toBe(2);
    expect(unitView(s, 'p', 1)?.armour).toBe(1);
    // Gust the right Dwarf away: the middle one drops to 1 armour
    const moved = play(s, 1, { kind: 'move', side: 'p', from: 3, slot: 5 });
    expect(unitView(moved, 'p', 2)?.armour).toBe(1);
    moved.p.slots[1] = null;
    expect(unitView(moved, 'p', 2)?.armour).toBe(0);
  });

  it('armour cuts strikes and card damage but not poison', () => {
    let s = clean(started(), [], 10);
    place(s, 'e', 1, 'dw2');
    place(s, 'e', 2, 'dw2', { poison: 2, hp: 10, maxHp: 10 });
    place(s, 'e', 3, 'dw2');
    place(s, 'p', 2, 's7');                          // Mountain Giant 5 atk (Stone beats Frost only)
    s = endTurn(s);                                 // 5 - 2 armour = 3, then the rival turn starts: poison 2 in full
    expect(s.e.slots[2]?.hp).toBe(5);
  });

  it('a Shieldwall Dwarf between two Dwarfs takes 2 less from a spell', () => {
    const s = clean(started(), ['e9'], 10);          // Flare Lance: 3 damage
    place(s, 'e', 1, 'dw1');
    place(s, 'e', 2, 'dw2');
    place(s, 'e', 3, 'dw1');
    expect(play(s, 0, slot('e', 2)).e.slots[2]?.hp).toBe(2);
  });

  it('Runesmith grows when you Attune', () => {
    const s = clean(started(), ['e1'], 10);
    place(s, 'p', 0, 'dw3');
    const r = act(s, { type: 'attune', handIndex: 0 });
    expect(r.p.slots[0]).toMatchObject({ atk: 3, hp: 5 });
  });
});

describe('Elves: Volley', () => {
  it('strikes its aimed enemy unit; with nothing there it strikes straight across', () => {
    let s = clean(started(), [], 10);
    place(s, 'p', 0, 'el1');                         // Elf Archer 2/2 Volley
    place(s, 'e', 4, 's7', { hp: 9 });
    expect(aimTargets(s, 'p', 0)).toEqual([4]);
    s = act(s, { type: 'aim', slot: 0, target: 4 });
    expect(unitView(s, 'p', 0)?.strikes).toBe(4);
    const hit = endTurn(s);
    expect(hit.e.slots[4]?.hp).toBe(6);              // 2 + 1 (Gale beats Stone)
    s.e.slots[4] = null;
    const fallback = endTurn(s);
    expect(fallback.e.life).toBe(38);                // aim empty: straight across to the mage
  });

  it('Volley ignores Soar and Ward when aimed', () => {
    let s = clean(started(), [], 10);
    place(s, 'p', 0, 'el2');                         // Glade Warden 2/4
    place(s, 'e', 1, 's3');                          // Bulwark (Ward) beside lane 0
    place(s, 'e', 5, 'g6');                          // Storm Roc (Soar)
    s = act(s, { type: 'aim', slot: 0, target: 5 });
    expect(endTurn(s).e.slots[5]?.hp).toBe(3);
  });

  it('every board state has a legal Volley resolution', () => {
    const s = clean(started(), [], 10);
    place(s, 'p', 2, 'el1');
    expect(aimTargets(s, 'p', 2)).toEqual([]);       // no enemy units: nothing to aim at
    expect(unitView(s, 'p', 2)?.strikes).toBe(-1);   // strikes the mage
    expect(() => applyAction(s, { type: 'aim', slot: 2, target: 0 })).toThrow();
  });

  it('Sylvan Marksman gains attack from the hand, capped at +2', () => {
    const s = clean(started(), ['e1', 'e1', 'e1', 'e1', 'e1', 'e1'], 10);
    place(s, 'p', 0, 'el3');
    expect(unitView(s, 'p', 0)?.atk).toBe(4);
    s.p.hand = ['e1', 'e1'];
    expect(unitView(s, 'p', 0)?.atk).toBe(3);
  });

  it('the AI aims at the unit it can kill', () => {
    const s = clean(started(), [], 0);
    place(s, 'p', 0, 'el1');
    place(s, 'e', 0, 's7');
    place(s, 'e', 3, 'e1');                          // Cinder Imp 2/1
    const a = aimChoice(s);
    expect(a).toEqual({ type: 'aim', slot: 0, target: 3 });
    expect(chooseAiAction(s)).toEqual(a);
    const aimed = act(s, a!);
    expect(chooseAiAction(aimed)).toEqual({ type: 'endTurn' });
    expect(legalActions(aimed).filter(x => x.type === 'aim')).toHaveLength(1);
  });
});

describe('Orcs: Warband', () => {
  it('+1 attack for each other ready Orc, capped at +3; sick and frozen Orcs do not count', () => {
    let s = clean(started(), [], 10);
    for (const l of [0, 1, 2, 3, 4]) place(s, 'p', l, 'or1');   // five 2/1 Raiders
    expect(unitView(s, 'p', 0)?.atk).toBe(5);        // 2 + 3 (capped)
    s.p.slots[3]!.sick = true;
    s.p.slots[4]!.frozen = 1;
    expect(unitView(s, 'p', 0)?.atk).toBe(4);        // 2 + 2
    s = endTurn(s);
    expect(s.e.life).toBe(40 - 4 * 3);               // three ready Raiders strike for 4
  });

  it('Bloodrage Brute hits harder when your mage is hurt; Warchief readies Orcs', () => {
    const s = clean(started(), ['or4'], 10);
    place(s, 'p', 0, 'or3');
    expect(unitView(s, 'p', 0)?.atk).toBe(3);
    s.p.life = 20;
    expect(unitView(s, 'p', 0)?.atk).toBe(5);
    place(s, 'p', 1, 'or1', { sick: true });
    const r = play(s, 0, slot('p', 2));
    expect(r.p.slots[1]?.sick).toBe(false);
  });
});

describe('Beasts: Pack', () => {
  it('+1 attack beside another Beast, updated on removal', () => {
    const s = clean(started(), [], 10);
    place(s, 'p', 0, 'bs1');
    place(s, 'p', 2, 'bs1');
    expect(unitView(s, 'p', 0)?.atk).toBe(2);
    place(s, 'p', 1, 'bs3');
    expect([0, 1, 2].map(l => unitView(s, 'p', l)?.atk)).toEqual([3, 3, 3]);
    s.p.slots[1] = null;
    expect(unitView(s, 'p', 0)?.atk).toBe(2);
  });
});

describe('Tidefolk: Current', () => {
  it('Reef Skirmisher poisons on Flow and grows on Ebb', () => {
    const s = clean(started(), ['tf1'], 10);
    place(s, 'e', 0, 's7');
    expect(play(s, 0, slot('p', 0)).e.slots[0]?.poison).toBe(1);
    s.round = 2;
    expect(play(s, 0, slot('p', 0)).p.slots[0]?.hp).toBe(4);
  });
});

describe('species counters', () => {
  it('Fracture hits every enemy that shares a species; Infighting only adjacent ones', () => {
    const s = clean(started(), ['w12', 'e19'], 10);
    place(s, 'e', 0, 'bs1');
    place(s, 'e', 1, 's7');
    place(s, 'e', 2, 'bs1');
    place(s, 'e', 4, 'or3');
    const f = play(s, 0);
    expect([f.e.slots[0]?.hp, f.e.slots[1]?.hp, f.e.slots[2]?.hp, f.e.slots[4]?.hp]).toEqual([1, 9, 1, 5]);
    expect(play(s, 1).e.slots.map(u => u?.hp ?? null)).toEqual([3, 9, 3, null, 5, null]);   // no Beast is beside a Beast
    const t = clean(started(), ['e19'], 10);
    place(t, 'e', 0, 'bs1');
    place(t, 'e', 1, 'bs4');
    place(t, 'e', 3, 'bs1');
    expect(play(t, 0).e.slots.map(u => u?.hp ?? null)).toEqual([null, 3, null, 3, null, null]);
  });
});
