// Helpers for the engine tests: build setups and decks, place units, run actions.
import { CARD_LIST } from '../data/catalog';
import { applyAction, createDuel } from './index';
import type { Action, CardId, DuelSetup, DuelState, Element, SideId, Unit } from './types';

/** Two copies of each core and extra card of the given elements (no school cards). */
export function deckOf(els: Element[]): CardId[] {
  return CARD_LIST.filter(c => els.includes(c.el) && (c.rarity === 'core' || c.rarity === 'extra') && !c.school).flatMap(c => [c.id, c.id]);
}

export function makeSetup(over: Partial<DuelSetup> = {}): DuelSetup {
  return {
    seed: 1234,
    player: { name: 'Tester', deck: deckOf(['ember', 'stone']) },
    rival: {
      name: 'Test Rival', short: 'Rival', id: 'test', deck: deckOf(['tide', 'gale']),
      ai: { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 1 } },
    },
    ...over,
  };
}

/** A duel past the mulligan (player kept), in the player's first main phase. */
export function started(over: Partial<DuelSetup> = {}): DuelState {
  return applyAction(createDuel(makeSetup(over)), { type: 'mulligan', redraw: false }).state;
}

export const act = (s: DuelState, a: Action): DuelState => applyAction(s, a).state;

/** Puts a unit straight onto the board (mutates: use on a state you own). */
export function place(s: DuelState, side: SideId, slot: number, id: CardId, over: Partial<Unit> = {}): Unit {
  const c = CARD_LIST.find(x => x.id === id)!;
  const u: Unit = {
    uid: s.nextUid++, id, el: c.el, atk: c.atk ?? 0, hp: c.hp ?? 1, maxHp: c.hp ?? 1, kw: [...c.kw],
    sick: false, frozen: 0, ...over,
  };
  s[side].slots[slot] = u;
  return u;
}

/** Empties both boards and gives the side to act a chosen hand and mana. */
export function clean(s: DuelState, hand: CardId[] = [], mana = 10): DuelState {
  for (const side of ['p', 'e'] as const) s[side].slots = s[side].slots.map(() => null);
  s[s.turn].hand = [...hand];
  s[s.turn].mana = mana;
  return s;
}
