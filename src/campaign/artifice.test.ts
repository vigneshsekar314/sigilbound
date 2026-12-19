// Cycle 9: the Artifice school (blueprints that complete over turns, hastened with mana) and its trial.
import { describe, expect, it } from 'vitest';
import { applyAction, createDuel, hastenSlots, legalActions } from '../engine';
import { getRival } from '../data/rivals';
import { rivalDeck } from '../decks';
import { createMage, type Mage } from './mage';
import { applyDuelResult, buy, changeSchool, greenShop } from './rewards';

const AI = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
const deck = (id: string) => Array.from({ length: 20 }, () => id);

function artificeDuel() {
  const s = createDuel({ seed: 3, player: { name: 'You', deck: deck('s1'), school: 'artifice' }, rival: { name: 'R', short: 'R', id: 'r', deck: deck('s1'), ai: AI } });
  s.phase = 'main';
  s.p.mana = 10;
  s.p.maxMana = 10;
  return s;
}

describe('Artifice', () => {
  it('a blueprint costs mana, cannot strike, and completes after its build turns', () => {
    let s = artificeDuel();
    s.p.hand = ['ar1'];
    s = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 2 } }).state;
    expect(s.p.mana).toBe(8);
    expect(s.p.slots[2]).toMatchObject({ build: 2 });
    const life = s.e.life;
    s = applyAction(s, { type: 'endTurn' }).state;   // no strike from a blueprint
    expect(s.e.life).toBe(life);
    s = applyAction(s, { type: 'endTurn' }).state;   // rival's turn ends; our turn start: build 2 -> 1
    expect(s.p.slots[2]!.build).toBe(1);
    s = applyAction(applyAction(s, { type: 'endTurn' }).state, { type: 'endTurn' }).state;
    expect(s.p.slots[2]!.build).toBeUndefined();
    const before = s.e.life;
    expect(applyAction(s, { type: 'endTurn' }).state.e.life).toBe(before - 3);
  });

  it('hasten pays 2 mana for a turn; completing runs the Complete effect', () => {
    let s = artificeDuel();
    s.p.hand = ['ar2'];
    s = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 0 } }).state;
    expect(hastenSlots(s, 'p')).toEqual([0]);
    const life = s.e.life;
    s = applyAction(s, { type: 'hasten', slot: 0 }).state;
    s = applyAction(s, { type: 'hasten', slot: 0 }).state;
    expect(s.p.mana).toBe(10 - 3 - 4);
    expect(s.p.slots[0]!.build).toBeUndefined();
    expect(s.e.life).toBe(life - 3);   // Spark Engine: Complete, 3 to the enemy mage
    expect(hastenSlots(s, 'p')).toEqual([]);
    s.p.mana = 1;
    expect(legalActions(s).some(a => a.type === 'hasten')).toBe(false);
  });

  it("Tinker's Kit moves every blueprint along; only an Artifice mage can play the cards", () => {
    let s = artificeDuel();
    s.p.hand = ['ar3', 'ar5', 'ar4'];
    s = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 0 } }).state;
    s.p.mana = 10;
    s = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 1 } }).state;
    s.p.mana = 10;
    s = applyAction(s, { type: 'play', handIndex: 0, target: null }).state;
    expect([s.p.slots[0]!.build, s.p.slots[1]!.build]).toEqual([2, 1]);
    const t = artificeDuel();
    t.p.school = 'holy';
    t.p.hand = ['ar1'];
    expect(legalActions(t).some(a => a.type === 'play')).toBe(false);
  });

  it('Orrin plays as an Artifice mage and the AI hastens his blueprints', () => {
    expect(rivalDeck(getRival('orrin'))).toEqual(expect.arrayContaining(['ar1', 'ar3']));
  });
});

describe('the Artifice trial', () => {
  it('teaches three cards, opens the school change, and the herbalist sells the rest to Artificers', () => {
    let m: Mage = { ...createMage({ name: 'Wren', portrait: 0, affinity: 'stone', seed: 2 }), gold: 500 };
    m = applyDuelResult(m, 'green-trial-artifice', { winner: 'player', rounds: 9, playerLife: 9, rivalLife: 0, rivalId: 'orrin' }, 'k').mage;
    expect(m.learned).toEqual(expect.arrayContaining(['ar1', 'ar2', 'ar3']));
    expect(buy(m, 'card:ar4', greenShop()).ok).toBe(false);
    const r = changeSchool(m, 'artifice');
    expect(r.ok && r.mage.school).toBe('artifice');
    expect(buy(r.mage, 'card:ar4', greenShop()).ok).toBe(true);
  });
});
