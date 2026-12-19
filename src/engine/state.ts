// Duel state plumbing: the working context (events, snapshots, log), cloning and the duel rng.
import type { DuelEvent, DuelState, DuelStep, Element, SideId, SideState, Unit } from './types';

/**
 * The working context every rules function receives. `steps` collects one snapshot per event
 * (null in simulations, the AI's fast path); `log` says whether log lines are written.
 */
export interface Ctx {
  s: DuelState;
  steps: DuelStep[] | null;
  log: boolean;
  /** Units that died and whose Death effects have not run yet (FIFO). */
  deaths?: { side: SideId; slot: number; id: string }[];
  /** Who is dealing damage right now (a striking or triggering unit, or a side's spell), for Reflect. */
  source?: { side: SideId; slot?: number };
  /** The side whose Holy card is resolving: its own heals give no charge (so Holy cards can't refill themselves). */
  holyCasting?: SideId;
}

/** Runs fn with `source` as the damage source, then restores the previous one. */
export function withSource(ctx: Ctx, source: Ctx['source'], fn: () => void): void {
  const prev = ctx.source;
  ctx.source = source;
  try { fn(); } finally { ctx.source = prev; }
}

/** Ebb and flow (Tide): odd rounds flow, even rounds ebb. Both sides share the round's phase. */
export const isFlow = (s: DuelState): boolean => s.round % 2 === 1;

export const LOG_MAX = 40;

export const foe = (side: SideId): SideId => (side === 'p' ? 'e' : 'p');

/** A context for live play: snapshots and log. */
export const liveCtx = (s: DuelState): Ctx => ({ s, steps: [], log: true });
/** A context for AI simulations: no snapshots, no log. */
export const simCtx = (s: DuelState): Ctx => ({ s, steps: null, log: false });

export function emit(ctx: Ctx, event: DuelEvent): void {
  if (ctx.steps) ctx.steps.push({ event, state: cloneState(ctx.s) });
}

export function logLine(ctx: Ctx, text: string): void {
  if (!ctx.log) return;
  const log = ctx.s.log;
  log.push(text);
  if (log.length > LOG_MAX) log.splice(0, log.length - LOG_MAX);
}

// ---------- names for log lines ----------
/** "You" / "Pip". */
export const who = (s: DuelState, side: SideId): string => s.names[side];
/** True for the side written as "you" (the player, except in hotseat, where both sides have names). */
const isYou = (s: DuelState, side: SideId): boolean => side === 'p' && !s.hotseat;
/** "You summon" / "Pip summons". */
export const verb = (s: DuelState, side: SideId, v: string): string => `${who(s, side)} ${isYou(s, side) ? v : `${v}s`}`;
/** "Your" / "Pip's". */
export const whose = (s: DuelState, side: SideId): string => (isYou(s, side) ? 'Your' : `${who(s, side)}'s`);
/** "you" / "Pip" as an object. */
export const whom = (s: DuelState, side: SideId): string => (isYou(s, side) ? 'you' : who(s, side));

// ---------- cloning (plain data, hand-written for speed: the AI clones a lot) ----------
const cloneUnit = (u: Unit | null): Unit | null => (u ? { ...u, kw: [...u.kw] } : null);

function cloneSide(side: SideState): SideState {
  return {
    ...side,
    deck: [...side.deck],
    hand: [...side.hand],
    slots: side.slots.map(cloneUnit),
    attune: { ...side.attune },
    drawn: [...side.drawn],
    fallen: [...side.fallen],
  };
}

export function cloneState(s: DuelState): DuelState {
  return {
    ...s,
    rules: { ...s.rules },
    p: cloneSide(s.p),
    e: cloneSide(s.e),
    names: { ...s.names },
    ai: { skill: s.ai.skill, weights: { ...s.ai.weights } },
    modifiers: {
      p: cloneModifiers(s.modifiers.p),
      e: cloneModifiers(s.modifiers.e),
    },
    mulligan: { ...s.mulligan },
    log: [...s.log],
    ...(s.boss ? { boss: { ...s.boss, intent: s.boss.intent && { ...s.boss.intent } } } : {}),
  };
}

function cloneModifiers(m: DuelState['modifiers']['p']): DuelState['modifiers']['p'] {
  const out = { ...m };
  if (m.startingUnits) out.startingUnits = m.startingUnits.map(u => ({ ...u }));
  if (m.startingAttune) out.startingAttune = { ...m.startingAttune };
  return out;
}

export const emptyAttune = (): Record<Element, number> => ({ ember: 0, tide: 0, gale: 0, stone: 0, frost: 0, storm: 0 });

// ---------- the duel rng: mulberry32 as a pure step on DuelState.rngState ----------
/** One mulberry32 step: the next internal state and the value in [0, 1). */
export function rngStep(state: number): { next: number; value: number } {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(next ^ (next >>> 15), next | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { next, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

/** Draws a number in [0, 1) from the duel rng and advances it in the (working) state. */
export function random(s: DuelState): number {
  const { next, value } = rngStep(s.rngState);
  s.rngState = next;
  return value;
}

/** Fisher-Yates shuffle in place with the duel rng. */
export function shuffleInPlace<T>(s: DuelState, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items;
}
