// Cycle 5: the first three schools (Summoning, Shadow, Holy).
import { describe, expect, it } from 'vitest';
import { CARD_LIST } from '../data/catalog';
import { deckBudget, defaultDeck, playerCollection, validateDeck, type DeckCards } from '../decks';
import { applyAction, canPlay, chooseAiAction, createDuel, duelResult, effectiveCost } from './index';
import { act, clean, deckOf, makeSetup, place, started } from './test-helpers';
import type { CardId, DuelState, School, Target } from './types';

const play = (s: DuelState, handIndex: number, target: Target | null = null) => act(s, { type: 'play', handIndex, target });
const slot = (side: 'p' | 'e', n: number): Target => ({ kind: 'slot', side, slot: n });
const schoolCards = (sc: School) => CARD_LIST.filter(c => c.school === sc).map(c => c.id);
const withSchool = (s: DuelState, school: School, hand: CardId[], charge = 0) => {
  const t = clean(s, hand, 10);
  t.p.school = school;
  t.p.charge = charge;
  return t;
};

describe('deck construction', () => {
  it('each school builds a valid deck; two schools in one deck are refused', () => {
    const collection = playerCollection([]), budget = deckBudget([]);
    for (const sc of ['summoning', 'shadow', 'holy'] as const) {
      const base = defaultDeck(['ember', 'tide'], collection, budget);
      const cards: DeckCards = { ...base };
      // swap the priciest copies for the school's cards
      const ids = Object.keys(cards).sort((a, b) => (CARD_LIST.find(c => c.id === b)!.cost - CARD_LIST.find(c => c.id === a)!.cost));
      for (const id of ids.slice(0, 4)) delete cards[id];
      for (const id of schoolCards(sc).slice(0, 3)) cards[id] = 1;
      const v = validateDeck(cards, collection, budget);
      expect(v.ok, `${sc}: ${v.errors.join('; ')}`).toBe(true);
      expect(v.elements).toEqual(['ember', 'tide']);   // school cards don't add elements
    }
    const mixed = validateDeck({ ...defaultDeck(['ember'], collection, 999), su1: 1, sh1: 1 }, collection, 999);
    expect(mixed.errors).toContain('One school per deck: Summoning and Shadow');
    expect(validateDeck({ ...defaultDeck(['ember'], collection, 999), tok_risen: 1 }, collection, 999).ok).toBe(false);
  });

  it('the duel takes the mage school from the deck when the setup gives none', () => {
    const s = createDuel(makeSetup({ player: { name: 'P', deck: [...deckOf(['ember']), 'sh1', 'sh2'] } }));
    expect(s.p.school).toBe('shadow');
    expect(s.e.school).toBeUndefined();
  });
});

describe('Summoning', () => {
  it('gains 1 charge whenever any unit enters play, on either side, capped at 10', () => {
    let s = withSchool(started(), 'summoning', ['e1', 'e1'], 0);
    s = play(s, 0, slot('p', 0));
    expect(s.p.charge).toBe(1);
    s.e.school = 'summoning';
    s = play(s, 0, slot('p', 1));
    expect([s.p.charge, s.e.charge]).toEqual([2, 1]);
    s.p.charge = 10;
    s.p.hand = ['e1'];
    expect(play(s, 0, slot('p', 2)).p.charge).toBe(10);
  });

  it('school cards cost charge, not mana, and ignore discounts', () => {
    const s = withSchool(started(), 'summoning', ['su1'], 1);
    s.p.discount = 2;
    expect(effectiveCost(s, 'p', 'su1')).toBe(2);
    expect(canPlay(s, 'p', 0)).toBe(false);
    s.p.charge = 2;
    const r = play(s, 0, slot('p', 0));
    expect([r.p.mana, r.p.charge]).toEqual([10, 1]);   // paid 2, the Wolf entering gave 1 back
  });

  it('Call the Swarm conjures two tokens and terminates, gaining charge for each', () => {
    const s = withSchool(started(), 'summoning', ['su3'], 4);
    place(s, 'p', 0, 'e1');
    const r = play(s, 0);
    expect(r.p.slots.map(u => u?.id ?? null)).toEqual(['e1', 'tok_wisp', 'tok_wisp', null, null, null]);
    expect(r.p.charge).toBe(2);
  });

  it('Mirror Image copies a unit into the nearest empty slot; needs room', () => {
    const s = withSchool(started(), 'summoning', ['su2'], 5);
    place(s, 'p', 2, 'e7');
    expect(play(s, 0, slot('p', 2)).p.slots[3]?.id).toBe('e7');
    for (const l of [0, 1, 3, 4, 5]) place(s, 'p', l, 'e1');
    expect(canPlay(s, 'p', 0)).toBe(false);
  });

  it('a card of another school cannot be played', () => {
    const s = withSchool(started(), 'holy', ['su5'], 10);
    expect(canPlay(s, 'p', 0)).toBe(false);
  });
});

