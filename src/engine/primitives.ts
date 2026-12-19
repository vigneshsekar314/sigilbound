// Rules primitives: damage, heal, freeze, withdraw, draw. Every visible change emits one event.
import { echoId, getCard } from '../data/catalog';
import { ELEMENTS, ELEMENT_NAME } from '../data/elements';
import { armourOf } from './species';
import { holyGain } from './school';
import { canLeave } from './terrain';
import { emit, logLine, random, whose, who, withSource, type Ctx } from './state';
import type { Element, SideId, Target } from './types';

/** Slots holding a unit, left to right. */
export const unitSlots = (ctx: Ctx, side: SideId): number[] =>
  ctx.s[side].slots.flatMap((u, i) => (u ? [i] : []));

export const inBoard = (ctx: Ctx, slot: number): boolean => slot >= 0 && slot < ctx.s.rules.slots;

/** Deals n to the unit in a slot; it dies at 0 life. Returns the damage beyond its life (for Pierce). */
export function damageUnit(ctx: Ctx, side: SideId, slot: number, n: number): number {
  const u = ctx.s[side].slots[slot];
  if (!u || n <= 0) return 0;
  if (u.shield) {                         // Holy shield: the whole hit is prevented
    delete u.shield;
    logLine(ctx, `${getCard(u.id).name}'s shield absorbs ${n}.`);
    emit(ctx, { type: 'shield', side, slot, up: false });
    holyGain(ctx, side, n);
    return 0;
  }
  if (ctx.source) {                       // armour cuts hits from strikes and cards, not Poison, Scorch or Reflect
    const armour = armourOf(ctx.s, side, slot);
    if (armour > 0) {
      const cut = Math.min(n, armour);
      n -= cut;
      logLine(ctx, `${getCard(u.id).name}'s Shieldwall blocks ${cut}.`);
      holyGain(ctx, side, cut);
      if (n <= 0) return 0;
    }
  }
  const excess = Math.max(0, n - u.hp);
  u.hp -= n;
  emit(ctx, { type: 'damage', side, slot, amount: n });
  if (u.hp <= 0) kill(ctx, side, slot);
  const src = ctx.source;
  if (u.kw.includes('reflect') && src && src.side !== side) reflect(ctx, src, Math.ceil(n / 2), getCard(u.id).name);
  return excess;
}

/**
 * Reflect (Tide): half the damage (rounded up) goes back to its source: the striking or triggering
 * unit if it is still there, otherwise the enemy mage. Reflected damage has no source, so two
 * Reflect units never bounce damage forever.
 */
function reflect(ctx: Ctx, src: NonNullable<Ctx['source']>, n: number, name: string): void {
  withSource(ctx, undefined, () => {
    logLine(ctx, `${name} reflects ${n} damage.`);
    if (src.slot !== undefined && ctx.s[src.side].slots[src.slot]) damageUnit(ctx, src.side, src.slot, n);
    else damageMage(ctx, src.side, n);
  });
}

export const STATUS_MAX = 5;

/** Poison (Tide): stacks up to 5; the unit takes that much at the start of its owner's turn until cleansed. */
export function poisonUnit(ctx: Ctx, side: SideId, slot: number, n: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u || n <= 0) return;
  u.poison = Math.min(STATUS_MAX, (u.poison ?? 0) + n);
  emit(ctx, { type: 'status', side, slot, status: 'poison', amount: u.poison });
}

/** Scorch (Ember): starts at 1 (a second Scorch adds 1); burns at the start of its owner's turn and rises by 1, max 5. */
export function scorchUnit(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) return;
  u.scorch = Math.min(STATUS_MAX, (u.scorch ?? 0) + 1);
  emit(ctx, { type: 'status', side, slot, status: 'scorch', amount: u.scorch });
}

/** Removes poison and Scorch from a unit. */
export function cleanse(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u || (!u.poison && !u.scorch)) return;
  delete u.poison;
  delete u.scorch;
  emit(ctx, { type: 'status', side, slot, status: 'cleanse', amount: 0 });
}

