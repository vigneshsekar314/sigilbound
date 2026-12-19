// Bosses: life-threshold phases and turn-ahead telegraphed spells.
//
// At the end of each of its turns a boss announces (telegraphs) the spell it will cast at the start
// of its next turn, choosing from its current phase's rotation. The player sees exactly what the
// spell does and where, and has one turn to answer: move or withdraw the threatened unit, shield it,
// fill the lane, or race. A spell is cast at the start of the boss's turn, after statuses, before
// its draw, whatever stands in the lane by then. Phases change once, when the boss's life first
// drops to the threshold (checked after every action); a phase may apply a lasting effect.
import { getCard } from '../data/catalog';
import { damageMage, damageUnit, freeze, healMage, kill, slowUnit, withdraw } from './primitives';
import { summonToken } from './play';
import { emit, foe, logLine, who, withSource, type Ctx } from './state';
import type { BossSpell, DuelState, SideId, Telegraph } from './types';

export interface BossPhase {
  /** Entered when the boss's life is at or below this fraction of its max life (the first phase: 1). */
  atOrBelow: number;
  line: string;
  /** Telegraphed spells, in rotation. A spell with no valid lane is skipped. */
  rotation: BossSpell[];
  /** Announce on every n-th own turn (1: every turn). */
  every: number;
  /** A lasting effect on entering the phase. */
  enter?: (ctx: Ctx, side: SideId) => void;
}

export interface BossDef { id: string; phases: BossPhase[] }

export const SPELL_NUMBERS = { tidalCrash: 3, undertow: 4, stillPrayer: 3, emberRain: 1, devour: 3, drown: 4, stormbreath: 2, rally: 1 } as const;
export const SPELL_NAME: Record<BossSpell, string> = { tidalCrash: 'Tidal Crash', undertow: 'Undertow', stillPrayer: 'Still Prayer', emberRain: 'Ember Rain', devour: 'Devour', squall: 'Squall', drown: 'Drown', entangle: 'Entangle', overgrow: 'Overgrow', stormbreath: 'Stormbreath', rally: 'Rally' };

export const BOSSES: Record<string, BossDef> = {
  morrow: {
    id: 'morrow',
    phases: [
      { atOrBelow: 1, line: 'The tide is still. Let us begin.', rotation: ['tidalCrash'], every: 2 },
      {
        atOrBelow: 0.5, line: 'The Still Tide rises! It will not wait for you now.', rotation: ['undertow', 'stillPrayer', 'tidalCrash'], every: 1,
      },
    ],
  },
  forgemother: {
    id: 'forgemother',
    phases: [
      { atOrBelow: 1, line: 'Come closer. The forge is hungry.', rotation: ['emberRain'], every: 2 },
      { atOrBelow: 0.5, line: 'Enough! I will eat your little army whole.', rotation: ['devour', 'emberRain'], every: 1 },
    ],
  },
  archon: {
    id: 'archon',
    phases: [
      { atOrBelow: 1, line: 'EVERY SIGIL YOU LIT FEEDS ME. COME, SPARK.', rotation: ['tidalCrash', 'emberRain'], every: 2 },
      { atOrBelow: 0.66, line: 'I HAVE TASTED THE TIDE AND THE FORGE. TASTE THEM BACK.', rotation: ['squall', 'devour', 'emberRain'], every: 1 },
      { atOrBelow: 0.33, line: 'THE HOLLOW OPENS. ALL THINGS RETURN.', rotation: ['drown', 'rally', 'stormbreath', 'entangle'], every: 1 },
    ],
  },
  vharra: {
    id: 'vharra',
    phases: [
      { atOrBelow: 1, line: 'You climbed all this way to fall? How thoughtful.', rotation: ['stormbreath'], every: 2 },
      { atOrBelow: 0.5, line: 'Fly, my brood! Fly and burn!', rotation: ['rally', 'stormbreath'], every: 1 },
    ],
  },
  rootking: {
    id: 'rootking',
    phases: [
      { atOrBelow: 1, line: 'Roots run deep here. Deeper than you.', rotation: ['entangle'], every: 2 },
      { atOrBelow: 0.5, line: 'The grove wakes! Grow, my children, grow!', rotation: ['overgrow', 'entangle'], every: 1 },
    ],
  },
  cantor: {
    id: 'cantor',
    phases: [
      { atOrBelow: 1, line: 'Sing with me. The sea remembers every voice.', rotation: ['squall'], every: 2 },
      { atOrBelow: 0.5, line: 'Then drown in the chorus!', rotation: ['drown', 'squall'], every: 1 },
    ],
  },
};

