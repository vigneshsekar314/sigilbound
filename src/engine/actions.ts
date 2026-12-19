// The duel lifecycle: creating a duel, validating and applying actions, listing legal actions.
import { getCard } from '../data/catalog';
import { cardCost } from './cost';
import { HASTEN_COST, canPay, schoolOfDeck } from './school';
import { DEFAULT_RULES } from './config';
import { aimUnit, cardTargets, attuneCard, hastenBlueprint, makeUnit, playCard, sameTarget } from './play';
import { cloneState, emptyAttune, liveCtx, logLine, shuffleInPlace, type Ctx } from './state';
import { checkEnd, endTurn, mulligan, startTurn, wantsRedraw } from './turn';
import { drawCards } from './primitives';
import { bossDef } from './boss';
import type {
  Action, ActionResult, DuelistSetup, DuelSetup, DuelState, Element, RuleConfig, SideId, SideModifiers, SideState, Target,
} from './types';

function newSide(rules: RuleConfig, who: DuelistSetup): SideState {
  const life = who.life ?? rules.startingLife;
  const side: SideState = {
    life, maxLife: life, mana: 0, maxMana: 0, deck: [...who.deck], hand: [],
    slots: Array.from({ length: rules.slots }, () => null),
    attune: emptyAttune(), attunedThisTurn: false, fatigue: 0, firstUnitPlayed: false, discount: 0, drawn: [], overload: 0,
    charge: 0, fallen: [],
  };
  const school = who.school ?? schoolOfDeck(who.deck);
  if (school) side.school = school;
  return side;
}

function applyModifiers(s: DuelState, side: SideId): void {
  const m = s.modifiers[side], me = s[side];
  if (m.startingMaxMana) me.maxMana = Math.min(s.rules.manaCap, me.maxMana + m.startingMaxMana);
  for (const { slot, card } of m.startingUnits ?? []) {
    if (slot < 0 || slot >= s.rules.slots) continue;
    me.slots[slot] = { ...makeUnit(s, side, card), sick: false };
  }
  for (const [el, n] of Object.entries(m.startingAttune ?? {})) me.attune[el as Element] += n ?? 0;
}

/** The opening state, in phase 'mulligan' with the player to decide. */
export function createDuel(setup: DuelSetup): DuelState {
  const rules: RuleConfig = { ...DEFAULT_RULES, ...setup.rules };
  for (const id of [...setup.player.deck, ...setup.rival.deck]) getCard(id);   // fail fast on unknown ids
  const s: DuelState = {
    v: 2,
    rules,
    rngState: setup.seed >>> 0,
    phase: 'mulligan',
    turn: 'p',
    round: 0,
    nextUid: 1,
    p: newSide(rules, setup.player),
    e: newSide(rules, setup.rival),
    names: { p: setup.hotseat ? setup.player.name : 'You', e: setup.rival.short },
    rivalId: setup.rival.id,
    ai: { skill: setup.rival.ai.skill, weights: { ...setup.rival.ai.weights } },
    modifiers: { p: copyMods(setup.player.modifiers), e: copyMods(setup.rival.modifiers) },
    mulligan: { p: false, e: false },
    winner: null,
    log: [],
  };
  if (setup.context !== undefined) s.context = setup.context;
  if (setup.terrain) {
    if (setup.terrain.length !== rules.slots) throw new Error(`Terrain needs ${rules.slots} entries`);
    s.terrain = [...setup.terrain];
  }
  if (setup.rival.boss) {
    bossDef(setup.rival.boss);   // fail fast on unknown bosses
    s.boss = { id: setup.rival.boss, phase: 0, intent: null, cast: 0 };
  }
  const ctx: Ctx = { s, steps: null, log: true };
  logLine(ctx, `The duel with ${setup.rival.name} begins.`);
  shuffleInPlace(s, s.p.deck);
  shuffleInPlace(s, s.e.deck);
  applyModifiers(s, 'p');
  applyModifiers(s, 'e');
  drawCards(ctx, 'p', rules.startHandFirst + (s.modifiers.p.extraStartingCards ?? 0));
  drawCards(ctx, 'e', rules.startHandSecond + (s.modifiers.e.extraStartingCards ?? 0));
  if (setup.hotseat) s.hotseat = true;
  else mulligan(ctx, 'e', wantsRedraw(s.e.hand));
  return s;
}

function copyMods(m: SideModifiers | undefined): SideModifiers {
  if (!m) return {};
  const out: SideModifiers = { ...m };
  if (m.startingUnits) out.startingUnits = m.startingUnits.map(u => ({ ...u }));
  if (m.startingAttune) out.startingAttune = { ...m.startingAttune };
  return out;
}

/** Who decides on an opening hand now: the first player, then (hotseat) the second. */
export const mulliganSide = (s: DuelState): SideId => (s.mulligan.p ? 'e' : 'p');

// ---------- legality ----------
const inMain = (s: DuelState, side: SideId): boolean => s.phase === 'main' && s.turn === side;

