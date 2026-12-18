// Card behaviour, keyed by card id: what a unit does when summoned, what a spell does when cast.
// Static data (cost, stats, text) lives in src/data/catalog.ts. Cards without an entry here are
// plain units.
import { elementPowerOf } from './power';
import { attackSlot } from './combat';
import {
  addDiscount, damageMage, overload, randomBolt, randomEnemySlot, slowUnit, damageUnit, drawFrom, freeze, gainMana, growUnit, healMage, hit, inBoard, kill, unitSlots, withdraw,
} from './primitives';
import { emit, foe, random, type Ctx } from './state';
import type { CardId, SideId, Target } from './types';

export interface CardEffect {
  /** Runs after the unit is placed in `slot`. */
  summon?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Runs when the spell is cast, with the picked target (null for 'none'). */
  cast?: (ctx: Ctx, side: SideId, t: Target | null) => void;
  /** Death: runs after the unit has left `slot` (now empty). Queued, see resolveDeaths. */
  death?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Start of its owner's turn, after Regen and before the draw. Runs for the unit in `slot`. */
  turnStart?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** End of its owner's turn, after all strikes. */
  turnEnd?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Gives mana this turn: the AI looks one play further ahead before choosing it. */
  ramp?: boolean;
}

const slotOf = (t: Target | null): { side: SideId; slot: number } => {
  if (!t || t.kind !== 'slot') throw new Error('This card needs a unit target');
  return { side: t.side, slot: t.slot };
};

const eachEnemy = (ctx: Ctx, side: SideId, fn: (slot: number) => void): void => {
  for (const l of unitSlots(ctx, foe(side))) fn(l);
};

