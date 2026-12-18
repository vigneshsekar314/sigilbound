// Rules primitives: damage, heal, freeze, withdraw, draw. Every visible change emits one event.
import { getCard } from '../data/catalog';
import { emit, logLine, random, whose, who, type Ctx } from './state';
import type { SideId, Target } from './types';

/** Slots holding a unit, left to right. */
export const unitSlots = (ctx: Ctx, side: SideId): number[] =>
  ctx.s[side].slots.flatMap((u, i) => (u ? [i] : []));

export const inBoard = (ctx: Ctx, slot: number): boolean => slot >= 0 && slot < ctx.s.rules.slots;

/** Deals n to the unit in a slot; it dies at 0 life. Returns the damage beyond its life (for Pierce). */
export function damageUnit(ctx: Ctx, side: SideId, slot: number, n: number): number {
  const u = ctx.s[side].slots[slot];
  if (!u || n <= 0) return 0;
  const excess = Math.max(0, n - u.hp);
  u.hp -= n;
  emit(ctx, { type: 'damage', side, slot, amount: n });
  if (u.hp <= 0) kill(ctx, side, slot);
  return excess;
}

export function kill(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) return;
  ctx.s[side].slots[slot] = null;
  logLine(ctx, `${whose(ctx.s, side)} ${getCard(u.id).name} falls.`);
  emit(ctx, { type: 'die', side, slot, cardId: u.id });
  (ctx.deaths ??= []).push({ side, slot, id: u.id });
}

/** Spendable mana never exceeds the mana cap, whatever the source (Attune, Kindle, Geode). */
export function gainMana(ctx: Ctx, side: SideId, n: number): void {
  const me = ctx.s[side];
  me.mana = Math.min(ctx.s.rules.manaCap, me.mana + n);
}

/** Cards cost less for the rest of this turn, up to rules.maxDiscount in total. */
export function addDiscount(ctx: Ctx, side: SideId, n: number): void {
  const me = ctx.s[side];
  me.discount = Math.min(ctx.s.rules.maxDiscount, me.discount + n);
}

/** A card's draw effect: each card id draws once per turn per side (copies share it; withdrawing and replaying does not reset it). */
export function drawFrom(ctx: Ctx, side: SideId, cardId: string, n: number): void {
  const me = ctx.s[side];
  if (me.drawn.includes(cardId)) {
    logLine(ctx, `${getCard(cardId).name} has already drawn this turn.`);
    return;
  }
  me.drawn.push(cardId);
  drawCards(ctx, side, n);
}

export function damageMage(ctx: Ctx, side: SideId, n: number): void {
  if (n <= 0) return;
  ctx.s[side].life -= n;
  emit(ctx, { type: 'damageMage', side, amount: n });
}

export function healMage(ctx: Ctx, side: SideId, n: number): void {
  const s = ctx.s[side];
  const gained = Math.max(0, Math.min(s.maxLife, s.life + n) - s.life);
  if (gained <= 0) return;
  s.life += gained;
  emit(ctx, { type: 'healMage', side, amount: gained });
}

/** Heals a unit up to its max life (Regen). */
export function healUnit(ctx: Ctx, side: SideId, slot: number, n: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) return;
  const gained = Math.max(0, Math.min(u.maxHp, u.hp + n) - u.hp);
  if (gained <= 0) return;
  u.hp += gained;
  emit(ctx, { type: 'heal', side, slot, amount: gained });
}

/** Raises a unit's life and max life (Harden, Quake, Stoneskin). */
export function growUnit(ctx: Ctx, side: SideId, slot: number, atk: number, hp: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) return;
  u.atk += atk;
  u.hp += hp;
  u.maxHp += hp;
  if (hp > 0) emit(ctx, { type: 'heal', side, slot, amount: hp });
}

export function freeze(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) return;
  u.frozen = 1;
  emit(ctx, { type: 'freeze', side, slot });
}

/** Returns a unit to its owner's hand (lost if the hand is full). */
export function withdraw(ctx: Ctx, side: SideId, slot: number): void {
  const s = ctx.s[side], u = s.slots[slot];
  if (!u) return;
  s.slots[slot] = null;
  const name = getCard(u.id).name;
  if (s.hand.length < ctx.s.rules.handMax) {
    s.hand.push(u.id);
    logLine(ctx, `${whose(ctx.s, side)} ${name} returns to hand.`);
  } else {
    logLine(ctx, `${whose(ctx.s, side)} ${name} is lost: hand full.`);
  }
  emit(ctx, { type: 'withdraw', side, slot, cardId: u.id });
}

/** Damage to a picked target: a unit or a mage. */
export function hit(ctx: Ctx, t: Target, n: number): void {
  if (t.kind === 'mage') damageMage(ctx, t.side, n);
  else if (t.kind === 'slot') damageUnit(ctx, t.side, t.slot, n);
}

/** Draws n cards: an empty deck deals rising fatigue, a full hand burns the card. */
export function drawCards(ctx: Ctx, side: SideId, n: number): void {
  const s = ctx.s[side];
  for (let k = 0; k < n; k++) {
    const id = s.deck.pop();
    if (id === undefined) {
      s.fatigue += 1;
      s.life -= s.fatigue;
      logLine(ctx, `${who(ctx.s, side)}: deck empty, ${s.fatigue} fatigue damage.`);
      emit(ctx, { type: 'fatigue', side, amount: s.fatigue });
      continue;
    }
    if (s.hand.length >= ctx.s.rules.handMax) {
      logLine(ctx, `${who(ctx.s, side)}: hand full, ${getCard(id).name} burns away.`);
      emit(ctx, { type: 'burn', side, cardId: id });
    } else {
      s.hand.push(id);
      emit(ctx, { type: 'draw', side, cardId: id });
    }
  }
}

/** Slow: the unit's next strike deals 2 less. Does not stack. */
export function slowUnit(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (u) u.slow = 2;
}

/** Overload: the side starts its next turn with n less mana (does not stack past the cap on max mana). */
export function overload(ctx: Ctx, side: SideId, n: number): void {
  const me = ctx.s[side];
  me.overload = Math.min(ctx.s.rules.manaCap, me.overload + n);
}

/** A random enemy unit slot of `side`'s foe (seeded), or null if none. */
export function randomEnemySlot(ctx: Ctx, side: SideId, except: number[] = []): number | null {
  const o = side === 'p' ? 'e' : 'p';
  const slots = unitSlots(ctx, o).filter(slot => !except.includes(slot));
  const slot = slots[Math.floor(random(ctx.s) * slots.length)];
  return slot ?? null;
}

/** A seeded bolt at a random enemy unit or the enemy mage, each equally likely. */
export function randomBolt(ctx: Ctx, side: SideId, n: number): void {
  const o = side === 'p' ? 'e' : 'p';
  const slots = unitSlots(ctx, o);
  const pick = Math.floor(random(ctx.s) * (slots.length + 1));
  const slot = slots[pick];
  if (slot === undefined) damageMage(ctx, o, n);
  else damageUnit(ctx, o, slot, n);
}