describe('Shadow', () => {
  it('pays life; a payment that would drop the mage to 0 is illegal', () => {
    const s = withSchool(started(), 'shadow', ['sh1'], 0);
    const r = play(s, 0, { kind: 'mage', side: 'e' });
    expect([r.p.life, r.e.life, r.p.mana]).toEqual([37, 36, 10]);
    s.p.life = 3;
    expect(canPlay(s, 'p', 0)).toBe(false);
    s.p.life = 4;
    expect(canPlay(s, 'p', 0)).toBe(true);
  });

  it('Raise Dead makes a 3/3 token; Wither lowers attack for good', () => {
    const s = withSchool(started(), 'shadow', ['sh3', 'sh2'], 0);
    place(s, 'e', 0, 'e7');
    expect(play(s, 0, slot('p', 4)).p.slots[4]).toMatchObject({ id: 'tok_risen', atk: 3, hp: 3 });
    expect(play(s, 1, slot('e', 0)).e.slots[0]?.atk).toBe(4);
  });
});

describe('Holy', () => {
  it('gains charge for each point healed or prevented, not from its own Holy cards', () => {
    let s = withSchool(started(), 'holy', ['t10', 'ho1'], 0);
    s.p.life = 30;
    s = play(s, 0, slot('p', 0));                      // Coral Sentinel heals 2: +2
    expect(s.p.charge).toBe(2);
    s = play(s, 0);                                    // Mending Light heals 3: no charge from itself
    expect([s.p.life, s.p.charge]).toEqual([35, 1]);
  });

  it('a shield prevents a whole hit and gives Holy charge; Shieldwall prevention counts too', () => {
    let s = withSchool(started(), 'holy', ['ho2'], 1);
    place(s, 'p', 0, 's7');
    s = play(s, 0, slot('p', 0));
    expect(s.p.slots[0]?.shield).toBe(true);
    s.e.hand = ['e9'];
    s = act(s, { type: 'endTurn' });
    s.e.hand = ['e9'];
    s.e.mana = 5;
    s = act(s, { type: 'play', handIndex: 0, target: slot('p', 0) });
    expect(s.p.slots[0]?.hp).toBe(9);
    expect(s.p.slots[0]?.shield).toBeUndefined();
    expect(s.p.charge).toBe(3);
  });

  it('Resurrection returns the last unit that fell, at full life', () => {
    let s = withSchool(started(), 'holy', ['e9', 'ho5'], 5);
    expect(canPlay(s, 'p', 1)).toBe(false);
    place(s, 'p', 0, 'e1');
    s.p.slots[0] = null;
    s.p.fallen = ['e7'];
    s = play(s, 1, slot('p', 3));
    expect(s.p.slots[3]).toMatchObject({ id: 'e7', hp: 6, sick: true });
    expect(s.p.fallen).toEqual([]);
  });

  it('Radiance with a full charge meter terminates and stays capped', () => {
    const s = withSchool(started(), 'holy', ['ho3'], 10);
    s.p.life = 20;
    place(s, 'p', 0, 's7', { hp: 1 });
    const r = play(s, 0);
    expect(r.p.charge).toBe(8);
    expect(r.p.life).toBe(24);
  });
});

describe('AI with schools', () => {
  it('plays full duels with each school deck, deterministically', () => {
    for (const [i, sc] of (['summoning', 'shadow', 'holy'] as const).entries()) {
      const deck = [...deckOf(['tide', 'stone']), ...schoolCards(sc), ...schoolCards(sc)];
      const setup = makeSetup({ seed: 300 + i, player: { name: 'P', deck } });
      const run = () => {
        let st = createDuel(setup);
        let schoolPlays = 0;
        for (let n = 0; n < 2000 && st.phase !== 'over'; n++) {
          const a = chooseAiAction(st);
          if (a.type === 'play' && st.turn === 'p' && CARD_LIST.find(c => c.id === st.p.hand[a.handIndex])?.school) schoolPlays++;
          st = applyAction(st, a).state;
        }
        return { st, schoolPlays };
      };
      const a = run(), b = run();
      expect(duelResult(a.st), sc).not.toBeNull();
      expect(a.schoolPlays, `${sc} plays its school cards`).toBeGreaterThan(0);
      expect(JSON.stringify(b.st)).toBe(JSON.stringify(a.st));
    }
  });
});
