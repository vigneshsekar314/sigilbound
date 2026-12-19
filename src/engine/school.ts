// Schools (ROADMAP §2.5): each has its own resource. Summoning gains charge whenever any unit enters
// play; Holy gains charge for each point it heals or prevents; Shadow pays life; Chrono banks the mana
// it leaves unspent at the end of its turn (up to CHRONO_MAX). School cards cost
// that resource instead of mana. See CYCLE_SPECS.md (Cycle 5 decisions) for the rules chosen.
import { CARDS, getCard } from '../data/catalog';
import { emit, type Ctx } from './state';
import type { CardId, DuelState, School, SideId } from './types';

export const CHARGE_MAX = 10;
/** Chrono banks time, not power: its charge caps lower (Cycle 9 decision). */
export const CHRONO_MAX = 6;
export const chargeMax = (school: School | undefined): number => (school === 'chrono' ? CHRONO_MAX : CHARGE_MAX);
export const SCHOOL_NAME: Record<School, string> = { summoning: 'Summoning', shadow: 'Shadow', holy: 'Holy', chrono: 'Chrono', artifice: 'Artifice' };

export type CostKind = 'mana' | 'charge' | 'life';

export function costKind(id: CardId): CostKind {
  const school = getCard(id).school;
  return !school || school === 'artifice' ? 'mana' : school === 'shadow' ? 'life' : 'charge';
}

/** Artifice: mana to build a blueprint one turn faster. */
export const HASTEN_COST = 2;

/** The school of a deck's school cards (the first found), or undefined. */
export function schoolOfDeck(deck: CardId[]): School | undefined {
  for (const id of deck) { const sc = CARDS[id]?.school; if (sc) return sc; }
  return undefined;
}

/** Adds charge to a side if its school uses it (capped). Holy gains are paused while its own Holy card resolves. */
export function gainCharge(ctx: Ctx, side: SideId, school: School, n: number): void {
  const me = ctx.s[side];
  if (me.school !== school || n <= 0) return;
  if (school === 'holy' && ctx.holyCasting === side) return;
  const before = me.charge;
  me.charge = Math.min(chargeMax(school), me.charge + n);
  if (me.charge > before) emit(ctx, { type: 'charge', side, amount: me.charge - before });
}

/** A unit entered play on either side: every Summoning mage gains 1 charge. */
export function unitEntered(ctx: Ctx): void {
  for (const side of ['p', 'e'] as const) gainCharge(ctx, side, 'summoning', 1);
}

/** End of a Chrono mage's turn: the mana it left unspent becomes charge. */
export const bankTime = (ctx: Ctx, side: SideId): void => gainCharge(ctx, side, 'chrono', ctx.s[side].mana);

/** Points healed (by `side`, on its own mage or units) or damage prevented on its units: Holy charge. */
export const holyGain = (ctx: Ctx, side: SideId, n: number): void => gainCharge(ctx, side, 'holy', n);

/** Can the side pay this resource cost? Shadow may not pay life it does not have: it must stay at 1 or more. */
export function canPay(s: DuelState, side: SideId, id: CardId, cost: number): boolean {
  const me = s[side], kind = costKind(id), school = getCard(id).school;
  if (school && me.school !== school) return false;
  if (kind === 'mana') return cost <= me.mana;
  return kind === 'charge' ? cost <= me.charge : cost < me.life;
}
