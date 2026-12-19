// Cycle 4, second pass: the reworked Ember, Tide, Gale and Stone sets.
import { describe, expect, it } from 'vitest';
import { CARD_LIST } from '../data/catalog';
import { ELEMENTS } from '../data/elements';
import { aiMoves } from './ai';
import { applyAction, canPlay, chooseAiAction, createDuel, duelResult, tidePhase } from './index';
import { act, clean, makeSetup, place, started } from './test-helpers';
import type { DuelState, Target } from './types';

const play = (s: DuelState, handIndex: number, target: Target | null = null) => act(s, { type: 'play', handIndex, target });
const slot = (side: 'p' | 'e', n: number): Target => ({ kind: 'slot', side, slot: n });
const endRound = (s: DuelState) => act(act(s, { type: 'endTurn' }), { type: 'endTurn' });

describe('Ember: Scorch, reckless damage, the attunement trade', () => {
  it('Scorch burns at the start of its owner turn and rises by 1, up to 5', () => {
    let s = clean(started(), ['e14', 'e14'], 10);
    place(s, 'e', 3, 's7', { hp: 30, maxHp: 30 });
    s = play(s, 0, slot('e', 3));
    expect(s.e.slots[3]?.scorch).toBe(1);
    s = act(s, { type: 'endTurn' });                  // rival turn starts: burns 1, now 2
    expect(s.e.slots[3]).toMatchObject({ hp: 29, scorch: 2 });
    s = endRound(s);                                  // burns 2, now 3
    expect(s.e.slots[3]).toMatchObject({ hp: 27, scorch: 3 });
    s.e.slots[3]!.scorch = 5;
    s = endRound(s);
    expect(s.e.slots[3]).toMatchObject({ hp: 22, scorch: 5 });
  });

  it('a second Scorch adds 1', () => {
    let s = clean(started(), ['e14', 'e14'], 10);
    place(s, 'e', 0, 's7');
    s = play(play(s, 0, slot('e', 0)), 0, slot('e', 0));
    expect(s.e.slots[0]?.scorch).toBe(2);
  });

  it('Ashfall needs attunement, takes 1 from each side and their max mana, and deals 2', () => {
    const s = clean(started(), ['e16'], 10);
    expect(canPlay(s, 'p', 0)).toBe(false);
    s.p.attune.stone = 1;
    s.p.attune.ember = 2;
    s.p.maxMana = 5;
    s.e.attune.tide = 1;
    s.e.attune.frost = 1;
    s.e.maxMana = 4;
    expect(canPlay(s, 'p', 0)).toBe(true);
    const r = play(s, 0, { kind: 'mage', side: 'e' });
    expect(r.p.attune).toMatchObject({ ember: 1, stone: 1 });   // the most-attuned element goes first
    expect(r.e.attune).toMatchObject({ tide: 0, frost: 1 });    // ties: element order
    expect([r.p.maxMana, r.e.maxMana]).toEqual([4, 3]);
    expect(r.p.mana).toBe(8);                                   // mana in the pool stays
    expect(r.e.life).toBe(38);
  });

  it('Ashfall against a rival with no attunement still hits and costs only the caster', () => {
    const s = clean(started(), ['e16'], 10);
    s.p.attune.gale = 1;
    const r = play(s, 0, { kind: 'mage', side: 'e' });
    expect(r.p.attune.gale).toBe(0);
    expect(r.e.life).toBe(38);
  });

  it('Blood Pyre deals 6 and costs the caster 3 life', () => {
    const r = play(clean(started(), ['e17'], 10), 0, { kind: 'mage', side: 'e' });
    expect([r.p.life, r.e.life]).toEqual([37, 34]);
  });
});

