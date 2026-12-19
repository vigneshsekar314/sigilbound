// Cycle 8: slot terrain, boss phases and telegraphs, puzzle duels.
import { describe, expect, it } from 'vitest';
import { PUZZLES } from '../data/puzzles';
import { applyAction, createDuel, legalActions } from './actions';
import { announce, castIntent, checkPhase, telegraphText } from './boss';
import { createPuzzle, puzzleStatus, solvePuzzle, type PuzzleDef } from './puzzle';
import { cardTargets, makeUnit } from './play';
import { pushUnit } from './primitives';
import { liveCtx } from './state';
import { endTurn, startTurn } from './turn';
import { strikeTargetOf } from './combat';
import type { Action, DuelSetup, DuelState, Terrain } from './types';

const AI = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
const deck = (id: string) => Array.from({ length: 20 }, () => id);

function duel(extra: Partial<DuelSetup> = {}, boss?: string): DuelState {
  const s = createDuel({
    seed: 5,
    player: { name: 'You', deck: deck('s1') },
    rival: { name: 'Morrow', short: 'Morrow', id: 'r', deck: deck('s1'), ai: AI, ...(boss ? { boss } : {}) },
    ...extra,
  });
  s.phase = 'main';
  return s;
}

function put(s: DuelState, side: 'p' | 'e', slot: number, card: string, ready = true) {
  s[side].slots[slot] = { ...makeUnit(s, side, card), sick: !ready };
}

const T = (entries: Record<number, Terrain>): (Terrain | null)[] => Array.from({ length: 6 }, (_, i) => entries[i] ?? null);

describe('terrain', () => {
  it('needs one entry per slot', () => {
    expect(() => duel({ terrain: ['bog'] })).toThrow(/6 entries/);
  });

  it('Ruins give Ward while a unit stands there: it guards the empty lanes beside it', () => {
    const s = duel({ terrain: T({ 2: 'ruins' }) });
    put(s, 'e', 2, 's1');
    put(s, 'p', 3, 'f1');
    expect(strikeTargetOf(s, 'p', 3)).toBe(2);      // intercepted by the unit in the Ruins
    s.e.slots[1] = s.e.slots[2]!; s.e.slots[2] = null;
    expect(strikeTargetOf(s, 'p', 3)).toBe(-1);     // it left the Ruins: no Ward, the strike goes through
  });

  it('a unit in a Bog cannot be moved, by Gust or by force; units may enter one', () => {
    const s = duel({ terrain: T({ 0: 'bog' }) });
    put(s, 'p', 0, 's1');
    put(s, 'p', 2, 's1');
    expect(cardTargets(s, 'p', 'g2').some(t => t?.kind === 'move' && t.from === 0)).toBe(false);
    expect(cardTargets(s, 'p', 'g2').some(t => t?.kind === 'move' && t.from === 2)).toBe(true);
    const ctx = liveCtx(s);
    expect(pushUnit(ctx, 'p', 0)).toBe(false);
    s.p.slots[1] = { ...makeUnit(s, 'p', 's1') };
    s.p.slots[0] = null;
    expect(pushUnit(ctx, 'p', 1)).toBe(true);       // pushed right into slot... or left into the bog
    expect(s.p.slots[0] ?? s.p.slots[2]).toBeTruthy();
  });

  it('a Ley Line gives +1 attunement in the unit\'s element at the start of its owner\'s turn (no max mana)', () => {
    const s = duel({ terrain: T({ 1: 'ley' }) });
    put(s, 'p', 1, 'e1');
    put(s, 'e', 1, 'f1');
    const ctx = liveCtx(s);
    const mana = s.p.maxMana;
    startTurn(ctx, 'p');
    expect(s.p.attune.ember).toBe(1);
    expect(s.e.attune.frost).toBe(0);
    expect(s.p.maxMana).toBe(mana + 1);              // only the usual growth
    startTurn(ctx, 'e');
    expect(s.e.attune.frost).toBe(1);
  });
});

