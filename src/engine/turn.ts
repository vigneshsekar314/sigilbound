// Turn flow: start of turn, end of turn (strikes, then the other side), mulligan, end of duel.
import { getCard } from '../data/catalog';
import { someoneDead, strikePhase } from './combat';
import { effectOf, resolveDeaths } from './effects';
import { holyGain } from './school';
import { announce, castIntent, checkPhase } from './boss';
import { bankTime } from './school';
import { advanceBlueprint } from './play';
import { leyTick } from './terrain';
import { drawCards, healMage, healUnit, tickStatuses } from './primitives';
import { emit, foe, logLine, shuffleInPlace, verb, who, withSource, type Ctx } from './state';
import type { SideId } from './types';

/** Start of a side's turn: mana growth and refill, Scorch and poison, Regen, modifiers, unit triggers, then the draw. */
export function startTurn(ctx: Ctx, side: SideId): void {
  const s = ctx.s, me = s[side], mods = s.modifiers[side];
  s.turn = side;
  if (side === 'p') s.round += 1;
  me.maxMana = Math.min(s.rules.manaCap, me.maxMana + s.rules.manaGrowthPerTurn);
  me.mana = Math.max(0, me.maxMana - me.overload);
  if (me.overload > 0) logLine(ctx, `${who(s, side)}: Overload costs ${me.overload} mana this turn.`);
  me.overload = 0;
  me.attunedThisTurn = false;
  me.firstUnitPlayed = false;
  me.discount = 0;
  me.drawn = [];
  emit(ctx, { type: 'turnStart', side, round: s.round });
  holyGain(ctx, side, 1);   // Holy: a prayer's worth of charge each turn, on top of healing and prevention
  if (!someoneDead(ctx)) { tickStatuses(ctx, side); resolveDeaths(ctx); }
  if (!someoneDead(ctx)) { castIntent(ctx, side); resolveDeaths(ctx); }
  leyTick(ctx, side);
  me.slots.forEach((u, slot) => { if (u?.kw.includes('regen')) healUnit(ctx, side, slot, 2); });
  if (mods.lifePerTurn) healMage(ctx, side, mods.lifePerTurn);
  runUnitTriggers(ctx, side, 'turnStart');
  for (let slot = 0; slot < s.rules.slots && !someoneDead(ctx); slot++) if (me.slots[slot]?.build) advanceBlueprint(ctx, side, slot);
  drawCards(ctx, side, s.rules.drawsPerTurn + (mods.extraDrawsPerTurn ?? 0));
}

/** Start / end of turn effects of a side's units, left to right (units that die first are skipped). */
function runUnitTriggers(ctx: Ctx, side: SideId, trigger: 'turnStart' | 'turnEnd'): void {
  for (let slot = 0; slot < ctx.s.rules.slots && !someoneDead(ctx); slot++) {
    const u = ctx.s[side].slots[slot];
    if (!u) continue;
    withSource(ctx, { side, slot }, () => effectOf(u.id)[trigger]?.(ctx, side, slot));
    resolveDeaths(ctx);
  }
}

/** Ends the duel if a mage has fallen. Returns true if the duel is over. */
export function checkEnd(ctx: Ctx): boolean {
  const s = ctx.s;
  if (s.phase === 'over') return true;
  if (!someoneDead(ctx)) { checkPhase(ctx); return false; }
  const winner = s.p.life <= 0 && s.e.life <= 0 ? 'draw' : s.e.life <= 0 ? 'p' : 'e';
  s.phase = 'over';
  s.winner = winner;
  logLine(ctx, winner === 'draw' ? 'Both mages fall. A draw.' : winner === 'p' && !s.hotseat ? 'You win the duel!' : `${s.names[winner]} wins the duel.`);
  emit(ctx, { type: 'duelEnd', winner });
  return true;
}

/** End of turn: the side's units strike, lose summoning sickness, then the other side starts. */
export function endTurn(ctx: Ctx, side: SideId): void {
  strikePhase(ctx, side, false, () => resolveDeaths(ctx));   // left to right; Death effects resolve after each
  if (!someoneDead(ctx)) runUnitTriggers(ctx, side, 'turnEnd');
  if (checkEnd(ctx)) return;
  if (side === 'p' && ctx.s.objective?.kind === 'winThisTurn') {
    // a puzzle: the turn is over and the rival still stands
    ctx.s.phase = 'over';
    ctx.s.winner = 'e';
    logLine(ctx, 'The turn ends with the rival standing. Puzzle failed.');
    emit(ctx, { type: 'duelEnd', winner: 'e' });
    return;
  }
  announce(ctx, side);
  bankTime(ctx, side);
  for (const u of ctx.s[side].slots) if (u) u.sick = false;
  startTurn(ctx, foe(side));
  checkEnd(ctx);
}

/** Shuffles the hand back into the deck and draws the same number again. */
export function redrawHand(ctx: Ctx, side: SideId): void {
  const me = ctx.s[side], n = me.hand.length;
  me.deck.push(...me.hand);
  me.hand = [];
  shuffleInPlace(ctx.s, me.deck);
  drawCards(ctx, side, n);
}

/** The opening-hand heuristic (rival in createDuel, and the AI): redraw with no card costing ≤ 3. */
export const wantsRedraw = (hand: string[]): boolean => !hand.some(id => getCard(id).cost <= 3);

export function mulligan(ctx: Ctx, side: SideId, redraw: boolean): void {
  ctx.s.mulligan[side] = true;
  logLine(ctx, redraw ? `${verb(ctx.s, side, 'redraw')} the opening hand.` : `${verb(ctx.s, side, 'keep')} the opening hand.`);
  emit(ctx, { type: 'mulligan', side, redraw });
  if (redraw) redrawHand(ctx, side);
}
