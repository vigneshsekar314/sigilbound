// THE ENGINE'S PUBLIC API. UI, decks and modes import only from here (and from ./types, ./config).
// Signatures are the contract; the bodies delegate to the rules modules.
import { getCard } from '../data/catalog';
import * as actions from './actions';
import { chooseAiAction as aiChoose } from './ai';
import { cardCost } from './cost';
import { elementPowerOf } from './power';
import { isFlow } from './state';
import { costKind as kindOf } from './school';
import { armourOf, attackBonus, warbandBonuses } from './species';
import { strikeTargetOf } from './combat';
import { terrainAt as terrainOf } from './terrain';
import { bossDef, telegraphText as telegraph } from './boss';
import type { Action, ActionResult, CardId, DuelResult, DuelSetup, DuelState, Element, SideId, Target, Unit } from './types';

export * from './types';
export { DEFAULT_RULES } from './config';

/** Builds the opening state: shuffles decks, applies modifiers, deals hands, enters the mulligan phase. */
export function createDuel(setup: DuelSetup): DuelState { return actions.createDuel(setup); }

/**
 * Applies one action for the side whose turn it is (or the player's mulligan). Never mutates `state`.
 * Throws an Error for an illegal action (check with legalActions / canPlay / canAttune first).
 */
export function applyAction(state: DuelState, action: Action): ActionResult { return actions.applyAction(state, action); }

/** Every legal action for the side to act now (used by the AI, tests and UI hints). */
export function legalActions(state: DuelState): Action[] { return actions.legalActions(state); }

/** Valid targets for the card at handIndex. [null] for cards without a target; [] if unplayable. */
export function targetsFor(state: DuelState, side: SideId, handIndex: number): (Target | null)[] {
  return actions.targetsFor(state, side, handIndex);
}

/** True if the side can afford and legally play the card at handIndex now. */
export function canPlay(state: DuelState, side: SideId, handIndex: number): boolean { return actions.canPlay(state, side, handIndex); }

/** True if the side may attune now (its turn, main phase, attunes left this turn, card in hand). */
export function canAttune(state: DuelState, side: SideId): boolean { return actions.canAttune(state, side); }

/** What the card costs this side right now (base cost minus discounts, with the floor). Use it everywhere a cost is shown or paid. */
export function effectiveCost(state: DuelState, side: SideId, cardId: CardId): number { return cardCost(state, side, cardId); }

/** Element power: attuned cards of that element + own units of that element on the board. */
export function elementPower(state: DuelState, side: SideId, el: Element): number {
  return elementPowerOf(state, side, el);
}

/** What the card's cost is paid in: mana, or (school cards) charge or life. */
export function costKind(cardId: CardId): 'mana' | 'charge' | 'life' { return kindOf(cardId); }
export { SCHOOL_NAME, CHARGE_MAX, CHRONO_MAX, HASTEN_COST, chargeMax } from './school';

/** Ebb and flow (Tide cards): odd rounds flow, even rounds ebb. */
export function tidePhase(state: DuelState): 'flow' | 'ebb' { return isFlow(state) ? 'flow' : 'ebb'; }

/** Short status labels for a unit: Frozen, Slow, Scorch n, Poison n (keywords not included). */
export function unitConditions(unit: Unit): string[] {
  const out: string[] = [];
  if (unit.frozen) out.push('Frozen');
  if (unit.slow) out.push(`Slow ${unit.slow}`);
  if (unit.scorch) out.push(`Scorch ${unit.scorch}`);
  if (unit.poison) out.push(`Poison ${unit.poison}`);
  if (unit.aim !== undefined && unit.kw.includes('volley')) out.push(`Aim ${unit.aim + 1}`);
  if (unit.build) out.push(`Blueprint ${unit.build}`);
  return out;
}

/**
 * A unit's numbers as they stand: attack with Pack, card bonuses and the Warband it would get if
 * its side struck now; Shieldwall armour; and the enemy slot it will strike (-1 for the mage).
 */
export function unitView(state: DuelState, side: SideId, slot: number): { atk: number; armour: number; strikes: number } | null {
  const u = state[side].slots[slot];
  if (!u) return null;
  const warband = warbandBonuses(state, side, false)[slot] ?? 0;
  return { atk: u.atk + attackBonus(state, side, slot) + warband, armour: armourOf(state, side, slot), strikes: strikeTargetOf(state, side, slot) };
}

