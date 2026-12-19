// Card behaviour, keyed by card id: what a unit does when summoned, what a spell does when cast.
// Static data (cost, stats, text) lives in src/data/catalog.ts. Cards without an entry here are
// plain units.
import { elementPowerOf } from './power';
import { strikePhase } from './combat';
import { getCard } from '../data/catalog';
import {
  addDiscount, cleanse, damageMage, drawCards, overload, randomBolt, randomEnemySlot, slowUnit, damageUnit, drawFrom, freeze, gainAttune,
  gainMana, growUnit, healMage, healUnit, hit, inBoard, shieldUnit, kill, loseAttune, poisonUnit, pushUnit, scorchUnit, unitSlots, withdraw,
} from './primitives';
import { advanceBlueprint, summonToken } from './play';
import { ELF_HAND_CAP, speciesOf, stackedSlots } from './species';
import { emit, foe, isFlow, logLine, random, shuffleInPlace, withSource, type Ctx } from './state';
import type { CardId, DuelState, SideId, Target } from './types';

export interface CardEffect {
  /** Runs after the unit is placed in `slot`. */
  summon?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Runs when the spell is cast, with the picked target (null for 'none'). */
  cast?: (ctx: Ctx, side: SideId, t: Target | null) => void;
  /** Death: runs after the unit has left `slot` (now empty). Queued, see resolveDeaths. */
  death?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Artifice: the blueprint finished building. */
  complete?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Start of its owner's turn, after Regen and before the draw. Runs for the unit in `slot`. */
  turnStart?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** End of its owner's turn, after all strikes. */
  turnEnd?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Its owner Attuned (a unit on the board; runs after the Attune). */
  attune?: (ctx: Ctx, side: SideId, slot: number) => void;
  /** Gives mana this turn: the AI looks one play further ahead before choosing it. */
  ramp?: boolean;
  /** An extra condition to play the card (e.g. Ashfall needs attunement). Folded into its targets. */
  canCast?: (s: DuelState, side: SideId) => boolean;
}

const hasEmptySlot = (s: DuelState, side: SideId): boolean => s[side].slots.some(u => !u);
const hasAttune = (s: DuelState, side: SideId): boolean => Object.values(s[side].attune).some(n => n > 0);

/** Ember's attunement trade: the caster and the foe each lose 1 attunement (see loseAttune). */
const attuneTrade = (ctx: Ctx, side: SideId): void => { loseAttune(ctx, side); loseAttune(ctx, foe(side)); };

/** Each own unit is cleansed of poison and Scorch. */
const cleanseAll = (ctx: Ctx, side: SideId): void => { for (const l of unitSlots(ctx, side)) cleanse(ctx, side, l); };

/** Windscry: the costliest of the top 3 cards to hand, the rest to the bottom. Counts as the card's draw. */
function scry(ctx: Ctx, side: SideId, cardId: CardId): void {
  const me = ctx.s[side];
  if (me.drawn.includes(cardId)) { logLine(ctx, `${getCard(cardId).name} has already drawn this turn.`); return; }
  me.drawn.push(cardId);
  const top = me.deck.splice(Math.max(0, me.deck.length - 3)).reverse();   // top card first
  if (top.length === 0) { drawCards(ctx, side, 1); return; }                 // empty deck: fatigue as a normal draw
  let best = 0;
  top.forEach((id, i) => { if (getCard(id).cost > getCard(top[best]!).cost) best = i; });
  const [pick] = top.splice(best, 1);
  me.deck.unshift(...top);
  me.deck.push(pick!);
  drawCards(ctx, side, 1);
}

const slotOf = (t: Target | null): { side: SideId; slot: number } => {
  if (!t || t.kind !== 'slot') throw new Error('This card needs a unit target');
  return { side: t.side, slot: t.slot };
};

const eachEnemy = (ctx: Ctx, side: SideId, fn: (slot: number) => void): void => {
  for (const l of unitSlots(ctx, foe(side))) fn(l);
};

