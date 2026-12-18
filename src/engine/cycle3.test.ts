import { describe, expect, it } from 'vitest';
import { applyAction, canPlay, chooseAiAction, createDuel, effectiveCost, legalActions } from './index';
import { act, clean, makeSetup, place, started } from './test-helpers';
import type { DuelState, Target } from './types';

const play = (s: DuelState, handIndex: number, target: Target | null = null) =>
  act(s, { type: 'play', handIndex, target });

describe('cost floor and discount', () => {
  it('discounts by 1, stacks to a maximum of 2, and never goes below 1', () => {
    let s = clean(started(), ['g12', 'g12', 'g12', 'e4', 'e2'], 15);
    expect(effectiveCost(s, 'p', 'e4')).toBe(4);
    s = play(s, 0);
    expect(effectiveCost(s, 'p', 'e4')).toBe(3);
    expect(effectiveCost(s, 'p', 'e2')).toBe(1);   // Spark already at the floor
    s = play(s, 0);
    expect(effectiveCost(s, 'p', 'e4')).toBe(2);
    s = play(s, 0);                                  // third Quickening: cap holds
    expect(s.p.discount).toBe(2);
    expect(effectiveCost(s, 'p', 'e4')).toBe(2);
  });

  it('pays, allows, and lists plays using the same effective cost', () => {
    const s0 = clean(started(), ['g12', 'e4'], 4);
    expect(canPlay(s0, 'p', 1)).toBe(true);
    const s1 = play(s0, 0);                          // Quickening costs 2
    expect(s1.p.mana).toBe(2);
    expect(canPlay(s1, 'p', 0)).toBe(false);         // Fireball now 3
    s1.p.mana = 3;
    expect(canPlay(s1, 'p', 0)).toBe(true);
    expect(legalActions(s1).some(a => a.type === 'play')).toBe(true);
    expect(play(s1, 0, { kind: 'mage', side: 'e' }).p.mana).toBe(0);
  });

  it('wears off at the start of the next own turn', () => {
    let s = clean(started(), ['g12'], 5);
    s = play(s, 0);
    expect(s.p.discount).toBe(1);
    s = act(s, { type: 'endTurn' });
    s = act(s, { type: 'endTurn' });
    expect(s.p.discount).toBe(0);
  });

  it('Kindle now costs 1', () => {
    const s = clean(started(), ['x_kindle'], 1);
    expect(effectiveCost(s, 'p', 'x_kindle')).toBe(1);
    expect(play(s, 0).p.mana).toBe(2);
  });
});

describe('mana ceiling', () => {
  it('caps spendable mana from effects and Attune at the mana cap', () => {
    const s = clean(started(), ['x_kindle'], 15);
    expect(play(s, 0).p.mana).toBe(15);
    const t = clean(started(), ['e1'], 15);
    expect(act(t, { type: 'attune', handIndex: 0 }).p.mana).toBe(15);
  });
});

describe('once-per-turn draw effects', () => {
  it('lets each card id draw once a turn, shared by copies, even after withdrawing and replaying', () => {
    let s = clean(started(), ['t4', 't4'], 15);
    s.p.deck = ['e1', 'e1', 'e1', 'e1', 'e1'];
    s = play(s, 0);
    expect(s.p.hand).toHaveLength(3);
    s = play(s, 0);                                  // second Mirror Pool: no draw
    expect(s.p.hand).toHaveLength(2);
    expect(s.p.deck).toHaveLength(3);
    expect(s.p.drawn).toEqual(['t4']);

    let u = clean(started(), ['t1', 't7'], 15);
    u.p.deck = ['e1', 'e1', 'e1', 'e1'];
    u = play(u, 0, { kind: 'slot', side: 'p', slot: 0 });
    expect(u.p.deck).toHaveLength(3);
    u = play(u, 0);   // Maelstrom: withdraw every unit
    expect(u.p.hand).toContain('t1');
    u = play(u, u.p.hand.indexOf('t1'), { kind: 'slot', side: 'p', slot: 0 });
    expect(u.p.deck).toHaveLength(3);                // re-entering unit does not draw again
  });

  it('resets at the start of the side’s next turn', () => {
    let s = clean(started(), ['t4'], 15);
    s = play(s, 0);
    s = act(s, { type: 'endTurn' });
    s = act(s, { type: 'endTurn' });
    expect(s.p.drawn).toEqual([]);
  });
});

describe('turn and death effects', () => {
  it('Death effects run after the unit leaves, once, in death order', () => {
    const s = clean(started(), ['e6'], 15);
    place(s, 'p', 0, 'e12');                         // Ashen Husk: 2 to enemy mage
    place(s, 'p', 1, 'e12');
    place(s, 'e', 0, 'e12');                         // enemy Husk: 2 to your mage
    const r = applyAction(s, { type: 'play', handIndex: 0, target: null });
    expect(r.state.e.life).toBe(40 - 4);
    expect(r.state.p.life).toBe(40 - 2);
    const dies = r.steps.filter(x => x.event.type === 'die').length;
    expect(dies).toBe(3);
  });

  it('chained deaths resolve deterministically and skip vanished targets', () => {
    const run = () => {
      const s = clean(started(), ['e6'], 15);
      place(s, 'p', 0, 'e13', { hp: 1 });
      place(s, 'p', 1, 'e13', { hp: 1 });
      place(s, 'e', 2, 's3');
      place(s, 'e', 3, 'e13', { hp: 1 });
      return applyAction(s, { type: 'play', handIndex: 0, target: null });
    };
    const a = run(), b = run();
    expect(a.state).toEqual(b.state);
    expect(a.state.e.slots.every(u => u === null)).toBe(true);   // Inferno killed everything; keg sparks find no target
  });

  it('start and end of turn effects fire for the turn owner’s units only', () => {
    let s = clean(started(), [], 5);
    place(s, 'p', 0, 's12');
    place(s, 'p', 1, 't12');
    s.p.life = 30;
    s = act(s, { type: 'endTurn' });
    expect(s.p.life).toBe(31);                        // Brine Acolyte healed at the end of our turn
    s = act(s, { type: 'endTurn' });
    expect(s.p.mana).toBe(s.p.maxMana + 1);           // Geode: +1 on top of the refill
  });

  it('Death effects never run once a mage has fallen', () => {
    const s = clean(started(), ['e6'], 15);
    s.e.life = 2;
    place(s, 'p', 0, 'e12');
    place(s, 'p', 1, 'e12');
    s.p.life = 30;
    const r = applyAction(s, { type: 'play', handIndex: 0, target: null });
    expect(r.state.phase).toBe('over');
    expect(r.state.winner).toBe('p');
  });
});

describe('AI with the new rules', () => {
  it('plays full seeded duels with discount, ramp and death cards without illegal actions', () => {
    const deck = ['g12', 'g12', 's12', 's12', 'e12', 'e12', 'e13', 'e13', 't12', 't12', 't4', 't4', 'e4', 'e4', 'e1', 'e1', 'e2', 'e2', 'g8', 'g8'];
    for (let seed = 1; seed <= 12; seed++) {
      let s = createDuel(makeSetup({ seed, player: { name: 'P', deck }, rival: { ...makeSetup().rival, deck } }));
      for (let n = 0; s.phase !== 'over' && n < 600; n++) {
        const action = chooseAiAction(s);
        expect(legalActions(s).some(a => JSON.stringify(a) === JSON.stringify(action))).toBe(true);
        s = applyAction(s, action).state;
      }
      expect(s.phase).toBe('over');
    }
  });
});