export const EFFECTS: Readonly<Record<CardId, CardEffect>> = {
  // ---------- Ember: burn ----------
  e2: { cast: (ctx, _s, t) => { if (t) hit(ctx, t, 2); } },
  e4: { cast: (ctx, s, t) => { if (t) hit(ctx, t, 3 + elementPowerOf(ctx.s, s, 'ember')); } },
  e5: { summon: (ctx, s) => eachEnemy(ctx, s, l => damageUnit(ctx, foe(s), l, 1)) },
  e6: {
    cast: ctx => {
      for (const side of ['p', 'e'] as const) for (const l of unitSlots(ctx, side)) damageUnit(ctx, side, l, 3);
    },
  },
  x_kindle: {
    ramp: true,
    cast: (ctx, s) => { gainMana(ctx, s, 2); damageMage(ctx, s, 2); },
  },
  x_brute: { summon: (ctx, s, l) => { damageUnit(ctx, foe(s), l, 3); } },
  e8: { summon: (ctx, s) => damageMage(ctx, foe(s), 1) },
  e9: { cast: (ctx, _s, t) => { if (t) hit(ctx, t, 3); } },
  e11: { summon: (ctx, s) => damageMage(ctx, foe(s), 2) },
  e12: { death: (ctx, s) => damageMage(ctx, foe(s), 2) },
  e13: {
    death: (ctx, s) => {
      const targets = unitSlots(ctx, foe(s));   // chosen when it resolves, so a vanished target is never picked
      const slot = targets[Math.floor(random(ctx.s) * targets.length)];
      if (slot !== undefined) damageUnit(ctx, foe(s), slot, 2);
    },
  },

  // ---------- Tide: control ----------
  t1: { summon: (ctx, s) => drawFrom(ctx, s, 't1', 1) },
  t2: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      freeze(ctx, side, slot);
      damageUnit(ctx, side, slot, 1);
    },
  },
  t3: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); withdraw(ctx, side, slot); } },
  t4: { cast: (ctx, s) => drawFrom(ctx, s, 't4', 2) },
  t5: { summon: (ctx, s, l) => freeze(ctx, foe(s), l) },
  t7: {
    cast: ctx => {
      for (const side of ['p', 'e'] as const) for (const l of unitSlots(ctx, side)) withdraw(ctx, side, l);
    },
  },
  x_stillwaters: {
    cast: (ctx, s) => {
      eachEnemy(ctx, s, l => freeze(ctx, foe(s), l));
      healMage(ctx, s, 4);
    },
  },
  t8: { summon: (ctx, s, l) => freeze(ctx, foe(s), l) },
  t9: {
    cast: (ctx, s, t) => {
      const { side, slot } = slotOf(t);
      damageUnit(ctx, side, slot, 2);
      drawFrom(ctx, s, 't9', 1);
    },
  },
  t10: { summon: (ctx, s) => healMage(ctx, s, 2) },
  t11: { summon: (ctx, s) => drawFrom(ctx, s, 't11', 1) },
  x_geyser: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      for (const l of [slot - 1, slot + 1]) if (inBoard(ctx, l)) freeze(ctx, side, l);
      damageUnit(ctx, side, slot, 3);
    },
  },

  t12: { turnEnd: (ctx, s) => healMage(ctx, s, 1) },

  // ---------- Gale: tempo ----------
  g12: { cast: (ctx, s) => addDiscount(ctx, s, 1) },
  g2: {
    cast: (ctx, s, t) => {
      if (!t || t.kind !== 'move') throw new Error('Gust needs a move target');
      const slots = ctx.s[s].slots, u = slots[t.from];
      if (!u || slots[t.slot]) throw new Error('Gust: illegal move');
      slots[t.from] = null;
      slots[t.slot] = u;
      u.sick = false;   // it can strike this turn
      emit(ctx, { type: 'move', side: s, from: t.from, slot: t.slot });
      drawFrom(ctx, s, 'g2', 1);
    },
  },
  g4: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      for (const l of [slot - 1, slot, slot + 1]) if (inBoard(ctx, l)) damageUnit(ctx, side, l, 2);
    },
  },
  g5: {
    // Strike right now: even sick units strike; frozen ones stay frozen.
    cast: (ctx, s) => { for (let i = 0; i < ctx.s.rules.slots; i++) { attackSlot(ctx, s, i, true); resolveDeaths(ctx); } },
  },
  x_oblivion: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); kill(ctx, side, slot); } },
  g9: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      const u = ctx.s[side].slots[slot];
      if (!u) return;
      u.atk += 1;
      if (!u.kw.includes('soar')) u.kw.push('soar');
    },
  },
  g10: {
    cast: (ctx, s) => {
      eachEnemy(ctx, s, l => damageUnit(ctx, foe(s), l, 1));
      drawFrom(ctx, s, 'g10', 1);
    },
  },
  x_squall: { summon: (ctx, s) => drawFrom(ctx, s, 'x_squall', 1) },

  // ---------- Frost: lockdown ----------
  f2: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); freeze(ctx, side, slot); } },
  f3: {
    cast: (ctx, _s, t) => {
      if (!t) return;
      const frozen = t.kind === 'slot' && ctx.s[t.side].slots[t.slot]?.frozen;
      hit(ctx, t, frozen ? 4 : 2);
    },
  },
  f4: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); damageUnit(ctx, side, slot, 5); } },
  f6: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); slowUnit(ctx, side, slot); } },
  f7: { summon: (ctx, s, l) => freeze(ctx, foe(s), l) },
  f8: { cast: (ctx, s) => eachEnemy(ctx, s, l => { freeze(ctx, foe(s), l); damageUnit(ctx, foe(s), l, 1); }) },
  f9: { summon: (ctx, s, l) => slowUnit(ctx, foe(s), l) },
  f10: { summon: (ctx, s) => eachEnemy(ctx, s, l => freeze(ctx, foe(s), l)) },
  f11: { cast: (ctx, s) => eachEnemy(ctx, s, l => { if (ctx.s[foe(s)].slots[l]?.frozen) damageUnit(ctx, foe(s), l, 3); }) },

  // ---------- Storm: chaos (every random pick comes from the duel's seeded rng) ----------
  w2: { cast: (ctx, s, t) => { if (t) hit(ctx, t, 4); overload(ctx, s, 1); } },
  w3: {
    cast: (ctx, s, t) => {
      if (!t) return;
      hit(ctx, t, 3);
      const used = t.kind === 'slot' ? [t.slot] : [];
      for (const n of [2, 1]) {
        const slot = randomEnemySlot(ctx, s, used);
        if (slot === null) break;
        used.push(slot);
        damageUnit(ctx, foe(s), slot, n);
      }
    },
  },
  w4: { summon: (ctx, s) => { const slot = randomEnemySlot(ctx, s); if (slot !== null) damageUnit(ctx, foe(s), slot, 1); } },
  w5: { cast: (ctx, s) => { for (let i = 0; i < 3; i++) randomBolt(ctx, s, 1); } },
  w7: { turnEnd: (ctx, s) => randomBolt(ctx, s, 1) },
  w8: { ramp: true, cast: (ctx, s) => { gainMana(ctx, s, 3); overload(ctx, s, 2); } },
  w9: { death: (ctx, s) => { const slot = randomEnemySlot(ctx, s); if (slot !== null) damageUnit(ctx, foe(s), slot, 2); } },
  w10: {
    cast: (ctx, s) => {
      eachEnemy(ctx, s, l => damageUnit(ctx, foe(s), l, 2));
      damageMage(ctx, foe(s), 2);
      overload(ctx, s, 2);
    },
  },
  w11: {
    summon: (ctx, s) => {
      const slot = randomEnemySlot(ctx, s);
      if (slot !== null) damageUnit(ctx, foe(s), slot, 3);
      overload(ctx, s, 1);
    },
  },

  // ---------- Stone: defense ----------
  s2: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); growUnit(ctx, side, slot, 1, 3); } },
  s5: {
    cast: (ctx, s, t) => {
      const { side, slot } = slotOf(t);
      damageUnit(ctx, side, slot, 2 + elementPowerOf(ctx.s, s, 'stone'));
    },
  },
  s6: {
    cast: (ctx, s) => {
      eachEnemy(ctx, s, l => damageUnit(ctx, foe(s), l, 2));
      for (const l of unitSlots(ctx, s)) growUnit(ctx, s, l, 0, 2);
    },
  },
  s12: { turnStart: (ctx, s) => gainMana(ctx, s, 1) },
  s9: { cast: (ctx, s) => { for (const l of unitSlots(ctx, s)) growUnit(ctx, s, l, 1, 1); } },
};

export const effectOf = (id: CardId): CardEffect => EFFECTS[id] ?? {};

/**
 * Runs queued Death effects in the order the units died (a spell hitting several units queues them
 * left to right, your side first), until the queue is empty. Deaths caused by a Death effect join
 * the back of the queue. Effects pick their targets when they run, so a target that is already gone
 * is skipped or never chosen. Stops once a mage has fallen.
 */
export function resolveDeaths(ctx: Ctx): void {
  const queue = ctx.deaths;
  while (queue && queue.length > 0) {
    const d = queue.shift()!;
    if (ctx.s.p.life <= 0 || ctx.s.e.life <= 0) { queue.length = 0; return; }
    effectOf(d.id).death?.(ctx, d.side, d.slot);
  }
}