export const bossDef = (id: string): BossDef => {
  const def = BOSSES[id];
  if (!def) throw new Error(`Unknown boss: ${id}`);
  return def;
};

/** What a telegraph tells the player, in full. */
export function telegraphText(t: Telegraph): string {
  const lane = t.lane === null ? '' : `lane ${t.lane + 1}`;
  switch (t.spell) {
    case 'tidalCrash': return `Tidal Crash: ${SPELL_NUMBERS.tidalCrash} damage to whichever of your units stands in ${lane}.`;
    case 'undertow': return `Undertow: if your ${lane} is empty, you take ${SPELL_NUMBERS.undertow} damage.`;
    case 'stillPrayer': return `Still Prayer: heals ${SPELL_NUMBERS.stillPrayer} life.`;
    case 'emberRain': return `Ember Rain: ${SPELL_NUMBERS.emberRain} damage to each of your units.`;
    case 'devour': return `Devour: destroys your unit in ${lane} if it has ${SPELL_NUMBERS.devour} life or less, and heals the boss by its attack.`;
    case 'squall': return `Squall: blows whichever of your units stands in ${lane} back to your hand.`;
    case 'stormbreath': return `Stormbreath: ${SPELL_NUMBERS.stormbreath} damage to each of your units in lanes ${t.lane === null ? '' : `${Math.max(1, t.lane)}–${Math.min(6, t.lane + 2)}`}.`;
    case 'rally': return `Rally: each of the boss's units gains +${SPELL_NUMBERS.rally} attack for good.`;
    case 'entangle': return `Entangle: whichever of your units stands in ${lane} is frozen and Slowed.`;
    case 'overgrow': return 'Overgrow: a Seedling grows in each of the boss\'s empty slots.';
    case 'drown': return `Drown: you take 1 damage for each of your empty slots (max ${SPELL_NUMBERS.drown}).`;
  }
}

/** The lane a spell would target now, or undefined if it has no valid target (then it is skipped). */
function laneFor(s: DuelState, side: SideId, spell: BossSpell): number | null | undefined {
  const mine = s[side].slots, theirs = s[foe(side)].slots;
  if (spell === 'stillPrayer') return null;
  if (spell === 'drown') return theirs.some(u => !u) ? null : undefined;
  if (spell === 'overgrow') return mine.some(u => !u) ? null : undefined;
  if (spell === 'rally') return mine.some(Boolean) ? null : undefined;
  if (spell === 'stormbreath') {
    // the lane whose three-lane span holds the most of the player's units (leftmost on ties)
    let best: number | undefined, most = 0;
    theirs.forEach((_, slot) => {
      const n = [slot - 1, slot, slot + 1].filter(l => theirs[l]).length;
      if (n > most) { best = slot; most = n; }
    });
    return best;
  }
  if (spell === 'emberRain') return theirs.some(Boolean) ? null : undefined;
  if (spell === 'devour') {
    // the weakest unit it could eat now (lowest life, leftmost)
    let best: number | undefined, low = Infinity;
    theirs.forEach((u, slot) => { if (u && u.hp <= SPELL_NUMBERS.devour && u.hp < low) { best = slot; low = u.hp; } });
    return best;
  }
  if (spell === 'tidalCrash' || spell === 'squall' || spell === 'entangle') {
    // the player's strongest unit (attack + life), leftmost on ties
    let best: number | undefined, score = -1;
    theirs.forEach((u, slot) => { if (u && u.atk + u.hp > score) { best = slot; score = u.atk + u.hp; } });
    return best;
  }
  // undertow: an empty player lane, preferring one facing the boss's strongest unit
  const empty = theirs.flatMap((u, slot) => (u ? [] : [slot]));
  if (!empty.length) return undefined;
  return [...empty].sort((a, b) => ((mine[b]?.atk ?? 0) - (mine[a]?.atk ?? 0)) || a - b)[0];
}

/** End of the boss's turn: announce the next spell from the current phase's rotation. */
export function announce(ctx: Ctx, side: SideId): void {
  const boss = ctx.s.boss;
  if (!boss || side !== 'e') return;
  const { rotation, every } = bossDef(boss.id).phases[boss.phase]!;
  boss.intent = null;
  if (ctx.s.round % every !== 0) return;   // resting this turn
  for (let i = 0; i < rotation.length; i++) {
    const spell = rotation[(boss.cast + i) % rotation.length]!;
    const lane = laneFor(ctx.s, side, spell);
    if (lane === undefined) continue;
    boss.cast += i + 1;
    boss.intent = { spell, lane };
    logLine(ctx, `${who(ctx.s, side)} gathers power. Next turn: ${telegraphText(boss.intent)}`);
    emit(ctx, { type: 'telegraph', side, intent: { ...boss.intent } });
    return;
  }
  boss.intent = null;
}