export const EFFECTS: Readonly<Record<CardId, CardEffect>> = {
  // ---------- Ember: reckless burn, Scorch, the attunement trade ----------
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

  e14: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); scorchUnit(ctx, side, slot); } },
  e15: { summon: (ctx, s, l) => scorchUnit(ctx, foe(s), l) },
  e16: {
    canCast: hasAttune,
    cast: (ctx, s, t) => { attuneTrade(ctx, s); if (t) hit(ctx, t, 2); },
  },
  e17: { cast: (ctx, s, t) => { if (t) hit(ctx, t, 6); withSource(ctx, undefined, () => damageMage(ctx, s, 3)); } },
  e18: { turnEnd: (ctx, s, l) => scorchUnit(ctx, foe(s), l) },

  // ---------- Tide: attrition (poison), Reflect, ebb and flow ----------
  t1: { summon: (ctx, s) => drawFrom(ctx, s, 't1', 1) },
  t2: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      poisonUnit(ctx, side, slot, 1);
      damageUnit(ctx, side, slot, 1);
    },
  },
  t3: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); withdraw(ctx, side, slot); } },
  t4: { cast: (ctx, s) => drawFrom(ctx, s, 't4', 2) },
  t5: { summon: (ctx, s, l) => poisonUnit(ctx, foe(s), l, 2) },
  t7: {
    cast: ctx => {
      for (const side of ['p', 'e'] as const) for (const l of unitSlots(ctx, side)) withdraw(ctx, side, l);
    },
  },
  x_stillwaters: {
    cast: (ctx, s) => {
      eachEnemy(ctx, s, l => poisonUnit(ctx, foe(s), l, 1));
      cleanseAll(ctx, s);
      healMage(ctx, s, 4);
    },
  },
  t8: { summon: (ctx, s, l) => poisonUnit(ctx, foe(s), l, 1) },
  t9: {
    cast: (ctx, s, t) => {
      const { side, slot } = slotOf(t);
      damageUnit(ctx, side, slot, 2);
      drawFrom(ctx, s, 't9', 1);
    },
  },
  t10: { summon: (ctx, s) => { healMage(ctx, s, 2); cleanseAll(ctx, s); } },
  t11: { summon: (ctx, s) => drawFrom(ctx, s, 't11', 1) },
  x_geyser: {
    cast: (ctx, s, t) => {
      const { side, slot } = slotOf(t);
      if (isFlow(ctx.s)) poisonUnit(ctx, side, slot, 2);
      damageUnit(ctx, side, slot, 3);
      if (!isFlow(ctx.s)) drawFrom(ctx, s, 'x_geyser', 1);
    },
  },

  t12: { turnEnd: (ctx, s) => healMage(ctx, s, 1) },
  t14: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      const u = ctx.s[side].slots[slot];
      if (!u) return;
      if (!u.kw.includes('reflect')) u.kw.push('reflect');
      growUnit(ctx, side, slot, 0, 2);
    },
  },
  t15: { summon: (ctx, s, l) => { if (isFlow(ctx.s)) poisonUnit(ctx, foe(s), l, 2); else healMage(ctx, s, 3); } },
  t16: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      if (isFlow(ctx.s)) damageUnit(ctx, side, slot, 3);
      else poisonUnit(ctx, side, slot, 3);
    },
  },

  // ---------- Gale: hand control, retreat and replay, repositioning ----------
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
    cast: (ctx, s) => strikePhase(ctx, s, true, () => resolveDeaths(ctx)),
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
  g13: { cast: (ctx, s) => scry(ctx, s, 'g13') },
  g14: {
    cast: (ctx, s) => {
      const me = ctx.s[s];
      if (me.drawn.includes('g14')) { logLine(ctx, 'Second Wind has already drawn this turn.'); return; }
      const n = me.hand.length;
      me.deck.push(...me.hand);
      me.hand = [];
      shuffleInPlace(ctx.s, me.deck);
      drawFrom(ctx, s, 'g14', n + 1);
    },
  },
  g15: {
    ramp: true,
    cast: (ctx, s, t) => { const { side, slot } = slotOf(t); withdraw(ctx, side, slot); gainMana(ctx, s, 1); },
  },
  g16: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      const u = ctx.s[side].slots[slot];
      if (!u) return;
      if (pushUnit(ctx, side, slot)) damageUnit(ctx, side, ctx.s[side].slots.indexOf(u), 2);
      else damageUnit(ctx, side, slot, 4);
    },
  },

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

  // ---------- Stone: walls, ramp, growth ----------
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
  s13: { summon: (ctx, s) => gainAttune(ctx, s, 'stone') },
  s14: { cast: (ctx, s) => { gainAttune(ctx, s, 'stone'); healMage(ctx, s, 2); } },
  s15: { turnStart: (ctx, s, l) => growUnit(ctx, s, l, 1, 1) },
  s16: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      const u = ctx.s[side].slots[slot];
      if (!u) return;
      if (!u.kw.includes('ward')) u.kw.push('ward');
      growUnit(ctx, side, slot, 0, 3);
    },
  },
};

