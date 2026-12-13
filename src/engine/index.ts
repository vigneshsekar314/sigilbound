// THE ENGINE'S PUBLIC API. UI, decks and modes import only from here (and from ./types, ./config).
// Signatures are the contract; the rules agent implements them (stubs below throw until then).
import { getCard } from '../data/catalog';
import type { Action, ActionResult, CardId, DuelResult, DuelSetup, DuelState, Element, SideId, Target } from './types';

export * from './types';
export { DEFAULT_RULES } from './config';

const todo = (name: string): never => { throw new Error(`engine.${name} is not implemented yet`); };

/** Builds the opening state: shuffles decks, applies modifiers, deals hands, enters the mulligan phase. */
export function createDuel(setup: DuelSetup): DuelState { void setup; return todo('createDuel'); }

/** Applies one action for the side whose turn it is (or the player's mulligan). Never mutates `state`. */
export function applyAction(state: DuelState, action: Action): ActionResult { void state; void action; return todo('applyAction'); }

/** Every legal action for the side to act now (used by the AI, tests and UI hints). */
export function legalActions(state: DuelState): Action[] { void state; return todo('legalActions'); }

/** Valid targets for the card at handIndex. [null] for cards without a target; [] if unplayable. */
export function targetsFor(state: DuelState, side: SideId, handIndex: number): (Target | null)[] {
  void state; void side; void handIndex; return todo('targetsFor');
}

/** True if the side can afford and legally play the card at handIndex now. */
export function canPlay(state: DuelState, side: SideId, handIndex: number): boolean { void state; void side; void handIndex; return todo('canPlay'); }

/** True if the side may attune now (its turn, main phase, attunes left this turn, card in hand). */
export function canAttune(state: DuelState, side: SideId): boolean { void state; void side; return todo('canAttune'); }

/** Element power: attuned cards of that element + own units of that element on the board. */
export function elementPower(state: DuelState, side: SideId, el: Element): number {
  const s = state[side];
  return s.attune[el] + s.slots.filter(u => u !== null && u.el === el).length;
}

/** The AI's chosen action for the side to act (rival profile in state.ai). Deterministic given the state. */
export function chooseAiAction(state: DuelState): Action { void state; return todo('chooseAiAction'); }

/** The result once state.phase is 'over', else null. */
export function duelResult(state: DuelState): DuelResult | null { void state; return todo('duelResult'); }

/** Rules text for a card, with {dmg} filled in from the side's element power (base value without a state). */
export function cardText(cardId: CardId, state?: DuelState, side?: SideId): string {
  const card = getCard(cardId);
  if (!card.scale) return card.text;
  const power = state && side ? elementPower(state, side, card.el) : 0;
  return card.text.replace('{dmg}', String(card.scale.base + power));
}