describe('Tide: poison, Reflect, ebb and flow', () => {
  it('poison stacks to 5 and ticks every turn until cleansed', () => {
    let s = clean(started(), ['t2', 't2'], 10);
    place(s, 'e', 1, 's7', { hp: 30, maxHp: 30 });
    s = play(play(s, 0, slot('e', 1)), 0, slot('e', 1));
    expect(s.e.slots[1]).toMatchObject({ hp: 28, poison: 2 });
    s = act(s, { type: 'endTurn' });
    expect(s.e.slots[1]?.hp).toBe(26);
    s.e.slots[1]!.poison = 4;
    s = act(s, { type: 'endTurn' });
    s.p.hand = ['t2'];
    s.p.mana = 5;
    s = play(s, 0, slot('e', 1));
    expect(s.e.slots[1]?.poison).toBe(5);
  });

  it('Coral Sentinel cleanses your units', () => {
    let s = clean(started(), ['t10'], 10);
    place(s, 'p', 0, 's7', { poison: 3, scorch: 2 });
    s = play(s, 0, slot('p', 1));
    expect(s.p.slots[0]?.poison).toBeUndefined();
    expect(s.p.slots[0]?.scorch).toBeUndefined();
  });

  it('Reflect sends half the strike damage back to the striker, and half of spell damage to the caster', () => {
    let s = clean(started(), ['e9'], 10);
    place(s, 'e', 2, 't13');                         // Mirrorscale 2/4 Reflect
    place(s, 'p', 2, 'e7');                          // Pyre Titan 6/6 Pierce
    s = play(s, 0, slot('e', 2));                    // Flare Lance 3 → reflects 2 to your mage
    expect(s.p.life).toBe(38);
    s.e.slots[2] = null;
    place(s, 'e', 2, 't13');
    s = act(s, { type: 'endTurn' });                 // Titan strikes for 6 (+2 pierce): 3 reflects back to it
    expect(s.p.slots[2]?.hp).toBe(3);
  });

  it('two Reflect units do not bounce damage forever', () => {
    let s = clean(started(), ['t14'], 10);
    place(s, 'p', 0, 't13', { sick: false });
    place(s, 'e', 0, 't13');
    s = play(s, 0, slot('p', 0));                    // Reflecting Pool: ours already has it; +2 life
    s = act(s, { type: 'endTurn' });
    expect(s.e.slots[0]?.hp).toBe(2);                // struck for 2
    expect(s.p.slots[0]?.hp).toBe(5);                // 6 - 1 reflected, no further bounce
  });

  it('ebb and flow switch with the round', () => {
    let s = clean(started(), ['t16'], 10);
    expect(s.round).toBe(1);
    expect(tidePhase(s)).toBe('flow');
    place(s, 'e', 0, 's7');
    const flow = play(s, 0, slot('e', 0));
    expect(flow.e.slots[0]).toMatchObject({ hp: 6 });
    expect(flow.e.slots[0]?.poison).toBeUndefined();
    s = endRound(s);
    expect(tidePhase(s)).toBe('ebb');
    s.p.hand = ['t16'];
    s.p.mana = 5;
    const ebb = play(s, 0, slot('e', 0));
    expect(ebb.e.slots[0]).toMatchObject({ hp: 9, poison: 3 });
  });

  it('Tide no longer freezes', () => {
    for (const id of ['t2', 't5', 't8', 'x_stillwaters', 'x_geyser']) {
      const c = CARD_LIST.find(x => x.id === id)!;
      expect(c.text, id).not.toMatch(/freeze/i);
    }
  });
});