/** Start of the owner's turn: Scorch burns (then rises), then poison. Status damage has no source. */
export function tickStatuses(ctx: Ctx, side: SideId): void {
  withSource(ctx, undefined, () => {
    for (let slot = 0; slot < ctx.s.rules.slots; slot++) {
      const u = ctx.s[side].slots[slot];
      if (!u) continue;
      if (u.scorch) {
        const n = u.scorch;
        u.scorch = Math.min(STATUS_MAX, n + 1);
        logLine(ctx, `${whose(ctx.s, side)} ${getCard(u.id).name} burns for ${n}.`);
        damageUnit(ctx, side, slot, n);
      }
      const still = ctx.s[side].slots[slot];
      if (still === u && u.poison) {
        logLine(ctx, `${whose(ctx.s, side)} ${getCard(u.id).name} takes ${u.poison} poison.`);
        damageUnit(ctx, side, slot, u.poison);
      }
    }
  });
}

/** Stone ramp: +1 attunement in an element and +1 max mana (capped), without the immediate mana of Attune. */
export function gainAttune(ctx: Ctx, side: SideId, el: Element): void {
  const me = ctx.s[side];
  me.attune[el] += 1;
  me.maxMana = Math.min(ctx.s.rules.manaCap, me.maxMana + 1);
  logLine(ctx, `${who(ctx.s, side)} gains 1 ${ELEMENT_NAME[el]} attunement.`);
  emit(ctx, { type: 'attuneChange', side, element: el, amount: 1 });
}

/**
 * Ember's attunement trade: the side loses 1 attunement from its most-attuned element (ties go to
 * the first in element order) and 1 max mana. Mana already in the pool this turn stays. A side with
 * no attunement loses nothing. Returns the element lost, or null.
 */
export function loseAttune(ctx: Ctx, side: SideId): Element | null {
  const me = ctx.s[side];
  let el: Element | null = null;
  for (const e of ELEMENTS) if (me.attune[e] > 0 && (el === null || me.attune[e] > me.attune[el])) el = e;
  if (el === null) return null;
  me.attune[el] -= 1;
  me.maxMana = Math.max(0, me.maxMana - 1);
  logLine(ctx, `${who(ctx.s, side)} loses 1 ${ELEMENT_NAME[el]} attunement.`);
  emit(ctx, { type: 'attuneChange', side, element: el, amount: -1 });
  return el;
}

export const totalAttune = (ctx: Ctx, side: SideId): number => ELEMENTS.reduce((n, e) => n + ctx.s[side].attune[e], 0);

/**
 * Pushes a unit into the nearest empty slot beside it (right first). Returns false if both
 * neighbours are taken or off the board, or it stands in a Bog.
 */
export function pushUnit(ctx: Ctx, side: SideId, slot: number): boolean {
  const slots = ctx.s[side].slots, u = slots[slot];
  if (!u || !canLeave(ctx.s, slot)) return false;
  const to = [slot + 1, slot - 1].find(l => inBoard(ctx, l) && !slots[l]);
  if (to === undefined) return false;
  slots[slot] = null;
  slots[to] = u;
  emit(ctx, { type: 'move', side, from: slot, slot: to });
  return true;
}

export function kill(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) return;
  ctx.s[side].slots[slot] = null;
  const fallen = ctx.s[side].fallen;
  fallen.push(u.id);
  if (fallen.length > 10) fallen.shift();
  logLine(ctx, `${whose(ctx.s, side)} ${getCard(u.id).name} falls.`);
  emit(ctx, { type: 'die', side, slot, cardId: u.id });
  (ctx.deaths ??= []).push({ side, slot, id: u.id });
  // Echo (Spirits): the first death sends its Echo (the same card, without Echo) back to hand
  if (u.kw.includes('echo') && ctx.s[side].hand.length < ctx.s.rules.handMax) {
    ctx.s[side].hand.push(echoId(u.id));
    logLine(ctx, `${whose(ctx.s, side)} ${getCard(u.id).name} echoes back to hand.`);
  }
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
  holyGain(ctx, side, n);                 // Holy counts every point of healing, even past full life
  const gained = Math.max(0, Math.min(s.maxLife, s.life + n) - s.life);
  if (gained <= 0) return;
  s.life += gained;
  emit(ctx, { type: 'healMage', side, amount: gained });
}

/** Heals a unit up to its max life (Regen). */
export function healUnit(ctx: Ctx, side: SideId, slot: number, n: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u) return;
  holyGain(ctx, side, n);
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

/** Holy shield: the next damage to the unit is prevented (does not stack). */
export function shieldUnit(ctx: Ctx, side: SideId, slot: number): void {
  const u = ctx.s[side].slots[slot];
  if (!u || u.shield) return;
  u.shield = true;
  emit(ctx, { type: 'shield', side, slot, up: true });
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
