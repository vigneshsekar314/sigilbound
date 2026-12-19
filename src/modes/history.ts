// Match history: a versioned, capped list of finished duels, and the stats derived from it.
// Modes that record: ladder, tournament (the player's own games), campaign and hotseat. Puzzles keep
// their own solved list instead: they are not duels against an opponent.
import type { DuelResult } from '../engine';
import { saved } from '../platform/storage';

export type HistoryMode = 'ladder' | 'tournament' | 'campaign' | 'hotseat';
export const HISTORY_MODES: HistoryMode[] = ['ladder', 'tournament', 'campaign', 'hotseat'];
export const MODE_NAME: Record<HistoryMode, string> = { ladder: 'Ladder', tournament: 'Tournament', campaign: 'Campaign', hotseat: 'Hotseat' };

export interface MatchRecord {
  at: number;                 // ms since epoch
  mode: HistoryMode;
  /** Who the first side was: 'You', or in hotseat the first player's name. */
  me: string;
  opponent: string;
  rivalId: string;
  winner: DuelResult['winner'];
  rounds: number;
  myLife: number;
  theirLife: number;
}

interface HistoryFile { v: 1; records: MatchRecord[] }

const KEY = 'history';
export const HISTORY_MAX = 200;

const isRecord = (r: unknown): r is MatchRecord => {
  const m = r as MatchRecord;
  return !!m && typeof m === 'object' && typeof m.at === 'number' && HISTORY_MODES.includes(m.mode)
    && typeof m.opponent === 'string' && typeof m.me === 'string' && typeof m.rivalId === 'string'
    && ['player', 'rival', 'draw'].includes(m.winner) && typeof m.rounds === 'number'
    && typeof m.myLife === 'number' && typeof m.theirLife === 'number';
};

/** Newest first. Junk entries are dropped. */
export function loadHistory(): MatchRecord[] {
  const raw = saved.get<Partial<HistoryFile> | null>(KEY, null);
  if (!raw || raw.v !== 1 || !Array.isArray(raw.records)) return [];
  return raw.records.filter(isRecord).slice(0, HISTORY_MAX);
}

export function recordMatch(history: MatchRecord[], result: DuelResult, mode: HistoryMode, opponent: string, me = 'You', at = Date.now()): MatchRecord[] {
  const rec: MatchRecord = {
    at, mode, me, opponent, rivalId: result.rivalId, winner: result.winner, rounds: result.rounds,
    myLife: Math.max(0, result.playerLife), theirLife: Math.max(0, result.rivalLife),
  };
  const next = [rec, ...history].slice(0, HISTORY_MAX);
  saved.set(KEY, { v: 1, records: next } satisfies HistoryFile);
  return next;
}

export interface Stats { played: number; won: number; drawn: number; lost: number; winRate: number; avgRounds: number; streak: number }

/** Totals for some records (newest first). streak: current run of wins (+n) or losses (−n). */
export function statsOf(records: MatchRecord[]): Stats {
  const won = records.filter(r => r.winner === 'player').length;
  const drawn = records.filter(r => r.winner === 'draw').length;
  let streak = 0;
  for (const r of records) {
    if (r.winner === 'draw') break;
    const step = r.winner === 'player' ? 1 : -1;
    if (streak !== 0 && Math.sign(streak) !== step) break;
    streak += step;
  }
  return {
    played: records.length, won, drawn, lost: records.length - won - drawn,
    winRate: records.length ? won / records.length : 0,
    avgRounds: records.length ? records.reduce((n, r) => n + r.rounds, 0) / records.length : 0,
    streak,
  };
}

/** Per-opponent records, most played first. */
export function byOpponent(records: MatchRecord[]): { opponent: string; stats: Stats }[] {
  const groups = new Map<string, MatchRecord[]>();
  for (const r of records) groups.set(r.opponent, [...(groups.get(r.opponent) ?? []), r]);
  return [...groups].map(([opponent, rs]) => ({ opponent, stats: statsOf(rs) })).sort((a, b) => b.stats.played - a.stats.played);
}