/** Species cards (Cycle 5). */
const seedlings = (ctx: Ctx, side: SideId): number[] => unitSlots(ctx, side).filter(i => ctx.s[side].slots[i]!.id === 'tok_seedling');
const emptySlots = (ctx: Ctx, side: SideId): number[] => ctx.s[side].slots.flatMap((u, i) => (u ? [] : [i]));

const SPECIES_EFFECTS: Record<CardId, CardEffect> = {
  // Drakes
  dr2: { summon: (ctx, s, l) => { if (ctx.s[foe(s)].slots[l]) { damageUnit(ctx, foe(s), l, 2); resolveDeaths(ctx); } } },
  dr4: {
    summon: (ctx, s) => {
      for (const i of unitSlots(ctx, foe(s))) damageUnit(ctx, foe(s), i, 1);
      damageMage(ctx, foe(s), 1);
      resolveDeaths(ctx);
    },
  },
  dr5: {
    canCast: (s, side) => s[side].hand.length < s.rules.handMax,
    cast: (ctx, s) => { for (let k = 0; k < 2 && ctx.s[s].hand.length < ctx.s.rules.handMax; k++) ctx.s[s].hand.push('dr1'); },
  },
  x_stormheart: { summon: (ctx, s, l) => { for (const i of unitSlots(ctx, s)) if (i !== l && speciesOf(ctx.s[s].slots[i]!) === 'drake') growUnit(ctx, s, i, 1, 1); } },
  x_skycrown: { cast: (ctx, s) => { for (const i of unitSlots(ctx, s)) if (ctx.s[s].slots[i]!.kw.includes('soar')) growUnit(ctx, s, i, 1, 1); drawFrom(ctx, s, 'x_skycrown', 1); } },
  // Verdant
  vd3: { summon: (ctx, s) => { for (const i of seedlings(ctx, s)) growUnit(ctx, s, i, 1, 1); } },
  vd5: { canCast: hasEmptySlot, cast: (ctx, s) => { for (const i of emptySlots(ctx, s).slice(0, 2)) summonToken(ctx, s, i, 'tok_seedling'); } },
  x_heartwood: { summon: (ctx, s, l) => { for (const i of [l - 1, l + 1]) if (inBoard(ctx, i)) summonToken(ctx, s, i, 'tok_seedling'); } },
  x_verdantcrown: { cast: (ctx, s) => { for (const i of seedlings(ctx, s)) growUnit(ctx, s, i, 2, 2); drawFrom(ctx, s, 'x_verdantcrown', 1); } },
  // Spirits
  sp3: { summon: (ctx, s) => drawFrom(ctx, s, 'sp3', 1) },
  sp4: { summon: (ctx, s) => { for (const i of unitSlots(ctx, foe(s))) damageUnit(ctx, foe(s), i, 1); resolveDeaths(ctx); } },
  sp5: {
    canCast: (s, side) => s[side].fallen.length > 0 && s[side].hand.length < s.rules.handMax,
    cast: (ctx, s) => {
      const id = ctx.s[s].fallen.pop();
      if (id) { ctx.s[s].hand.push(id); logLine(ctx, `${getCard(id).name} returns from beyond.`); }
    },
  },
  x_mistveil: {
    cast: (ctx, s, t) => {
      if (!t || t.kind !== 'slot') throw new Error('Mistveil needs an enemy unit');
      withdraw(ctx, t.side, t.slot);
      drawFrom(ctx, s, 'x_mistveil', 1);
    },
  },
  x_tidewraith: { summon: (ctx, s, l) => { if (ctx.s[foe(s)].slots[l]) withdraw(ctx, foe(s), l); } },
  // Ogres
  og2: { summon: (ctx, s, l) => freeze(ctx, foe(s), l) },
  og3: { summon: (ctx, s, l) => { if (ctx.s[foe(s)].slots[l]) damageUnit(ctx, foe(s), l, 2); resolveDeaths(ctx); } },
  og4: {
    cast: (ctx, s, t) => {
      if (!t || t.kind !== 'slot') throw new Error('Feast needs one of your units');
      kill(ctx, s, t.slot);
      resolveDeaths(ctx);
      drawFrom(ctx, s, 'og4', 2);
    },
  },
  x_rimeheart: { summon: (ctx, s, l) => { for (const i of [l - 1, l, l + 1]) if (ctx.s[foe(s)].slots[i]) freeze(ctx, foe(s), i); } },
  x_forgeheart: {
    cast: (ctx, s) => {
      for (const i of unitSlots(ctx, foe(s))) damageUnit(ctx, foe(s), i, 3);
      for (const i of unitSlots(ctx, s)) if (ctx.s[s].slots[i]?.kw.includes('hunger')) growUnit(ctx, s, i, 1, 1);
      resolveDeaths(ctx);
    },
  },
  dw3: { attune: (ctx, s, l) => growUnit(ctx, s, l, 1, 1) },
  dw4: { summon: (ctx, s, l) => { for (const i of unitSlots(ctx, s)) if (i !== l && speciesOf(ctx.s[s].slots[i]) === 'dwarf') growUnit(ctx, s, i, 1, 0); } },
  el3: {},
  el4: {
    summon: (ctx, s, l) => {
      const elves = unitSlots(ctx, s).filter(i => i !== l && speciesOf(ctx.s[s].slots[i]) === 'elf').length;
      if (elves > 0) drawFrom(ctx, s, 'el4', Math.min(ELF_HAND_CAP, elves));
    },
  },
  or3: {},
  or4: { summon: (ctx, s, l) => { for (const i of unitSlots(ctx, s)) { const u = ctx.s[s].slots[i]!; if (i !== l && speciesOf(u) === 'orc') u.sick = false; } } },
  bs4: { summon: (ctx, s, l) => { for (const i of [l - 1, l + 1]) if (inBoard(ctx, i) && speciesOf(ctx.s[s].slots[i]) === 'beast') growUnit(ctx, s, i, 1, 1); } },
  bs5: { summon: (ctx, s, l) => slowUnit(ctx, foe(s), l) },
  tf1: { summon: (ctx, s, l) => { if (isFlow(ctx.s)) poisonUnit(ctx, foe(s), l, 1); else growUnit(ctx, s, l, 0, 2); } },
  tf2: { summon: (ctx, s, l) => { if (isFlow(ctx.s)) freeze(ctx, foe(s), l); else drawFrom(ctx, s, 'tf2', 1); } },
  tf3: {
    turnEnd: (ctx, s) => {
      const slot = randomEnemySlot(ctx, s);
      if (slot === null) return;
      if (isFlow(ctx.s)) damageUnit(ctx, foe(s), slot, 2);
      else poisonUnit(ctx, foe(s), slot, 1);
    },
  },
  tf4: { turnStart: (ctx, s) => { if (isFlow(ctx.s)) healMage(ctx, s, 2); else gainMana(ctx, s, 1); } },
  w12: { cast: (ctx, s) => { for (const l of stackedSlots(ctx.s, foe(s))) damageUnit(ctx, foe(s), l, 2); } },
  e19: { cast: (ctx, s) => { for (const l of stackedSlots(ctx.s, foe(s), true)) damageUnit(ctx, foe(s), l, 3); } },
};

