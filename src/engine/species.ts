// Species (ROADMAP §2.4b): who belongs to which species, and the attack and armour bonuses that
// depend on the board. Static bonuses are computed when needed, never stored, so they update the
// moment a unit moves, dies or arrives.
import { getCard } from '../data/catalog';
import type { DuelState, SideId, Species, Unit } from './types';

export const speciesOf = (u: Unit | null | undefined): Species | undefined => (u ? getCard(u.id).species : undefined);

export const WARBAND_CAP = 3;
export const ELF_HAND_CAP = 2;

/** Units beside `slot` on the same side. */
function neighbours(s: DuelState, side: SideId, slot: number): Unit[] {
  const slots = s[side].slots;
  return [slots[slot - 1], slots[slot + 1]].filter((u): u is Unit => !!u);
}

/** Shieldwall (Dwarfs): +1 armour for each Dwarf beside it. Armour cuts each hit from a strike or card. */
export function armourOf(s: DuelState, side: SideId, slot: number): number {
  const u = s[side].slots[slot];
  if (!u?.kw.includes('shieldwall')) return 0;
  return neighbours(s, side, slot).filter(n => speciesOf(n) === 'dwarf').length;
}

/** Per-card attack bonuses that depend on the board or the hand. */
const CARD_ATK: Record<string, (s: DuelState, side: SideId) => number> = {
  // Sylvan Marksman: +1 per 2 cards in hand, max +2.
  el3: (s, side) => Math.min(ELF_HAND_CAP, Math.floor(s[side].hand.length / 2)),
  // Bloodrage Brute: +2 while your mage has 20 life or less.
  or3: (s, side) => (s[side].life <= 20 ? 2 : 0),
};

/** Attack bonus outside the strike phase: Pack and card bonuses (Warband is added by the strike phase). */
export function attackBonus(s: DuelState, side: SideId, slot: number): number {
  const u = s[side].slots[slot];
  if (!u) return 0;
  let n = CARD_ATK[u.id]?.(s, side) ?? 0;
  if (u.kw.includes('pack') && neighbours(s, side, slot).some(v => speciesOf(v) === 'beast')) n += 1;
  return n;
}

/** Can this unit strike in a strike phase now (forced: Tailwind)? */
export function readyToStrike(u: Unit, force: boolean): boolean {
  return !u.frozen && u.atk > 0 && (force || !u.sick || u.kw.includes('swift'));
}

/** Warband (Orcs): +1 attack for each other Orc striking this phase, max +3. Counted when the phase starts. */
export function warbandBonuses(s: DuelState, side: SideId, force: boolean): number[] {
  const slots = s[side].slots;
  const orcs = slots.filter(u => u?.kw.includes('warband') && readyToStrike(u, force)).length;
  return slots.map(u => (u?.kw.includes('warband') && readyToStrike(u, force) ? Math.min(WARBAND_CAP, orcs - 1) : 0));
}

/** Units on a side that share a species with another unit on that side (the species-stacking counters). */
export function stackedSlots(s: DuelState, side: SideId, adjacentOnly = false): number[] {
  const slots = s[side].slots, out: number[] = [];
  slots.forEach((u, i) => {
    const sp = speciesOf(u);
    if (!sp) return;
    const others = adjacentOnly ? neighbours(s, side, i) : slots.filter((v, j) => v && j !== i) as Unit[];
    if (others.some(v => speciesOf(v) === sp)) out.push(i);
  });
  return out;
}
