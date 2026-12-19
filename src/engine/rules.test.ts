import { describe, expect, it } from 'vitest';
import {
  applyAction, canAttune, createDuel, duelResult, elementPower, legalActions, targetsFor, DEFAULT_RULES,
} from './index';
import { act, clean, makeSetup, place, started } from './test-helpers';
import type { DuelState } from './types';

const endTurn = (s: DuelState) => act(s, { type: 'endTurn' });

describe('opening and mulligan', () => {
  it('deals the opening hands and waits for the player mulligan', () => {
    const s = createDuel(makeSetup());
    expect(s.phase).toBe('mulligan');
    expect(s.p.hand).toHaveLength(DEFAULT_RULES.startHandFirst);
    expect(s.e.hand).toHaveLength(DEFAULT_RULES.startHandSecond);
    expect(s.mulligan).toEqual({ p: false, e: true });
    expect(s.p.life).toBe(40);
    expect(s.p.slots).toHaveLength(6);
    expect(legalActions(s)).toEqual([{ type: 'mulligan', redraw: false }, { type: 'mulligan', redraw: true }]);
  });

  it('keeping starts the first turn with mana 1 and a draw', () => {
    const s = started();
    expect(s.phase).toBe('main');
    expect(s.turn).toBe('p');
    expect(s.round).toBe(1);
    expect(s.p.maxMana).toBe(1);
    expect(s.p.mana).toBe(1);
    expect(s.p.hand).toHaveLength(5);
  });

  it('redrawing reshuffles and draws the same number, once', () => {
    const s0 = createDuel(makeSetup());
    const total = s0.p.deck.length + s0.p.hand.length;
    const { state, steps } = applyAction(s0, { type: 'mulligan', redraw: true });
    expect(steps[0]?.event).toEqual({ type: 'mulligan', side: 'p', redraw: true });
    expect(state.p.hand).toHaveLength(5);
    expect(state.p.deck.length + state.p.hand.length).toBe(total);
    expect(state.mulligan.p).toBe(true);
    expect(() => applyAction(state, { type: 'mulligan', redraw: true })).toThrow();
  });

  it('applies modifiers: starting units, mana, attune, cards, life', () => {
    const setup = makeSetup();
    setup.rival.life = 29;
    setup.rival.modifiers = {
      startingMaxMana: 1, startingUnits: [{ slot: 0, card: 's1' }, { slot: 5, card: 's1' }],
      extraStartingCards: 2, startingAttune: { ember: 1, tide: 1 },
    };
    const s = createDuel(setup);
    expect(s.e.life).toBe(29);
    expect(s.e.maxLife).toBe(29);
    expect(s.e.maxMana).toBe(1);
    expect(s.e.slots[0]?.sick).toBe(false);
    expect(s.e.slots[5]?.id).toBe('s1');
    expect(s.e.hand).toHaveLength(7);
    expect(s.e.attune.ember).toBe(1);
    expect(elementPower(s, 'e', 'stone')).toBe(2);
  });
});

describe('mana', () => {
  it('grows by 1 each own turn up to the cap', () => {
    let s = started({ rules: { manaCap: 3 } });
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      seen.push(s.p.maxMana);
      expect(s.p.mana).toBe(s.p.maxMana);
      s = endTurn(endTurn(s));
    }
    expect(seen).toEqual([1, 2, 3, 3, 3]);
  });
});

describe('attune', () => {
  it('trades a card for +1 max mana, +1 mana now and +1 element power, once per turn', () => {
    const s0 = clean(started(), ['e1', 'e2'], 1);
    const before = s0.p.maxMana;
    const { state: s, steps } = applyAction(s0, { type: 'attune', handIndex: 0 });
    expect(steps.map(x => x.event.type)).toEqual(['attune']);
    expect(s.p.hand).toEqual(['e2']);
    expect(s.p.maxMana).toBe(before + 1);
    expect(s.p.mana).toBe(2);
    expect(s.p.attune.ember).toBe(1);
    expect(elementPower(s, 'p', 'ember')).toBe(1);
    expect(canAttune(s, 'p')).toBe(false);
    expect(() => act(s, { type: 'attune', handIndex: 0 })).toThrow();
    // Next own turn: attune again allowed, and the extra max mana is kept.
    const next = endTurn(endTurn(s));
    expect(canAttune(next, 'p')).toBe(true);
    expect(next.p.maxMana).toBe(before + 2);
  });

  it('max mana from attune respects the cap', () => {
    const s0 = clean(started({ rules: { manaCap: 1 } }), ['e1'], 1);
    const s = act(s0, { type: 'attune', handIndex: 0 });
    expect(s.p.maxMana).toBe(1);
    expect(s.p.mana).toBe(1);   // spendable mana is capped too
  });

  it('is not allowed on the other side\'s turn', () => {
    const s = started();
    expect(canAttune(s, 'e')).toBe(false);
  });
});