/** Nearest empty slot to `from` on a side (right first at equal distance), or -1. */
function nearestEmpty(ctx: Ctx, side: SideId, from: number): number {
  const slots = ctx.s[side].slots;
  for (let d = 1; d < slots.length; d++) for (const l of [from + d, from - d]) if (inBoard(ctx, l) && !slots[l]) return l;
  return -1;
}


/** School cards (Cycle 5). Costs are paid in play.ts; Holy heals here give no charge (holyCasting). */
const SCHOOL_EFFECTS: Record<CardId, CardEffect> = {
  // Artifice
  ar2: { complete: (ctx, s) => damageMage(ctx, foe(s), 3) },
  ar4: {
    canCast: (s, side) => s[side].slots.some(u => u?.build),
    cast: (ctx, s) => {
      for (const i of unitSlots(ctx, s)) if (ctx.s[s].slots[i]?.build) advanceBlueprint(ctx, s, i);
      drawFrom(ctx, s, 'ar4', 1);
    },
  },
  ar5: { complete: (ctx, s) => { for (const i of unitSlots(ctx, foe(s))) damageUnit(ctx, foe(s), i, 2); resolveDeaths(ctx); } },
  // Chrono
  ch1: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      const u = ctx.s[side].slots[slot];
      if (!u) return;
      healUnit(ctx, side, slot, u.maxHp - u.hp);
      cleanse(ctx, side, slot);
      u.frozen = 0;
      delete u.slow;
    },
  },
  ch2: { cast: (ctx, s) => gainMana(ctx, s, 2) },
  ch3: { cast: (ctx, s) => drawFrom(ctx, s, 'ch3', 2) },
  ch4: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); freeze(ctx, side, slot); slowUnit(ctx, side, slot); } },
  ch5: { cast: (ctx, s) => strikePhase(ctx, s, true, () => resolveDeaths(ctx)) },
  su2: {
    canCast: hasEmptySlot,
    cast: (ctx, s, t) => {
      const { slot } = slotOf(t);
      const u = ctx.s[s].slots[slot];
      const to = nearestEmpty(ctx, s, slot);
      if (u && to >= 0) summonToken(ctx, s, to, u.id);
    },
  },
  su3: {
    cast: (ctx, s) => {
      let n = 0;
      for (let l = 0; l < ctx.s.rules.slots && n < 2; l++) if (summonToken(ctx, s, l, 'tok_wisp')) n++;
    },
  },
  su5: { cast: (ctx, s) => drawFrom(ctx, s, 'su5', 1) },
  sh1: { cast: (ctx, _s, t) => { if (t) hit(ctx, t, 4); } },
  sh2: {
    cast: (ctx, _s, t) => {
      const { side, slot } = slotOf(t);
      const u = ctx.s[side].slots[slot];
      if (u) u.atk = Math.max(0, u.atk - 2);
    },
  },
  sh3: { cast: (ctx, s, t) => { const { slot } = slotOf(t); summonToken(ctx, s, slot, 'tok_risen'); } },
  sh4: { cast: (ctx, s) => drawFrom(ctx, s, 'sh4', 2) },
  sh5: { turnEnd: (ctx, s) => { damageMage(ctx, foe(s), 1); healMage(ctx, s, 1); } },
  ho1: { cast: (ctx, s) => healMage(ctx, s, 3) },
  ho2: { cast: (ctx, _s, t) => { const { side, slot } = slotOf(t); shieldUnit(ctx, side, slot); } },
  ho3: { cast: (ctx, s) => { healMage(ctx, s, 4); for (const l of unitSlots(ctx, s)) healUnit(ctx, s, l, 2); } },
  ho4: { summon: (ctx, s, l) => { for (const i of [l - 1, l + 1]) if (inBoard(ctx, i)) shieldUnit(ctx, s, i); } },
  ho5: {
    canCast: (s, side) => s[side].fallen.length > 0,
    cast: (ctx, s, t) => {
      const { slot } = slotOf(t);
      const id = ctx.s[s].fallen.pop();
      if (id) summonToken(ctx, s, slot, id);
    },
  },
};

