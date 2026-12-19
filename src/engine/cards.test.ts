import { describe, expect, it } from 'vitest';
import { CARD_LIST } from '../data/catalog';
import { EFFECT_IDS, effectOf } from './effects';
import { applyAction, effectiveCost, targetsFor } from './index';
import { act, clean, place, started } from './test-helpers';

describe('every card', () => {
  for (const card of CARD_LIST) {
    it(`${card.id} ${card.name} plays without throwing`, () => {
      const s = clean(started(), [card.id], 15);
      place(s, 'p', 1, 's1', { sick: true });
      place(s, 'e', 1, 'e1', card.target === 'frozenUnit' ? { frozen: 1 } : {});
      place(s, 'e', 2, 'g6');
      if (card.id === 'e16') s.p.attune.stone = 1;   // Ashfall needs attunement
      if (card.id === 'sp5') s.p.fallen = ['e7'];      // Seance needs a fallen unit
      if (card.id === 'ar4') place(s, 'p', 4, 'ar1', { build: 2 });   // Tinker's Kit needs a blueprint
      if (card.school) { s.p.school = card.school; s.p.charge = 10; s.p.fallen = ['e7']; }
      const targets = targetsFor(s, 'p', 0);
      expect(targets.length).toBeGreaterThan(0);
      for (const target of targets) {
        const r = applyAction(s, { type: 'play', handIndex: 0, target });
        expect(r.state.p.hand).not.toContain(card.id);
        const gain = ({ x_kindle: 2, w8: 3, g15: 1 } as Record<string, number | undefined>)[card.id] ?? 0;
        const paysMana = !card.school || card.school === 'artifice';
        const manaCost = paysMana ? effectiveCost(s, 'p', card.id) : 0;
        expect(r.state.p.mana).toBe(Math.min(15, 15 - manaCost + gain));
        if (card.school === 'shadow') expect(r.state.p.life).toBeLessThanOrEqual(s.p.life - card.cost + 1);
        if (card.school && card.school !== 'shadow' && card.school !== 'artifice') expect(r.state.p.charge).toBeLessThanOrEqual(10 - card.cost + 2);
        expect(r.steps[0]?.event).toEqual({ type: 'play', side: 'p', cardId: card.id });
        act(r.state, { type: 'endTurn' });
      }
    });
  }
});

describe('card effects', () => {
  it('every effect belongs to a card, and every card with rules text has an effect', () => {
    const ids = new Set(CARD_LIST.map(c => c.id));
    for (const id of EFFECT_IDS) expect(ids.has(id), id).toBe(true);
    // an Echo card (id_echo) shares its original's effect
    // (an Artifice blueprint whose only text is "Blueprint N." needs no effect)
    for (const c of CARD_LIST) if (c.text && !/^Blueprint \d\.$/.test(c.text)) expect(EFFECT_IDS.includes(c.id.replace(/_echo$/, '')), c.id).toBe(true);
    expect(effectOf('nope')).toEqual({});
  });

  it('Fireball scales with Ember power; Rockslide with Stone power', () => {
    const s = clean(started(), ['e4', 's5'], 15);
    s.p.attune.ember = 2;
    place(s, 'p', 0, 'e1');
    place(s, 'p', 1, 's1');
    place(s, 'e', 3, 's7', { hp: 20, maxHp: 20 });
    expect(act(s, { type: 'play', handIndex: 0, target: { kind: 'mage', side: 'e' } }).e.life).toBe(40 - 6);
    expect(act(s, { type: 'play', handIndex: 1, target: { kind: 'slot', side: 'e', slot: 3 } }).e.slots[3]?.hp).toBe(17);
  });

  it('Gust moves a sick unit, which then strikes at the end of the turn', () => {
    const s = clean(started(), ['g2'], 5);
    place(s, 'p', 0, 'e1', { sick: true });
    place(s, 'e', 0, 's7');
    const r = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'move', side: 'p', from: 0, slot: 3 } });
    expect(r.steps.map(x => x.event.type)).toEqual(['play', 'move', 'draw']);
    expect(r.state.p.slots[3]?.sick).toBe(false);
    expect(act(r.state, { type: 'endTurn' }).e.life).toBe(38);
  });

  it('Tailwind strikes now with sick units; frozen ones stay frozen', () => {
    const s = clean(started(), ['g5'], 5);
    place(s, 'p', 0, 'e1', { sick: true });
    place(s, 'p', 1, 'e1', { frozen: 1 });
    const t = act(s, { type: 'play', handIndex: 0, target: null });
    expect(t.e.life).toBe(38);
    expect(t.p.slots[1]?.frozen).toBe(1);
  });

  it('Brine Sting poisons and damages; Riptide withdraws to hand', () => {
    const s = clean(started(), ['t2', 't3'], 5);
    place(s, 'e', 0, 's1');
    const t = act(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'e', slot: 0 } });
    expect(t.e.slots[0]).toMatchObject({ hp: 2, frozen: 0, poison: 1 });
    const w = act(s, { type: 'play', handIndex: 1, target: { kind: 'slot', side: 'e', slot: 0 } });
    expect(w.e.slots[0]).toBeNull();
    expect(w.e.hand).toContain('s1');
  });

  it('Showboat: the first unit each turn can strike at once; Stubborn adds life', () => {
    const s = clean(started(), ['e1', 'e1'], 5);
    s.modifiers.p = { firstUnitEachTurnSwift: true, unitBonusHp: 1 };
    let t = act(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 0 } });
    t = act(t, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 1 } });
    expect(t.p.slots[0]).toMatchObject({ sick: false, hp: 2 });
    expect(t.p.slots[1]?.sick).toBe(true);
    expect(act(t, { type: 'endTurn' }).e.life).toBe(38);
  });
});
