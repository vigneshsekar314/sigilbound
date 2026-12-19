// Strikes: one unit striking straight across (Soar, Ward, Pierce, element bonus, frost), and the
// end-of-turn strike phase.
import { getCard } from '../data/catalog';
import { BEATS } from '../data/elements';
import { damageMage, damageUnit, inBoard } from './primitives';
import { emit, foe, logLine, whom, withSource, type Ctx } from './state';
import type { SideId } from './types';

/** The enemy slot a unit in `slot` strikes into, or -1 for the mage. */
export function strikeTarget(ctx: Ctx, side: SideId, slot: number): number {
  const u = ctx.s[side].slots[slot];
  const enemy = ctx.s[foe(side)].slots;
  const across = enemy[slot];
  if (u?.kw.includes('soar')) return across?.kw.includes('soar') ? slot : -1;
  if (across) return slot;
  for (const j of [slot - 1, slot + 1]) if (inBoard(ctx, j) && enemy[j]?.kw.includes('ward')) return j;
  return -1;
}

/**
 * One unit strikes straight across. A frozen unit thaws instead (with `force`, Tailwind, it just
 * stays frozen). A sick unit only strikes with Swift, unless forced. Returns true if it struck.
 */
export function attackSlot(ctx: Ctx, side: SideId, slot: number, force = false): boolean {
  const u = ctx.s[side].slots[slot];
  if (!u) return false;
  if (u.frozen) {
    if (!force) {
      u.frozen = 0;
      emit(ctx, { type: 'thaw', side, slot });
    }
    return false;
  }
  if (!force && u.sick && !u.kw.includes('swift')) return false;
  if (u.atk <= 0) return false;
  const power = Math.max(0, u.atk - (u.slow ?? 0));
  if (u.slow) delete u.slow;
  const tl = strikeTarget(ctx, side, slot);
  withSource(ctx, { side, slot }, () => strike(ctx, side, slot, tl, power));
  return true;
}

function strike(ctx: Ctx, side: SideId, slot: number, tl: number, power: number): void {
  const u = ctx.s[side].slots[slot]!, o = foe(side);
  if (tl >= 0) {
    const target = ctx.s[o].slots[tl]!;
    emit(ctx, { type: 'attack', side, slot, target: { side: o, slot: tl } });
    const dmg = power + (BEATS[u.el] === target.el ? ctx.s.rules.elementBeatBonus : 0);
    const excess = damageUnit(ctx, o, tl, dmg);
    if (excess > 0 && u.kw.includes('pierce')) damageMage(ctx, o, excess);
  } else {
    emit(ctx, { type: 'attack', side, slot, target: { side: o, mage: true } });
    logLine(ctx, `${getCard(u.id).name} hits ${whom(ctx.s, o)} for ${power}.`);
    damageMage(ctx, o, power);
  }
}

export const someoneDead = (ctx: Ctx): boolean => ctx.s.p.life <= 0 || ctx.s.e.life <= 0;