/** Start of the boss's turn: cast the announced spell on whatever stands there now. */
export function castIntent(ctx: Ctx, side: SideId): void {
  const boss = ctx.s.boss;
  if (!boss?.intent || side !== 'e') return;
  const intent = boss.intent, o = foe(side);
  boss.intent = null;
  logLine(ctx, `${who(ctx.s, side)} casts ${SPELL_NAME[intent.spell]}.`);
  emit(ctx, { type: 'bossSpell', side, intent: { ...intent } });
  withSource(ctx, { side }, () => {
    if (intent.spell === 'stillPrayer') healMage(ctx, side, SPELL_NUMBERS.stillPrayer);
    else if (intent.spell === 'emberRain') {
      ctx.s[o].slots.forEach((u, slot) => { if (u) damageUnit(ctx, o, slot, SPELL_NUMBERS.emberRain); });
    } else if (intent.spell === 'devour' && intent.lane !== null) {
      const u = ctx.s[o].slots[intent.lane];
      if (u && u.hp <= SPELL_NUMBERS.devour) {
        kill(ctx, o, intent.lane);
        healMage(ctx, side, u.atk);
      } else logLine(ctx, u ? `${getCard(u.id).name} is too big to devour.` : 'Nothing left to devour.');
    }
    else if (intent.spell === 'squall' && intent.lane !== null) {
      if (ctx.s[o].slots[intent.lane]) withdraw(ctx, o, intent.lane);
      else logLine(ctx, 'The squall howls through an empty lane.');
    } else if (intent.spell === 'stormbreath' && intent.lane !== null) {
      for (const l of [intent.lane - 1, intent.lane, intent.lane + 1]) if (ctx.s[o].slots[l]) damageUnit(ctx, o, l, SPELL_NUMBERS.stormbreath);
    } else if (intent.spell === 'rally') {
      ctx.s[side].slots.forEach(u => { if (u) u.atk += SPELL_NUMBERS.rally; });
    } else if (intent.spell === 'entangle' && intent.lane !== null) {
      if (ctx.s[o].slots[intent.lane]) { freeze(ctx, o, intent.lane); slowUnit(ctx, o, intent.lane); }
      else logLine(ctx, 'Roots close on an empty lane.');
    } else if (intent.spell === 'overgrow') {
      ctx.s[side].slots.forEach((u, slot) => { if (!u) summonToken(ctx, side, slot, 'tok_seedling'); });
    } else if (intent.spell === 'drown') {
      const empty = ctx.s[o].slots.filter(u => !u).length;
      if (empty) damageMage(ctx, o, Math.min(SPELL_NUMBERS.drown, empty));
    }
    else if (intent.spell === 'tidalCrash' && intent.lane !== null) {
      const u = ctx.s[o].slots[intent.lane];
      if (u) damageUnit(ctx, o, intent.lane, SPELL_NUMBERS.tidalCrash);
      else logLine(ctx, `The wave crashes on an empty lane.`);
    } else if (intent.spell === 'undertow' && intent.lane !== null) {
      if (!ctx.s[o].slots[intent.lane]) damageMage(ctx, o, SPELL_NUMBERS.undertow);
      else logLine(ctx, `${getCard(ctx.s[o].slots[intent.lane]!.id).name} holds the lane against the Undertow.`);
    }
  });
}

/** Enters any phase whose threshold the boss's life has reached (one at a time, in order). */
export function checkPhase(ctx: Ctx): void {
  const boss = ctx.s.boss;
  if (!boss) return;
  const me = ctx.s.e, phases = bossDef(boss.id).phases;
  while (boss.phase + 1 < phases.length && me.life > 0 && me.life <= me.maxLife * phases[boss.phase + 1]!.atOrBelow) {
    boss.phase += 1;
    const phase = phases[boss.phase]!;
    phase.enter?.(ctx, 'e');
    logLine(ctx, `${who(ctx.s, 'e')}: “${phase.line}”`);
    emit(ctx, { type: 'bossPhase', side: 'e', phase: boss.phase });
  }
}
