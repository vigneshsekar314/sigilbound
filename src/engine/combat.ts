// Strikes: one unit striking (straight across, or a Volley unit's aim), Soar, Ward, Pierce, the
// element bonus, frost, species bonuses, and the strike phase.
import { getCard } from '../data/catalog';
import { BEATS } from '../data/elements';
import { damageMage, damageUnit, inBoard } from './primitives';
import { attackBonus, warbandBonuses } from './species';
import { hasWard } from './terrain';
import { emit, foe, logLine, whom, withSource, type Ctx } from './state';
import type { DuelState, SideId } from './types';

/**
 * The enemy slot a unit in `slot` strikes into, or -1 for the mage. A Volley unit aimed at an enemy
 * unit strikes that unit wherever it stands (Soar and Ward don't matter); with no unit at its aim it
 * strikes straight across like any other unit.
 */
export function strikeTargetOf(s: DuelState, side: SideId, slot: number): number {
  const u = s[side].slots[slot];
  const enemy = s[foe(side)].slots;
  if (u?.kw.includes('volley') && u.aim !== undefined && enemy[u.aim]) return u.aim;
  const across = enemy[slot];
  if (u?.kw.includes('soar')) return across?.kw.includes('soar') ? slot : -1;
  if (across) return slot;
  for (const j of [slot - 1, slot + 1]) if (j >= 0 && j < s.rules.slots && hasWard(s, foe(side), j)) return j;
  return -1;
}

export const strikeTarget = (ctx: Ctx, side: SideId, slot: number): number => strikeTargetOf(ctx.s, side, slot);

/**
 * One unit strikes. A frozen unit thaws instead (with `force`, Tailwind, it just stays frozen).
 * A sick unit only strikes with Swift, unless forced. `warband` is its Warband bonus for this phase.
 * Returns true if it struck.
 */
export function attackSlot(ctx: Ctx, side: SideId, slot: number, force = false, warband = 0): boolean {
  const u = ctx.s[side].slots[slot];
  if (!u || u.build) return false;   // an Artifice blueprint can't strike until complete
  if (u.frozen) {
    if (!force) {
      u.frozen = 0;
      emit(ctx, { type: 'thaw', side, slot });
    }
    return false;
  }
  if (!force && u.sick && !u.kw.includes('swift')) return false;
  if (u.atk <= 0) return false;
  const power = Math.max(0, u.atk + attackBonus(ctx.s, side, slot) + warband - (u.slow ?? 0));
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

/**
 * A side's units strike left to right. Warband is counted once, as the phase starts. `afterEach`
 * runs after every slot (Death effects in live play); the phase stops once a mage has fallen.
 */
export function strikePhase(ctx: Ctx, side: SideId, force = false, afterEach?: () => void): void {
  const warband = warbandBonuses(ctx.s, side, force);
  for (let i = 0; i < ctx.s.rules.slots; i++) {
    attackSlot(ctx, side, i, force, warband[i] ?? 0);
    afterEach?.();
    if (someoneDead(ctx)) break;
  }
}

export const someoneDead = (ctx: Ctx): boolean => ctx.s.p.life <= 0 || ctx.s.e.life <= 0;
export { inBoard };