describe('strikes', () => {
  it('hits the unit across, or the mage when the slot is empty', () => {
    const s = clean(started());
    place(s, 'p', 0, 'e1');                   // 2/1 ember
    place(s, 'p', 1, 'e1');
    place(s, 'e', 0, 's1');                   // 1/3 stone
    const r = applyAction(s, { type: 'endTurn' });
    expect(r.state.e.slots[0]?.hp).toBe(1);
    expect(r.state.e.life).toBe(40 - 2);
    expect(r.steps[0]?.event).toEqual({ type: 'attack', side: 'p', slot: 0, target: { side: 'e', slot: 0 } });
  });

  it('element beat bonus: +1 against the element you beat', () => {
    const s = clean(started());
    place(s, 'p', 0, 'e1');                   // ember beats gale
    place(s, 'e', 0, 'g11', { hp: 4 });
    expect(endTurn(s).e.slots[0]?.hp).toBe(1);
  });

  it('sick units do not strike unless Swift; they lose sickness at the end of the turn', () => {
    const s = clean(started());
    place(s, 'p', 0, 'e1', { sick: true });
    place(s, 'p', 1, 'e3', { sick: true });   // Swift 3/2
    const after = endTurn(s);
    expect(after.e.life).toBe(40 - 3);
    expect(after.p.slots[0]?.sick).toBe(false);
  });

  it('Soar flies over non-Soar blockers and is blocked by Soar', () => {
    const s = clean(started());
    place(s, 'p', 0, 'g1');                   // Wisp 1/2 soar
    place(s, 'p', 1, 'g1');
    place(s, 'e', 0, 's7');                   // Mountain Giant
    place(s, 'e', 1, 'g6');                   // Storm Roc (soar)
    const after = endTurn(s);
    expect(after.e.life).toBe(39);
    expect(after.e.slots[1]?.hp).toBe(4);     // Storm Roc 4/5
  });

  it('Ward guards adjacent empty slots', () => {
    const s = clean(started());
    place(s, 'p', 1, 'e1');
    place(s, 'e', 2, 's3');                   // Bulwark 0/6 ward
    const after = endTurn(s);
    expect(after.e.life).toBe(40);
    expect(after.e.slots[2]?.hp).toBe(4);
  });

  it('Pierce carries excess damage to the mage', () => {
    const s = clean(started());
    place(s, 'p', 0, 'e7');                   // Pyre Titan 6/6 pierce
    place(s, 'e', 0, 'e1');                   // 2/1
    const after = endTurn(s);
    expect(after.e.slots[0]).toBeNull();
    expect(after.e.life).toBe(40 - 5);
  });

  it('frozen units thaw instead of striking', () => {
    const s = clean(started());
    place(s, 'p', 0, 'e1', { frozen: 1 });
    const r = applyAction(s, { type: 'endTurn' });
    expect(r.state.e.life).toBe(40);
    expect(r.state.p.slots[0]?.frozen).toBe(0);
    expect(r.steps[0]?.event).toEqual({ type: 'thaw', side: 'p', slot: 0 });
  });

  it('Regen heals 2 at the start of its side\'s turn', () => {
    const s = clean(started());
    place(s, 'e', 0, 's4', { hp: 1 });        // Mossback 2/5 regen
    expect(endTurn(s).e.slots[0]?.hp).toBe(3);
  });
});

describe('draws', () => {
  it('a full hand burns the drawn card', () => {
    const s = clean(started(), ['e1', 'e1', 'e1', 'e1', 'e1', 'e1', 'e1', 'e1']);
    const deck = s.p.deck.length;
    const after = endTurn(endTurn(s));
    expect(after.p.hand).toHaveLength(8);
    expect(after.p.deck.length).toBe(deck - 1);
  });

  it('an empty deck deals rising fatigue', () => {
    const s = clean(started());
    s.p.deck = [];
    let t = endTurn(endTurn(s));
    expect(t.p.life).toBe(39);
    t = endTurn(endTurn(t));
    expect(t.p.life).toBe(37);
    expect(t.p.fatigue).toBe(2);
  });
});

