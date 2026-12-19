// Puzzle duels: a fully specified starting position (no shuffle, no mulligan) on the player's turn,
// with an objective. The state is rebuilt from the definition on every reset, so a reset is exact.
import { getCard } from '../data/catalog';
import { createDuel, legalActions, applyAction } from './actions';
import { makeUnit } from './play';
import type { Action, CardId, DuelState, Element, Objective, SideId, Terrain } from './types';

export interface PuzzleUnit { card: CardId; hp?: number; atk?: number; ready?: boolean; frozen?: boolean }

export interface PuzzleSide {
  life: number;
  slots: (PuzzleUnit | null)[];
  hand?: CardId[];
  deck?: CardId[];
  mana?: number;
  attune?: Partial<Record<Element, number>>;
}

export interface PuzzleDef {
  id: string;
  title: string;
  /** The objective in words, shown before and during the puzzle. */
  goal: string;
  hint: string;
  objective: Objective;
  seed: number;
  rivalName: string;
  player: PuzzleSide;
  rival: PuzzleSide;
  terrain?: (Terrain | null)[];
  /** A known solution, checked by the tests. */
  solution: Action[];
}

const AI = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };

/** The puzzle's starting state, in phase 'main' on the player's turn, round 1. */
export function createPuzzle(def: PuzzleDef): DuelState {
  const s = createDuel({
    seed: def.seed,
    player: { name: 'You', deck: [], life: def.player.life },
    rival: { name: def.rivalName, short: def.rivalName, id: `puzzle:${def.id}`, deck: [], life: def.rival.life, ai: AI },
    ...(def.terrain ? { terrain: def.terrain } : {}),
    context: `puzzle:${def.id}`,
  });
  s.phase = 'main';
  s.turn = 'p';
  s.round = 1;
  s.mulligan = { p: true, e: true };
  s.objective = { ...def.objective };
  s.log = [`Puzzle: ${def.title}. ${def.goal}`];
  for (const side of ['p', 'e'] as SideId[]) {
    const spec = side === 'p' ? def.player : def.rival, me = s[side];
    me.life = me.maxLife = spec.life;   // the setup's empty-deck draws dealt fatigue: undo it
    me.fatigue = 0;
    me.hand = [...(spec.hand ?? [])];
    me.deck = [...(spec.deck ?? [])];
    me.mana = me.maxMana = spec.mana ?? 0;
    for (const [el, n] of Object.entries(spec.attune ?? {})) me.attune[el as Element] = n ?? 0;
    me.slots = spec.slots.map(u => {
      if (!u) return null;
      getCard(u.card);
      const unit = makeUnit(s, side, u.card);
      if (u.atk !== undefined) unit.atk = u.atk;
      if (u.hp !== undefined) unit.hp = unit.maxHp = u.hp;
      unit.sick = side === 'p' && !u.ready;   // rival units never strike in a one-turn puzzle
      if (u.frozen) unit.frozen = 1;
      return unit;
    });
    if (me.slots.length !== s.rules.slots) throw new Error(`Puzzle ${def.id}: ${side} needs ${s.rules.slots} slots`);
  }
  return s;
}

export type PuzzleStatus = 'playing' | 'solved' | 'failed';

export function puzzleStatus(s: DuelState): PuzzleStatus {
  if (s.phase !== 'over') return 'playing';
  return s.winner === 'p' ? 'solved' : 'failed';
}

/**
 * Depth-first search for a solution (the player's actions only, up to maxActions, ending the turn
 * last). Used by the tests to prove a puzzle can be solved, and to count how many first moves work.
 */
export function solvePuzzle(def: PuzzleDef, maxActions = 6): Action[] | null {
  const seen = new Set<string>();
  function go(s: DuelState, path: Action[]): Action[] | null {
    if (puzzleStatus(s) === 'solved') return path;
    if (puzzleStatus(s) === 'failed' || path.length > maxActions) return null;
    const key = JSON.stringify([s.p, s.e]);
    if (seen.has(key)) return null;
    seen.add(key);
    for (const a of legalActions(s)) {
      if (a.type === 'attune' && path.some(p => p.type === 'attune')) continue;
      const r = go(applyAction(s, a).state, [...path, a]);
      if (r) return r;
    }
    return null;
  }
  return go(createPuzzle(def), []);
}