export function targetsFor(s: DuelState, side: SideId, handIndex: number): (Target | null)[] {
  const id = s[side].hand[handIndex];
  return id === undefined ? [] : cardTargets(s, side, id);
}

export function canPlay(s: DuelState, side: SideId, handIndex: number): boolean {
  const id = s[side].hand[handIndex];
  if (id === undefined || !inMain(s, side)) return false;
  return canPay(s, side, id, cardCost(s, side, id)) && cardTargets(s, side, id).length > 0;
}

export function canAttune(s: DuelState, side: SideId): boolean {
  return inMain(s, side) && s.rules.attunesPerTurn > 0 && !s[side].attunedThisTurn && s[side].hand.length > 0;
}

/** Aims open to the side: each own Volley unit at each enemy unit it is not already aimed at. */
export function aimActions(s: DuelState, side: SideId): Action[] {
  if (!inMain(s, side)) return [];
  const out: Action[] = [];
  s[side].slots.forEach((u, slot) => {
    if (!u?.kw.includes('volley')) return;
    s[side === 'p' ? 'e' : 'p'].slots.forEach((v, target) => { if (v && u.aim !== target) out.push({ type: 'aim', slot, target }); });
  });
  return out;
}

/** Hastens open to the side: each own blueprint, if it can pay HASTEN_COST mana. */
export function hastenActions(s: DuelState, side: SideId): Action[] {
  if (!inMain(s, side) || s[side].mana < HASTEN_COST) return [];
  return s[side].slots.flatMap((u, slot) => (u?.build ? [{ type: 'hasten' as const, slot }] : []));
}

export function legalActions(s: DuelState): Action[] {
  if (s.phase === 'over') return [];
  if (s.phase === 'mulligan') return [{ type: 'mulligan', redraw: false }, { type: 'mulligan', redraw: true }];
  const side = s.turn, out: Action[] = [];
  s[side].hand.forEach((_, i) => {
    if (canPlay(s, side, i)) for (const target of targetsFor(s, side, i)) out.push({ type: 'play', handIndex: i, target });
  });
  if (canAttune(s, side)) s[side].hand.forEach((_, i) => out.push({ type: 'attune', handIndex: i }));
  out.push(...aimActions(s, side));
  out.push(...hastenActions(s, side));
  out.push({ type: 'endTurn' });
  return out;
}

/** Throws if the action is not legal now. */
function validate(s: DuelState, a: Action): void {
  const fail = (why: string): never => { throw new Error(`Illegal action ${JSON.stringify(a)}: ${why}`); };
  if (s.phase === 'over') fail('the duel is over');
  if (a.type === 'mulligan') {
    if (s.phase !== 'mulligan' || (s.mulligan.p && s.mulligan.e)) fail('not in the mulligan phase');
    return;
  }
  if (s.phase !== 'main') fail('the opening hand is not decided yet');
  const side = s.turn;
  if (a.type === 'play') {
    if (!canPlay(s, side, a.handIndex)) fail('card not playable');
    if (!targetsFor(s, side, a.handIndex).some(t => sameTarget(t, a.target))) fail('invalid target');
  } else if (a.type === 'attune') {
    if (!canAttune(s, side) || s[side].hand[a.handIndex] === undefined) fail('cannot attune');
  } else if (a.type === 'aim') {
    const u = s[side].slots[a.slot];
    if (!u?.kw.includes('volley')) fail('not a Volley unit');
    if (!s[side === 'p' ? 'e' : 'p'].slots[a.target]) fail('no enemy unit there');
  } else if (a.type === 'hasten') {
    if (!s[side].slots[a.slot]?.build) fail('not a blueprint');
    if (s[side].mana < HASTEN_COST) fail('not enough mana');
  }
}

/** Runs an action on a working state (already cloned). Shared by applyAction and the AI. */
export function runAction(ctx: Ctx, a: Action): void {
  const s = ctx.s;
  switch (a.type) {
    case 'mulligan':
      mulligan(ctx, mulliganSide(s), a.redraw);
      if (!s.mulligan.p || !s.mulligan.e) break;   // hotseat: the second player decides next
      s.phase = 'main';
      startTurn(ctx, 'p');
      checkEnd(ctx);
      break;
    case 'play':
      playCard(ctx, s.turn, a.handIndex, a.target);
      checkEnd(ctx);
      break;
    case 'attune':
      attuneCard(ctx, s.turn, a.handIndex);
      checkEnd(ctx);
      break;
    case 'aim':
      aimUnit(ctx, s.turn, a.slot, a.target);
      break;
    case 'hasten':
      hastenBlueprint(ctx, s.turn, a.slot);
      checkEnd(ctx);
      break;
    case 'endTurn':
      endTurn(ctx, s.turn);
      break;
  }
}

export function applyAction(state: DuelState, action: Action): ActionResult {
  validate(state, action);
  const ctx = liveCtx(cloneState(state));
  runAction(ctx, action);
  const steps = ctx.steps ?? [];
  const last = steps[steps.length - 1];
  if (!last) return { state: ctx.s, steps };
  last.state = ctx.s;   // the final state is the last step's state
  return { state: ctx.s, steps };
}
