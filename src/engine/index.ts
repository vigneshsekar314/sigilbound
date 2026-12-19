// THE ENGINE'S PUBLIC API. UI, decks and modes import only from here (and from ./types, ./config).
// Signatures are the contract; the bodies delegate to the rules modules.
import { getCard } from '../data/catalog';
import * as actions from './actions';
import { chooseAiAction as aiChoose } from './ai';
import { cardCost } from './cost';
import { elementPowerOf } from './power';
import { isFlow } from './state';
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

/** Ebb and flow (Tide cards): odd rounds flow, even rounds ebb. */
export function tidePhase(state: DuelState): 'flow' | 'ebb' { return isFlow(state) ? 'flow' : 'ebb'; }

/** Short status labels for a unit: Frozen, Slow, Scorch n, Poison n (keywords not included). */
export function unitConditions(unit: Unit): string[] {
  const out: string[] = [];
  if (unit.frozen) out.push('Frozen');
  if (unit.slow) out.push(`Slow ${unit.slow}`);
  if (unit.scorch) out.push(`Scorch ${unit.scorch}`);
  if (unit.poison) out.push(`Poison ${unit.poison}`);
  return out;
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
