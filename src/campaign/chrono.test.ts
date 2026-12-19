// Cycle 9: the Chrono school (banked mana as charge), its trial and the one-time school change.
import { describe, expect, it } from 'vitest';
import { applyAction, createDuel } from '../engine';
import { CHRONO_MAX } from '../engine/school';
import { makeUnit } from '../engine/play';
import { getRival } from '../data/rivals';
import { rivalDeck } from '../decks';
import { createMage, type Mage } from './mage';
import { applyDuelResult, buy, changeSchool, schoolChangeBlock, shoalsShop } from './rewards';
import { SCHOOL_CHANGE_COST } from './data';

const AI = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
const deck = (id: string) => Array.from({ length: 20 }, () => id);
const win = { winner: 'player' as const, rounds: 9, playerLife: 10, rivalLife: 0, rivalId: 'tessaly' };

function chronoDuel() {
  const s = createDuel({ seed: 3, player: { name: 'You', deck: deck('s1'), school: 'chrono' }, rival: { name: 'R', short: 'R', id: 'r', deck: deck('s1'), ai: AI } });
  s.phase = 'main';
  return s;
}

describe('Chrono', () => {
  it('banks unspent mana as charge at the end of its turn, up to the cap', () => {
    const s = chronoDuel();
    s.p.mana = 4;
    s.p.charge = 0;
    expect(applyAction(s, { type: 'endTurn' }).state.p.charge).toBe(4);
    s.p.charge = 4;
    expect(applyAction(s, { type: 'endTurn' }).state.p.charge).toBe(CHRONO_MAX);
    // a non-Chrono mage banks nothing
    const t = chronoDuel();
    t.p.school = 'holy';
    t.p.mana = 4;
    t.p.charge = 0;
    expect(applyAction(t, { type: 'endTurn' }).state.p.charge).toBe(0);
  });

  it('Rewind restores a unit; Stasis freezes and slows; cards cost charge, not mana', () => {
    const s = chronoDuel();
    s.p.slots[0] = makeUnit(s, 'p', 's10');
    s.p.slots[0]!.hp = 1;
    s.p.slots[0]!.frozen = 1;
    s.p.slots[0]!.poison = 2;
    s.e.slots[2] = makeUnit(s, 'e', 'e1');
    s.p.hand = ['ch1', 'ch4'];
    s.p.charge = 4;
    s.p.mana = 1;
    let r = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 0 } }).state;
    expect(r.p.slots[0]).toMatchObject({ hp: 6, frozen: 0 });
    expect(r.p.slots[0]!.poison).toBeUndefined();
    expect([r.p.charge, r.p.mana]).toEqual([3, 1]);
    r = applyAction(r, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'e', slot: 2 } }).state;
    expect(r.e.slots[2]).toMatchObject({ frozen: 1, slow: 2 });
    expect(r.p.charge).toBe(0);
  });

  it("Tessaly plays as a Chrono mage", () => {
    const d = rivalDeck(getRival('tessaly'));
    expect(d).toEqual(expect.arrayContaining(['ch2', 'ch5']));
  });
});

describe('the Chrono trial and changing school', () => {
  const holy = (): Mage => ({ ...createMage({ name: 'Wren', portrait: 0, affinity: 'tide', school: 'holy', seed: 1 }), gold: 400 });

  it('is refused before the trial, then allowed once, for gold, dropping the old school\'s cards', () => {
    let m = holy();
    expect(schoolChangeBlock(m, 'chrono')).toMatch(/trial/);
    m = { ...m, decks: { ...m.decks, slots: m.decks.slots.map(d => (d ? { ...d, cards: { ...d.cards, ho1: 2 } } : d)) } };
    m = applyDuelResult(m, 'shoals-trial-chrono', win, 'k').mage;
    expect(m.learned).toEqual(expect.arrayContaining(['ch1', 'ch2', 'ch3']));
    const gold = m.gold;
    const r = changeSchool(m, 'chrono');
    expect(r.ok).toBe(true);
    expect(r.mage).toMatchObject({ school: 'chrono', schoolChanged: true, gold: gold - SCHOOL_CHANGE_COST });
    expect(r.mage.decks.slots.some(d => d && Object.keys(d.cards).some(id => id.startsWith('ho')))).toBe(false);
    expect(changeSchool(r.mage, 'chrono')).toMatchObject({ ok: false, error: 'You already follow that school.' });
    expect(schoolChangeBlock({ ...r.mage, school: 'holy' }, 'chrono')).toMatch(/once/);
    // the rest of the school is for sale in Saltmere, to a Chrono mage only
    expect(buy(r.mage, 'card:ch5', shoalsShop()).ok).toBe(true);
    expect(buy(m, 'card:ch5', shoalsShop())).toMatchObject({ ok: false, error: 'That belongs to another school.' });
  });
});
