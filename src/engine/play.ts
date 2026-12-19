// Playing cards from hand: targets, summoning units, casting spells, attuning.
import { getCard } from '../data/catalog';
import { ELEMENT_NAME } from '../data/elements';
import { cardCost } from './cost';
import { effectOf, resolveDeaths } from './effects';
import { gainMana } from './primitives';
import { canLeave } from './terrain';
import { HASTEN_COST, costKind, unitEntered } from './school';
import { emit, foe, logLine, verb, whose, withSource, type Ctx } from './state';
import type { CardId, DuelState, SideId, Target, Unit } from './types';

export function makeUnit(s: DuelState, side: SideId, id: CardId): Unit {
  const d = getCard(id);
  const bonus = s.modifiers[side].unitBonusHp ?? 0;
  const hp = (d.hp ?? 1) + bonus;
  return { uid: s.nextUid++, id, el: d.el, atk: d.atk ?? 0, hp, maxHp: hp, kw: [...d.kw], sick: true, frozen: 0, ...(d.build ? { build: d.build } : {}) };
}

/** Artifice: a blueprint finishes; its Complete effect runs. */
export function completeBlueprint(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u || u.build === undefined) return;
  delete u.build;
  logLine(ctx, `${whose(ctx.s, side)} ${getCard(u.id).name} is complete.`);
  emit(ctx, { type: 'complete', side, slot, cardId: u.id });
  withSource(ctx, { side, slot }, () => effectOf(u.id).complete?.(ctx, side, slot));
  resolveDeaths(ctx);
}

/** Artifice: one turn closer for a blueprint (completing it at 0). */
export function advanceBlueprint(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u?.build) return;
  u.build -= 1;
  if (u.build <= 0) completeBlueprint(ctx, side, slot);
}

/** Pays HASTEN_COST mana to build an own blueprint a turn faster. */
export function hastenBlueprint(ctx: Ctx, side: SideId, slot: number): void {
  const me = ctx.s[side];
  me.mana -= HASTEN_COST;
  logLine(ctx, `${verb(ctx.s, side, 'hasten')} ${getCard(me.slots[slot]!.id).name}.`);
  advanceBlueprint(ctx, side, slot);
}

/** Valid targets for a card, ignoring cost and turn. [null] for no-target cards, [] if none fit. */
export function cardTargets(s: DuelState, side: SideId, id: CardId): (Target | null)[] {
  const d = getCard(id), me = s[side].slots, o = foe(side), op = s[o].slots, out: (Target | null)[] = [];
  const canCast = effectOf(id).canCast;
  if (canCast && !canCast(s, side)) return out;
  switch (d.target) {
    case 'slot':
      me.forEach((u, slot) => { if (!u) out.push({ kind: 'slot', side, slot }); });
      break;
    case 'enemyUnit':
      op.forEach((u, slot) => { if (u) out.push({ kind: 'slot', side: o, slot }); });
      break;
    case 'frozenUnit':
      op.forEach((u, slot) => { if (u?.frozen) out.push({ kind: 'slot', side: o, slot }); });
      break;
    case 'ownUnit':
      me.forEach((u, slot) => { if (u) out.push({ kind: 'slot', side, slot }); });
      break;
    case 'any':
      op.forEach((u, slot) => { if (u) out.push({ kind: 'slot', side: o, slot }); });
      out.push({ kind: 'mage', side: o });
      break;
    case 'move':
      me.forEach((u, from) => {
        if (u && canLeave(s, from)) me.forEach((v, slot) => { if (!v) out.push({ kind: 'move', side, from, slot }); });
      });
      break;
    case 'none':
      out.push(null);
      break;
  }
  return out;
}

export function sameTarget(a: Target | null, b: Target | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind || a.side !== b.side) return false;
  if (a.kind === 'mage') return true;
  if (a.kind === 'slot') return b.kind === 'slot' && a.slot === b.slot;
  return b.kind === 'move' && a.from === b.from && a.slot === b.slot;
}

/**
 * Puts a token or copy into an empty slot (an effect, not a play from hand): it is sick, triggers
 * no summon effect, and counts as entering play for Summoning charge. Returns false if the slot is taken.
 */