describe('Gale: hand control, retreat and replay, repositioning', () => {
  it('Windscry draws the costliest of the top 3 and bottoms the rest', () => {
    const s = clean(started(), ['g13'], 10);
    s.p.deck = ['e3', 'e1', 'e7', 'e2'];             // the top card is the last: e2, e7, e1 are the top 3
    const r = play(s, 0);
    expect(r.p.hand).toEqual(['e7']);
    expect(r.p.deck).toEqual(['e2', 'e1', 'e3']);
  });

  it('Second Wind shuffles the hand away and draws one more', () => {
    const s = clean(started(), ['g14', 'e1', 'e1'], 10);
    const r = play(s, 0);
    expect(r.p.hand).toHaveLength(3);
  });

  it('Recall returns your unit and refunds the mana; replaying triggers its summon again', () => {
    let s = clean(started(), ['g15'], 5);
    place(s, 'p', 0, 'e8');                          // Ember Acolyte: summon 1 to the enemy mage
    s = play(s, 0, slot('p', 0));
    expect(s.p.slots[0]).toBeNull();
    expect(s.p.hand).toEqual(['e8']);
    expect(s.p.mana).toBe(5);
    s = play(s, 0, slot('p', 0));
    expect(s.e.life).toBe(39);
  });

  it('Downdraft pushes right first, then left, else hits for 3', () => {
    const s = clean(started(), ['g16'], 10);
    place(s, 'e', 2, 's7');
    const right = play(s, 0, slot('e', 2));
    expect(right.e.slots[3]?.hp).toBe(7);
    place(s, 'e', 3, 's1');
    const left = play(s, 0, slot('e', 2));
    expect(left.e.slots[1]?.id).toBe('s7');
    place(s, 'e', 1, 's1');
    const stuck = play(s, 0, slot('e', 2));
    expect(stuck.e.slots[2]?.hp).toBe(5);
    const edge = clean(started(), ['g16'], 10);
    place(edge, 'e', 5, 's7');
    expect(play(edge, 0, slot('e', 5)).e.slots[4]?.id).toBe('s7');
  });
});

describe('Stone: walls, ramp, growth', () => {
  it('Ley Shaper and Deep Roots add Stone attunement and max mana, not mana now', () => {
    const s = clean(started(), ['s13', 's14'], 10);
    s.p.maxMana = 3;
    const a = play(s, 0, slot('p', 0));
    expect([a.p.attune.stone, a.p.maxMana, a.p.mana]).toEqual([1, 4, 7]);
    const b = play(a, 0);
    expect([b.p.attune.stone, b.p.maxMana]).toEqual([2, 5]);
  });

  it('ramp respects the mana cap', () => {
    const s = clean(started(), ['s14'], 10);
    s.p.maxMana = 15;
    expect(play(s, 0).p.maxMana).toBe(15);
  });

  it('Living Rock grows at the start of each of your turns', () => {
    let s = clean(started(), [], 10);
    place(s, 'p', 0, 's15');
    s = endRound(s);
    expect(s.p.slots[0]).toMatchObject({ atk: 2, hp: 4 });
  });

  it('Rampart gives Ward and +3 life', () => {
    const s = clean(started(), ['s16'], 10);
    place(s, 'p', 2, 'e1');
    const r = play(s, 0, slot('p', 2));
    expect(r.p.slots[2]).toMatchObject({ hp: 4, kw: ['ward'] });
  });
});

describe('the new sets in play', () => {
  it('the AI finds and uses the new actions', () => {
    const s = clean(started(), ['e14', 'e16', 'g16'], 10);
    s.p.attune.ember = 1;
    place(s, 'e', 2, 'e7');
    expect(aiMoves(s).length).toBeGreaterThan(0);
    const a = chooseAiAction(s);
    expect(a.type).toBe('play');
  });

  it('every element pair plays a full AI duel that replays exactly', () => {
    for (const [i, el] of ELEMENTS.entries()) {
      const other = ELEMENTS[(i + 1) % ELEMENTS.length]!;
      const deckOf = (e: string) => CARD_LIST.filter(c => c.el === e && c.rarity !== 'rare').flatMap(c => [c.id, c.id]);
      const setup = makeSetup({ seed: 77 + i, player: { name: 'P', deck: deckOf(el) }, rival: { ...makeSetup().rival, deck: deckOf(other) } });
      const run = () => {
        let st = createDuel(setup);
        const actions = [];
        for (let n = 0; n < 2000 && st.phase !== 'over'; n++) {
          const a = chooseAiAction(st);
          actions.push(a);
          st = applyAction(st, a).state;
        }
        return { st, actions };
      };
      const a = run(), b = run();
      expect(duelResult(a.st), `${el} vs ${other}`).not.toBeNull();
      expect(JSON.stringify(b.st)).toBe(JSON.stringify(a.st));
    }
  });
});