describe('boss', () => {
  it('telegraphs at the end of its turn and casts at the start of its next one, on whatever stands there', () => {
    const s = duel({}, 'morrow');
    put(s, 'p', 1, 'f1');                 // 2/2
    put(s, 'p', 4, 's10');                // 3/6: the strongest
    s.turn = 'e';
    s.round = 2;                          // phase 1 announces on even rounds
    const ctx = liveCtx(s);
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'tidalCrash', lane: 4 });
    expect(telegraphText(s.boss!.intent!)).toMatch(/3 damage to whichever of your units stands in lane 5/);
    // the player answers by swapping a cheap unit into the lane
    s.p.slots[4] = { ...makeUnit(s, 'p', 's1') };
    castIntent(ctx, 'e');
    expect(s.p.slots[4]).toBeNull();      // the Pebble Golem (3 life) took the wave in its place
    expect(s.boss!.intent).toBeNull();
  });

  it('rests on odd rounds in phase 1, and skips a spell with no target', () => {
    const s = duel({}, 'morrow');
    const ctx = liveCtx(s);
    s.round = 2;
    announce(ctx, 'e');                   // no player units: Tidal Crash has no lane, nothing else in phase 1
    expect(s.boss!.intent).toBeNull();
    put(s, 'p', 0, 'f1');
    s.round = 3;
    announce(ctx, 'e');
    expect(s.boss!.intent).toBeNull();
    s.round = 4;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'tidalCrash', lane: 0 });
  });

  it('Still Prayer heals the boss', () => {
    const s = duel({}, 'morrow');
    s.e.life -= 10;
    s.boss!.intent = { spell: 'stillPrayer', lane: null };
    castIntent(liveCtx(s), 'e');
    expect(s.e.life).toBe(s.e.maxLife - 7);
  });

  it('enters phase 2 at half life: casts every turn, and Undertow punishes an empty lane', () => {
    const s = duel({}, 'morrow');
    s.turn = 'p';
    const ctx = liveCtx(s);
    s.e.life = Math.floor(s.e.maxLife / 2);
    checkPhase(ctx);
    expect(s.boss!.phase).toBe(1);
    expect(ctx.steps!.some(st => st.event.type === 'bossPhase')).toBe(true);
    for (let i = 0; i < 6; i++) if (i !== 3) put(s, 'p', i, 's1');
    s.boss!.cast = 0;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'undertow', lane: 3 });
    const life = s.p.life;
    castIntent(ctx, 'e');
    expect(s.p.life).toBe(life - 4);
    // filling the lane blocks it
    s.boss!.intent = { spell: 'undertow', lane: 0 };
    castIntent(ctx, 'e');
    expect(s.p.life).toBe(life - 4);
  });

  it('runs through real turns: the telegraph appears after the boss ends its turn', () => {
    let s = duel({}, 'morrow');
    s.phase = 'mulligan';
    s = applyAction(s, { type: 'mulligan', redraw: false }).state;
    put(s, 'p', 0, 's10');                // something for Tidal Crash to aim at
    s = applyAction(s, { type: 'endTurn' }).state;
    s = applyAction(s, { type: 'endTurn' }).state;   // round 1: the boss rests
    s = applyAction(s, { type: 'endTurn' }).state;
    expect(s.turn).toBe('e');
    const r = applyAction(s, { type: 'endTurn' });   // round 2: it announces
    expect(r.steps.some(st => st.event.type === 'telegraph')).toBe(true);
    expect(r.state.boss!.intent).not.toBeNull();
    const back = applyAction(r.state, { type: 'endTurn' });
    expect(back.steps.some(st => st.event.type === 'bossSpell')).toBe(true);
  });
});

function play(def: PuzzleDef, actions: Action[]): DuelState {
  let s = createPuzzle(def);
  for (const a of actions) s = applyAction(s, a).state;
  return s;
}

describe('puzzles', () => {
  for (const def of PUZZLES) {
    it(`${def.title}: resets exactly, its solution wins, ending the turn at once fails`, () => {
      expect(createPuzzle(def)).toEqual(createPuzzle(def));
      expect(puzzleStatus(createPuzzle(def))).toBe('playing');
      expect(puzzleStatus(play(def, def.solution))).toBe('solved');
      expect(puzzleStatus(play(def, [{ type: 'endTurn' }]))).toBe('failed');
      expect(solvePuzzle(def)).not.toBeNull();
    });
  }

  it('a puzzle never hands the turn to the rival', () => {
    const def = PUZZLES[0]!;
    const s = play(def, [{ type: 'endTurn' }]);
    expect(s.phase).toBe('over');
    expect(s.winner).toBe('e');
    expect(legalActions(s)).toEqual([]);
  });

  it('wrong lines fail: Through the Gap into the warded lane', () => {
    const def = PUZZLES[0]!;
    const s = play(def, [
      { type: 'play', handIndex: 0, target: { kind: 'move', side: 'p', from: 0, slot: 3 } },
      { type: 'play', handIndex: 0, target: { kind: 'mage', side: 'e' } },
      { type: 'endTurn' },
    ]);
    expect(puzzleStatus(s)).toBe('failed');
  });
});

void endTurn;