const baseOf = (id: CardId): CardId => (id.endsWith('_echo') ? id.slice(0, -5) : id);
/** A card's behaviour (an Echo card behaves like its original). */
export const effectOf = (id: CardId): CardEffect => {
  const b = baseOf(id);
  return EFFECTS[b] ?? SPECIES_EFFECTS[b] ?? SCHOOL_EFFECTS[b] ?? {};
};

/** Every card id with behaviour (for checks). */
export const EFFECT_IDS: readonly CardId[] = [...Object.keys(EFFECTS), ...Object.keys(SPECIES_EFFECTS), ...Object.keys(SCHOOL_EFFECTS)];

/**
 * Runs queued Death effects in the order the units died (a spell hitting several units queues them
 * left to right, your side first), until the queue is empty. Deaths caused by a Death effect join
 * the back of the queue. Effects pick their targets when they run, so a target that is already gone
 * is skipped or never chosen. Stops once a mage has fallen.
 */
/** Hunger (Ogres): every living Hunger unit, on either side, grows +1/+1 for a death. */
function feedHunger(ctx: Ctx): void {
  for (const side of ['p', 'e'] as const) {
    ctx.s[side].slots.forEach((u, slot) => { if (u?.kw.includes('hunger')) growUnit(ctx, side, slot, 1, 1); });
  }
}

export function resolveDeaths(ctx: Ctx): void {
  const queue = ctx.deaths;
  while (queue && queue.length > 0) {
    const d = queue.shift()!;
    if (ctx.s.p.life <= 0 || ctx.s.e.life <= 0) { queue.length = 0; return; }
    feedHunger(ctx);
    // Seed (Verdant): a Seedling grows in the fallen unit's slot
    if (getCard(d.id).kw.includes('seed')) summonToken(ctx, d.side, d.slot, 'tok_seedling');
    withSource(ctx, { side: d.side }, () => effectOf(d.id).death?.(ctx, d.side, d.slot));
  }
}