describe('end of the duel', () => {
  it('detects a win and maps the result', () => {
    const s = clean(started());
    s.e.life = 2;
    place(s, 'p', 0, 'e1');
    const r = applyAction(s, { type: 'endTurn' });
    expect(r.state.phase).toBe('over');
    expect(r.state.winner).toBe('p');
    expect(r.steps.at(-1)?.event).toEqual({ type: 'duelEnd', winner: 'p' });
    expect(duelResult(r.state)).toMatchObject({ winner: 'player', rivalLife: 0, rivalId: 'test' });
    expect(legalActions(r.state)).toEqual([]);
    expect(() => act(r.state, { type: 'endTurn' })).toThrow();
  });

  it('Kindle into lethal own-life loss loses; a lethal Spark wins', () => {
    const s = clean(started(), ['x_kindle', 'e2'], 1);
    s.p.life = 1;
    s.e.life = 1;
    expect(act(s, { type: 'play', handIndex: 1, target: { kind: 'mage', side: 'e' } }).winner).toBe('p');
    const t = act(s, { type: 'play', handIndex: 0, target: null });
    expect(t.winner).toBe('e');
    expect(duelResult(t)?.winner).toBe('rival');
  });

  it('detects a draw when both mages are down at the same check', () => {
    const s = clean(started(), ['e1'], 1);
    s.p.life = 0;
    s.e.life = -1;
    const t = act(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 0 } });
    expect(t.winner).toBe('draw');
    expect(duelResult(t)?.winner).toBe('draw');
    expect(duelResult(started())).toBeNull();
  });

  it('fatigue at the start of a turn can end the duel', () => {
    const s = clean(started());
    s.e.deck = [];
    s.e.fatigue = 39;
    expect(endTurn(s).winner).toBe('p');
  });
});

describe('purity and determinism', () => {
  it('applyAction does not mutate its input', () => {
    const s = clean(started(), ['e1', 'e2'], 5);
    place(s, 'p', 0, 'e3');
    place(s, 'e', 0, 's1');
    const snapshot = JSON.stringify(s);
    applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 1 } });
    applyAction(s, { type: 'play', handIndex: 1, target: { kind: 'slot', side: 'e', slot: 0 } });
    applyAction(s, { type: 'attune', handIndex: 0 });
    applyAction(s, { type: 'endTurn' });
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  it('every step carries a snapshot and the last one is the final state', () => {
    const s = clean(started(), ['e5'], 5);
    place(s, 'e', 0, 'e1');
    place(s, 'e', 3, 'g1', { hp: 1, maxHp: 1 });
    const r = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 2 } });
    expect(r.steps.map(x => x.event.type)).toEqual(['play', 'summon', 'damage', 'die', 'damage', 'die']);
    expect(r.steps.at(-1)?.state).toBe(r.state);
    expect(r.steps[1]?.state.p.slots[2]?.id).toBe('e5');
    expect(r.steps[1]?.state.e.slots[0]).not.toBeNull();
    expect(r.state.log.at(-1)).toBe('Rival\'s Wisp falls.');
  });

  it('same seed and actions give the same state', () => {
    const run = () => {
      let s = createDuel(makeSetup({ seed: 99 }));
      s = act(s, { type: 'mulligan', redraw: true });
      for (let i = 0; i < 6; i++) s = endTurn(s);
      return s;
    };
    expect(JSON.stringify(run())).toBe(JSON.stringify(run()));
    const other = createDuel(makeSetup({ seed: 100 }));
    expect(JSON.stringify(other.p.hand)).not.toBe(JSON.stringify(createDuel(makeSetup({ seed: 99 })).p.hand));
  });
});

describe('targets', () => {
  it('lists slot, enemy, any, move and none targets', () => {
    const s = clean(started(), ['e1', 't2', 'e2', 'g2', 't4', 'g9']);
    place(s, 'p', 0, 'e1');
    place(s, 'e', 4, 's1');
    expect(targetsFor(s, 'p', 0)).toHaveLength(5);
    expect(targetsFor(s, 'p', 1)).toEqual([{ kind: 'slot', side: 'e', slot: 4 }]);
    expect(targetsFor(s, 'p', 2)).toEqual([{ kind: 'slot', side: 'e', slot: 4 }, { kind: 'mage', side: 'e' }]);
    expect(targetsFor(s, 'p', 3)).toHaveLength(5);
    expect(targetsFor(s, 'p', 4)).toEqual([null]);
    expect(targetsFor(s, 'p', 5)).toEqual([{ kind: 'slot', side: 'p', slot: 0 }]);
    expect(() => act(s, { type: 'play', handIndex: 1, target: { kind: 'slot', side: 'e', slot: 3 } })).toThrow();
  });
});