export function summonToken(ctx: Ctx, side: SideId, slot: number, id: CardId): boolean {
  const me = ctx.s[side];
  if (slot < 0 || slot >= ctx.s.rules.slots || me.slots[slot]) return false;
  const u = makeUnit(ctx.s, side, id);
  me.slots[slot] = u;
  logLine(ctx, `${verb(ctx.s, side, 'conjure')} ${getCard(id).name}.`);
  emit(ctx, { type: 'summon', side, slot, uid: u.uid });
  unitEntered(ctx);
  return true;
}

/** Pays for and resolves the card at handIndex. Assumes the play was validated. */
export function playCard(ctx: Ctx, side: SideId, handIndex: number, t: Target | null): void {
  const s = ctx.s, me = s[side];
  const id = me.hand[handIndex];
  if (id === undefined) throw new Error(`No card at hand index ${handIndex}`);
  const d = getCard(id), cost = cardCost(s, side, id), kind = costKind(id);
  if (kind === 'mana') me.mana -= cost;
  else if (kind === 'charge') me.charge -= cost;
  else me.life -= cost;                  // Shadow: legal only if the mage stays at 1 or more (see canPay)
  me.hand.splice(handIndex, 1);
  const holy = d.school === 'holy';
  const prevHoly = ctx.holyCasting;
  if (holy) ctx.holyCasting = side;
  try { resolvePlay(ctx, side, id, t); } finally { if (holy) ctx.holyCasting = prevHoly; }
}

function resolvePlay(ctx: Ctx, side: SideId, id: CardId, t: Target | null): void {
  const s = ctx.s, me = s[side], d = getCard(id), fx = effectOf(id);
  if (d.type === 'unit') {
    if (!t || t.kind !== 'slot') throw new Error(`${d.name} needs an empty slot`);
    logLine(ctx, `${verb(s, side, 'summon')} ${d.name}.`);
    emit(ctx, { type: 'play', side, cardId: id });
    const u = makeUnit(s, side, id);
    if (s.modifiers[side].firstUnitEachTurnSwift && !me.firstUnitPlayed) u.sick = false;
    me.firstUnitPlayed = true;
    me.slots[t.slot] = u;
    emit(ctx, { type: 'summon', side, slot: t.slot, uid: u.uid });
    unitEntered(ctx);
    withSource(ctx, { side, slot: t.slot }, () => fx.summon?.(ctx, side, t.slot));
    resolveDeaths(ctx);
  } else {
    logLine(ctx, `${verb(s, side, 'cast')} ${d.name}.`);
    emit(ctx, { type: 'play', side, cardId: id });
    withSource(ctx, { side }, () => fx.cast?.(ctx, side, t));
    resolveDeaths(ctx);
  }
}

/** Attune: sacrifice a card for +1 max mana, mana now and +1 power in its element. */
export function attuneCard(ctx: Ctx, side: SideId, handIndex: number): void {
  const s = ctx.s, me = s[side];
  const id = me.hand[handIndex];
  if (id === undefined) throw new Error(`No card at hand index ${handIndex}`);
  const d = getCard(id);
  me.hand.splice(handIndex, 1);
  if (!d.school) me.attune[d.el] += 1;   // school cards attune for mana only, no element
  me.maxMana = Math.min(s.rules.manaCap, me.maxMana + 1);
  gainMana(ctx, side, s.rules.attuneImmediateMana);
  me.attunedThisTurn = true;
  logLine(ctx, d.school ? `${verb(s, side, 'attune')} ${d.name}: +1 mana.` : `${verb(s, side, 'attune')} ${d.name}: +1 mana, +1 ${ELEMENT_NAME[d.el]} power.`);
  emit(ctx, { type: 'attune', side, cardId: id, element: d.el });
  for (let slot = 0; slot < s.rules.slots; slot++) {
    const u = me.slots[slot];
    const fx = u && effectOf(u.id).attune;
    if (fx) withSource(ctx, { side, slot }, () => fx(ctx, side, slot));
  }
  resolveDeaths(ctx);
}

/** Points a Volley unit at an enemy slot. */
export function aimUnit(ctx: Ctx, side: SideId, slot: number, target: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) throw new Error('No unit to aim');
  u.aim = target;
  logLine(ctx, `${verb(ctx.s, side, 'aim')} ${getCard(u.id).name} at lane ${target + 1}.`);
}
