// Element power: attuned cards of that element + own units of that element on the board.
import type { DuelState, Element, SideId } from './types';

export function elementPowerOf(state: DuelState, side: SideId, el: Element): number {
  const s = state[side];
  let n = s.attune[el];
  for (const u of s.slots) if (u && u.el === el) n++;
  return n;
}
