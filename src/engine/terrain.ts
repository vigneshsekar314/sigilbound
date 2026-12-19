// Slot terrain (campaign only). Terrain marks a lane, so it applies to both sides' slots at that index.
//   Ley Line: at the start of your turn, each of your units on one gives +1 attunement in its element
//             (element growth only: no max mana).
//   Ruins:    a unit standing here has Ward while it stays (gained on entering, lost on leaving).
//   Bog:      a unit here can't be moved, by its owner (Gust) or by force (Downdraft and other pushes).
//             Units may enter a bog; returning to hand is not moving.
import { ELEMENT_NAME } from '../data/elements';
import { emit, logLine, whose, type Ctx } from './state';
import type { DuelState, SideId, Terrain } from './types';
import { getCard } from '../data/catalog';

export const TERRAIN_NAME: Record<Terrain, string> = { ley: 'Ley Line', ruins: 'Ruins', bog: 'Bog' };
export const TERRAIN_TEXT: Record<Terrain, string> = {
  ley: 'At the start of your turn, your unit here gives +1 attunement in its element.',
  ruins: 'A unit here has Ward.',
  bog: "A unit here can't be moved.",
};

export const terrainAt = (s: DuelState, slot: number): Terrain | null => s.terrain?.[slot] ?? null;

/** Ward from the keyword or from standing in Ruins. */
export const hasWard = (s: DuelState, side: SideId, slot: number): boolean => {
  const u = s[side].slots[slot];
  return !!u && (u.kw.includes('ward') || terrainAt(s, slot) === 'ruins');
};

export const canLeave = (s: DuelState, slot: number): boolean => terrainAt(s, slot) !== 'bog';

/** Start of a side's turn: Ley Lines feed attunement. */
export function leyTick(ctx: Ctx, side: SideId): void {
  const s = ctx.s;
  if (!s.terrain) return;
  s[side].slots.forEach((u, slot) => {
    if (!u || terrainAt(s, slot) !== 'ley') return;
    s[side].attune[u.el] += 1;
    logLine(ctx, `${whose(s, side)} ${getCard(u.id).name} draws on the Ley Line: +1 ${ELEMENT_NAME[u.el]} attunement.`);
    emit(ctx, { type: 'attuneChange', side, element: u.el, amount: 1 });
  });
}