/** Own slots whose blueprint can be hastened now (Artifice). */
export function hastenSlots(state: DuelState, side: SideId): number[] {
  return actions.hastenActions(state, side).flatMap(a => (a.type === 'hasten' ? [a.slot] : []));
}

/** Enemy slots the Volley unit in `slot` can be aimed at now ([] if it can't aim). */
export function aimTargets(state: DuelState, side: SideId, slot: number): number[] {
  return actions.aimActions(state, side).flatMap(a => (a.type === 'aim' && a.slot === slot ? [a.target] : []));
}

/** The AI's chosen action for the side to act (rival profile in state.ai). Deterministic given the state. */
export function chooseAiAction(state: DuelState): Action { return aiChoose(state); }

/** The result once state.phase is 'over', else null. */
export function duelResult(state: DuelState): DuelResult | null {
  if (state.phase !== 'over' || state.winner === null) return null;
  return {
    winner: state.winner === 'p' ? 'player' : state.winner === 'e' ? 'rival' : 'draw',
    rounds: state.round,
    playerLife: state.p.life,
    rivalLife: state.e.life,
    rivalId: state.rivalId,
  };
}

/** Rules text for a card, with {dmg} filled in from the side's element power (base value without a state). */
export function cardText(cardId: CardId, state?: DuelState, side?: SideId): string {
  const card = getCard(cardId);
  if (!card.scale) return card.text;
  const power = state && side ? elementPower(state, side, card.el) : 0;
  return card.text.replace('{dmg}', String(card.scale.base + power));
}

// ---------- Cycle 8: terrain, bosses, puzzles ----------
export { TERRAIN_NAME, TERRAIN_TEXT } from './terrain';
export { telegraphText, SPELL_NAME } from './boss';
export { createPuzzle, puzzleStatus, solvePuzzle, type PuzzleDef, type PuzzleStatus } from './puzzle';

/** The terrain of a lane, if any. */
export function laneTerrain(state: DuelState, slot: number): import('./types').Terrain | null { return terrainOf(state, slot); }

/** The boss's announced spell: what it does in full, and the lane it threatens (on the player's side). */
export function bossIntent(state: DuelState): { text: string; lane: number | null; spell: import('./types').BossSpell } | null {
  const intent = state.boss?.intent;
  return intent ? { text: telegraph(intent), lane: intent.lane, spell: intent.spell } : null;
}

/** The boss's phase, counted from 1, and how many it has. */
export function bossPhase(state: DuelState): { phase: number; of: number } | null {
  return state.boss ? { phase: state.boss.phase + 1, of: bossDef(state.boss.id).phases.length } : null;
}

// ---------- Cycle 10: hotseat ----------
export { mulliganSide } from './actions';

const flip = (side: SideId): SideId => (side === 'p' ? 'e' : 'p');

/**
 * The same duel seen from the other chair: sides swapped, so the second player's side reads as 'p'.
 * Lets every 'p'-based screen and helper serve the second hotseat player. Display only: never apply
 * actions to a mirrored state (mirror them back with mirrorAction).
 */
export function mirrorState(s: DuelState): DuelState {
  return {
    ...s,
    p: s.e, e: s.p,
    names: { p: s.names.e, e: s.names.p },
    modifiers: { p: s.modifiers.e, e: s.modifiers.p },
    mulligan: { p: s.mulligan.e, e: s.mulligan.p },
    turn: flip(s.turn),
    winner: s.winner === 'p' || s.winner === 'e' ? flip(s.winner) : s.winner,
  };
}

/** An action chosen on a mirrored state, translated back to the real one. */
export function mirrorAction(a: Action): Action {
  if (a.type !== 'play' || !a.target) return a;
  return { ...a, target: { ...a.target, side: flip(a.target.side) } };
}

/** An event, as seen from the other chair. */
export function mirrorEvent(e: import('./types').DuelEvent): import('./types').DuelEvent {
  if (e.type === 'duelEnd') return { ...e, winner: e.winner === 'draw' ? 'draw' : flip(e.winner) };
  if (e.type === 'attack') return { ...e, side: flip(e.side), target: { ...e.target, side: flip(e.target.side) } };
  return 'side' in e ? { ...e, side: flip(e.side) } as typeof e : e;
}
