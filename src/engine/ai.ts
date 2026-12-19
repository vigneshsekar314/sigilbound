// The rivals' minds: score a position after the coming strikes, then pick the best single play
// (greedy one-card lookahead, two for mana cards like Kindle), plus when to Attune.
// Simulations run in a context without snapshots or log (the fast path).
import { cardCost } from './cost';
import { canPay } from './school';
import { getCard } from '../data/catalog';
import { castIntent } from './boss';
import { strikePhase } from './combat';
import { effectOf } from './effects';
import { attuneCard, cardTargets, playCard } from './play';
import { cloneState, foe, rngStep, simCtx } from './state';
import { wantsRedraw } from './turn';
import { hastenActions } from './actions';
import type { Action, AiProfile, CardId, DuelState, SideId, SideState, Target, Unit } from './types';

type Weights = AiProfile['weights'];
const WIN = 1e4;

const lifeVal = (h: number): number => h + Math.max(0, 12 - h) * 0.7;

/** Life a unit is expected to lose to Scorch and poison over its next two turns. */
const statusLoss = (u: Unit): number => {
  const scorch = u.scorch ? u.scorch + Math.min(5, u.scorch + 1) : 0;
  return Math.min(u.hp, scorch + 2 * (u.poison ?? 0));
};

const unitVal = (u: Unit): number =>
  0.6 + u.atk * 1.1 + u.hp * 0.55
  + (u.kw.includes('soar') ? u.atk * 0.5 : 0) + (u.kw.includes('ward') ? 1.2 : 0)
  + (u.kw.includes('regen') ? 1 : 0) + (u.kw.includes('pierce') ? 0.6 : 0)
  + (u.kw.includes('reflect') ? 1 : 0)
  - (u.frozen ? u.atk * 0.5 : 0) - (u.slow ? Math.min(u.atk, u.slow) * 0.4 : 0)
  - statusLoss(u) * 0.5 - (statusLoss(u) >= u.hp ? 0.6 + u.atk * 0.8 : 0);

const shieldCount = (side: SideState): number => side.slots.filter(u => u?.shield).length;

const boardVal = (side: SideState): number => side.slots.reduce((a, u) => a + (u ? unitVal(u) : 0), 0);

const attuneTotal = (side: SideState): number => Object.values(side.attune).reduce((a, n) => a + n, 0);

function scoreState(s: DuelState, me: SideId, w: Weights): number {
  const a = s[me], b = s[foe(me)];
  if (b.life <= 0) return WIN;
  if (a.life <= 0) return -WIN;
  return w.life * lifeVal(a.life) - w.face * lifeVal(b.life) + w.board * (boardVal(a) - boardVal(b))
    + w.hand * (a.hand.length - b.hand.length * 0.6)
    + 0.3 * (attuneTotal(a) - attuneTotal(b)) + 0.4 * (a.maxMana - b.maxMana)
    + 0.25 * (a.charge - b.charge) + (shieldCount(a) - shieldCount(b)) * 0.8;
}

/** Scores a position as it will stand after my strikes, a boss's telegraphed spell, and then the reply strikes. */
export function evaluate(state: DuelState, me: SideId, w: Weights): number {
  const ctx = simCtx(cloneState(state)), o = foe(me);
  strikePhase(ctx, me);
  if (ctx.s[o].life <= 0) return ctx.s[me].life <= 0 ? 0 : WIN;
  castIntent(ctx, o);   // a boss's announced spell lands before its units strike
  if (ctx.s[me].life <= 0) return -WIN;
  for (const u of ctx.s[o].slots) if (u) u.sick = false;
  strikePhase(ctx, o);
  return scoreState(ctx.s, me, w);
}

interface Move { handIndex: number; target: Target | null; sc: number }

/** Plays worth making now, best first. Each distinct card is tried once, with every target. */
export function aiMoves(state: DuelState, depth = 0): Move[] {
  const side = state.turn, me = state[side], w = state.ai.weights;
  const base = evaluate(state, side, w), moves: Move[] = [], seen = new Set<CardId>();
  me.hand.forEach((id, handIndex) => {
    if (seen.has(id)) return;
    seen.add(id);
    const ramp = effectOf(id).ramp === true;
    if (!canPay(state, side, id, cardCost(state, side, id)) || (depth > 0 && ramp)) return;
    for (const target of cardTargets(state, side, id)) {
      const ctx = simCtx(cloneState(state));
      playCard(ctx, side, handIndex, target);
      let sc: number;
      if (ctx.s[foe(side)].life <= 0 && ctx.s[side].life > 0) sc = WIN;
      else if (ramp && depth === 0) sc = aiMoves(ctx.s, 1)[0]?.sc ?? -1e9;
      else sc = evaluate(ctx.s, side, w);
      moves.push({ handIndex, target, sc });
    }
  });
  return moves.filter(m => m.sc > base + 0.25).sort((a, b) => b.sc - a.sc);
}

