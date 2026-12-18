// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { activeDeck, loadDeckStore } from '../decks';
import { applyAction, chooseAiAction, createDuel, duelResult, type DuelResult } from '../engine';
import { saved } from '../platform/storage';
import { loadLadderProgress } from './ladder';
import {
  champion, isDone, loadTournament, newTournament, nextOpponent, recordRound, saveTournament, standings,
  tournamentSetup, TOURNAMENT_LIFE,
} from './tournament';

const result = (winner: DuelResult['winner']): DuelResult => ({ winner, rounds: 8, playerLife: 12, rivalLife: 0, rivalId: 'x' });

beforeEach(() => localStorage.clear());

describe('tournament', () => {
  it('schedules every pair exactly once over five rounds', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const t = newTournament(['archon'], seed);
      const pairs = t.sched.flat().map(([a, b]) => [Math.min(a, b), Math.max(a, b)].join('-'));
      expect(new Set(pairs).size).toBe(15);
      expect(t.sched.every(round => new Set(round.flat()).size === 6)).toBe(true);
      expect(new Set(t.ids).size).toBe(5);
    }
  });

  it('keeps the Archon out until beaten', () => {
    for (let seed = 1; seed <= 40; seed++) expect(newTournament([], seed).ids).not.toContain('archon');
    expect([...Array(60).keys()].some(seed => newTournament(['archon'], seed).ids.includes('archon'))).toBe(true);
  });

  it('records 15 distinct matches and scores 3/1/0', () => {
    let t = newTournament([], 7);
    const outcomes = ['win', 'draw', 'loss', 'win', 'win'] as const;
    for (const outcome of outcomes) {
      const before = t.round;
      t = recordRound(t, result(outcome === 'win' ? 'player' : outcome === 'loss' ? 'rival' : 'draw'));
      expect(t.round).toBe(before + 1);
    }
    expect(isDone(t)).toBe(true);
    expect(t.results.flat()).toHaveLength(15);
    const me = t.rows[0]!;
    expect([me.pts, me.w, me.d, me.l]).toEqual([10, 3, 1, 1]);
    expect(t.rows.reduce((sum, row) => sum + row.w + row.d + row.l, 0)).toBe(30);
    expect(standings(t)).toHaveLength(6);
    expect(champion(t)).toBeGreaterThanOrEqual(0);
  });

  it('does not score a round twice, and ignores results after the run ends', () => {
    let t = newTournament([], 3);
    const once = recordRound(t, result('player'), 0);
    expect(recordRound(once, result('player'), 0)).toBe(once);
    t = once;
    for (let i = 0; i < 4; i++) t = recordRound(t, result('rival'));
    expect(recordRound(t, result('player'))).toBe(t);
    expect(t.results).toHaveLength(5);
  });

  it('resumes the same bracket after a reload', () => {
    let t = recordRound(newTournament([], 11), result('player'));
    saveTournament(t);
    expect(loadTournament()).toEqual(t);
    // simulated results derive from the seed, so replaying the same round gives the same games
    expect(recordRound(newTournament([], 11), result('player'))).toEqual(t);
    saveTournament(null);
    expect(loadTournament()).toBeNull();
    saved.set('tournament', { v: 1, junk: true });
    expect(loadTournament()).toBeNull();
  });

  it('carries a legacy in-progress run forward', () => {
    const fresh = newTournament([], 5);
    const legacyOrder = ['pip', 'marrow', 'sable', 'morrow', 'grudge', 'nerissa', 'vesper', 'brannoc', 'archon'];
    saved.set('tour', { ids: fresh.ids.map(id => legacyOrder.indexOf(id)), sched: fresh.sched, round: 0, results: [], rows: fresh.rows, done: false });
    expect(loadTournament()?.ids).toEqual(fresh.ids);
    saved.set('tour', { ids: [99, 1, 2, 3, 4], sched: [], round: 0, results: [], rows: [] });
    expect(loadTournament()).toBeNull();
  });

  it('builds level duels without ladder side effects', () => {
    const t = newTournament([], 9);
    const deck = activeDeck(loadDeckStore([]));
    const setup = tournamentSetup(t, deck.cards, 4);
    expect(setup.context).toBe('tournament');
    expect(setup.rival.modifiers).toBeUndefined();
    let state = createDuel(setup);
    expect([state.p.life, state.e.life]).toEqual([TOURNAMENT_LIFE, TOURNAMENT_LIFE]);
    expect(setup.rival.id).toBe(t.ids[nextOpponent(t)! - 1]);
    for (let n = 0; state.phase !== 'over' && n < 300; n++) {
      state = applyAction(state, state.phase === 'mulligan' ? { type: 'mulligan', redraw: false } : chooseAiAction(state)).state;
    }
    expect(duelResult(state)).not.toBeNull();
    expect(loadLadderProgress()).toEqual([]);
  });
});
