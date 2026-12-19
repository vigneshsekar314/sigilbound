// Puzzle mode: which puzzles are solved (saved). Puzzles never touch ladder or campaign progress.
import { PUZZLES } from '../data/puzzles';
import { saved } from '../platform/storage';

const KEY = 'puzzles';

export function loadSolved(): string[] {
  const raw = saved.get<{ solved?: unknown } | null>(KEY, null);
  const list = Array.isArray(raw?.solved) ? raw.solved : [];
  return list.filter((id): id is string => typeof id === 'string' && PUZZLES.some(p => p.id === id));
}

export function markSolved(solved: string[], id: string): string[] {
  if (solved.includes(id)) return solved;
  const next = [...solved, id];
  saved.set(KEY, { v: 1, solved: next });
  return next;
}