// ---------- Attune ----------
/** How much the AI wants to keep a card (lower = attune it first). */
function keepValue(state: DuelState, side: SideId, handIndex: number): number {
  const me = state[side], id = me.hand[handIndex]!, d = getCard(id);
  const turnsAway = Math.max(0, d.cost - (me.maxMana + 1));
  let v = 1 + d.cost * 0.3 - turnsAway * 0.8;
  if (me.hand.some((other, j) => j !== handIndex && other === id)) v -= 0.5;
  if (d.scale) v += 0.5;
  // Attuning feeds this element's power: worth more when other cards in hand scale with it.
  const scalers = me.hand.filter((other, j) => j !== handIndex && getCard(other).scale && getCard(other).el === d.el).length;
  v -= 0.8 * scalers;
  return v;
}

function leastUseful(state: DuelState, side: SideId): number {
  let best = 0, bestV = Infinity;
  state[side].hand.forEach((_, i) => {
    const v = keepValue(state, side, i);
    if (v < bestV) { bestV = v; best = i; }
  });
  return best;
}

function canAttuneNow(state: DuelState, side: SideId): boolean {
  return state.phase === 'main' && state.rules.attunesPerTurn > 0 && !state[side].attunedThisTurn && state[side].hand.length > 0;
}

function attuneChoice(state: DuelState, moves: Move[]): number | null {
  const side = state.turn, me = state[side];
  if (!canAttuneNow(state, side)) return null;
  const idx = leastUseful(state, side);
  // Cards would burn soon: attune now.
  if (me.hand.length >= state.rules.handMax - 1) return idx;
  // The extra mana enables a clearly better play.
  const ctx = simCtx(cloneState(state));
  attuneCard(ctx, side, idx);
  const after = aiMoves(ctx.s)[0]?.sc;
  const now = moves[0]?.sc ?? evaluate(state, side, state.ai.weights);
  if (after !== undefined && after > now + 0.75) return idx;
  // Nothing good to play: invest in mana if the hand is deep or holds far-off cards.
  if (moves.length === 0 && me.maxMana < state.rules.manaCap) {
    const far = me.hand.some(id => getCard(id).cost > me.maxMana + 2);
    if (me.hand.length >= 4 || far) return idx;
  }
  return null;
}

/** A deterministic coin from the state (the AI must not advance the rng: it only returns an action). */
function coin(state: DuelState): number {
  const me = state[state.turn];
  const mix = Math.imul(state.round * 31 + me.hand.length * 7 + me.mana * 3 + state.nextUid, 0x9e3779b1);
  return rngStep((state.rngState ^ mix) >>> 0).value;
}

/** A better aim for one of the side's Volley units, if any (judged by the position after strikes). */
export function aimChoice(state: DuelState): Action | null {
  const side = state.turn, w = state.ai.weights, o = foe(side);
  const base = evaluate(state, side, w);
  let best: { slot: number; target: number; sc: number } | null = null;
  state[side].slots.forEach((u, slot) => {
    if (!u?.kw.includes('volley')) return;
    state[o].slots.forEach((v, target) => {
      if (!v || u.aim === target) return;
      const trial = cloneState(state);
      trial[side].slots[slot]!.aim = target;
      const sc = evaluate(trial, side, w);
      if (sc > base + 0.05 && (!best || sc > best.sc)) best = { slot, target, sc };
    });
  });
  const b = best as { slot: number; target: number; sc: number } | null;
  return b ? { type: 'aim', slot: b.slot, target: b.target } : null;
}

/** Artifice: spend leftover mana building the blueprint closest to complete. */
function hastenChoice(state: DuelState): Action | null {
  const options = hastenActions(state, state.turn) as { type: 'hasten'; slot: number }[];
  if (!options.length) return null;
  const me = state[state.turn].slots;
  return [...options].sort((a, b) => (me[a.slot]!.build! - me[b.slot]!.build!) || a.slot - b.slot)[0]!;
}

export function chooseAiAction(state: DuelState): Action {
  if (state.phase === 'mulligan') return { type: 'mulligan', redraw: wantsRedraw(state.p.hand) };
  if (state.phase === 'over') throw new Error('The duel is over');
  const moves = aiMoves(state);
  const attune = attuneChoice(state, moves);
  if (attune !== null) return { type: 'attune', handIndex: attune };
  const first = moves[0];
  if (!first) return aimChoice(state) ?? hastenChoice(state) ?? { type: 'endTurn' };
  const m = moves.length > 1 && coin(state) > state.ai.skill ? moves[1]! : first;
  return { type: 'play', handIndex: m.handIndex, target: m.target };
}
