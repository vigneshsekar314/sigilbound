// Tournament mode: a round robin of the player and five rivals. Pure data in, data out, so a run
// survives reloads (JSON in storage) and replays from its seed. The caller owns duels and decks.
import { BEATS } from '../data/elements';
import { getRival, RIVALS } from '../data/rivals';
import { expandDeck, rivalDeck, type DeckCards } from '../decks';
import type { DuelResult, DuelSetup } from '../engine';
import { createRng, shuffle, type Rng } from '../platform/rng';
import { saved } from '../platform/storage';

export const TOURNAMENT_RIVALS = 5;
export const TOURNAMENT_ROUNDS = TOURNAMENT_RIVALS;
export const TOURNAMENT_LIFE = 30;
export const POINTS = { win: 3, draw: 1, loss: 0 };

const KEY = 'tournament';
const WINS_KEY = 'tourWins';
const ARCHON = 'archon';

/** Players are numbered 0 (you) to 5; ids[k - 1] is the rival id of player k. */
export interface Row { pts: number; w: number; d: number; l: number; life: number }
/** res: 1 a wins, 0 draw, -1 b wins. la/lb: life each side finished with. */
export interface Game { a: number; b: number; res: 1 | 0 | -1; la: number; lb: number }
export interface Tournament {
  v: 1;
  seed: number;
  ids: string[];
  sched: [number, number][][];   // sched[round] lists three pairings; the first always includes you
  round: number;                 // rounds completed
  results: Game[][];             // results[round], your game first
  rows: Row[];
  done: boolean;
}

export const isDone = (t: Tournament) => t.round >= TOURNAMENT_ROUNDS;

export function newTournament(beaten: string[], seed: number): Tournament {
  const rng = createRng(seed);
  const pool = RIVALS.filter(rival => rival.id !== ARCHON || beaten.includes(ARCHON)).map(rival => rival.id);
  const ids = shuffle(pool, rng).slice(0, TOURNAMENT_RIVALS);
  const others = shuffle([1, 2, 3, 4, 5], rng);
  const sched: Tournament['sched'] = [];
  // Circle method: you stay put, the rest rotate, so every pair meets exactly once.
  for (let r = 0; r < TOURNAMENT_ROUNDS; r++) {
    const ring = [0, ...others.slice(r), ...others.slice(0, r)] as number[];
    sched.push([[ring[0]!, ring[5]!], [ring[1]!, ring[4]!], [ring[2]!, ring[3]!]]);
  }
  return { v: 1, seed, ids, sched, round: 0, results: [], done: false,
    rows: Array.from({ length: TOURNAMENT_RIVALS + 1 }, () => ({ pts: 0, w: 0, d: 0, l: 0, life: 0 })) };
}

export function playerName(t: Tournament, k: number): string {
  return k === 0 ? 'You' : getRival(t.ids[k - 1]!).short;
}

/** The player number you face in the next round (null once finished). */
export function nextOpponent(t: Tournament): number | null {
  if (isDone(t)) return null;
  const pairing = t.sched[t.round]![0]!;
  return pairing[0] === 0 ? pairing[1] : pairing[0];
}

export function standings(t: Tournament) {
  return t.rows.map((row, k) => ({ k, ...row })).sort((a, b) => b.pts - a.pts || b.w - a.w || b.life - a.life || a.k - b.k);
}

function record(rows: Row[], game: Game): Row[] {
  const next = rows.map(row => ({ ...row }));
  const a = next[game.a]!, b = next[game.b]!;
  if (game.res > 0) { a.pts += POINTS.win; a.w++; b.l++; }
  else if (game.res < 0) { b.pts += POINTS.win; b.w++; a.l++; }
  else { a.pts += POINTS.draw; b.pts += POINTS.draw; a.d++; b.d++; }
  a.life += game.la - game.lb;
  b.life += game.lb - game.la;
  return next;
}

/** Plays a rival-vs-rival match from skill and element edge (no traits or life bonuses). */
export function simulateMatch(t: Tournament, a: number, b: number, rng: Rng): Game {
  const ra = getRival(t.ids[a - 1]!), rb = getRival(t.ids[b - 1]!);
  const edge = (x: typeof ra, y: typeof rb) =>
    x.els.reduce((sum, el) => sum + y.els.filter(other => BEATS[el] === other).length, 0) / Math.max(1, x.els.length);
  const strength = (x: typeof ra, y: typeof rb) => x.ai.skill * 8 + edge(x, y) * 0.9;
  const chanceA = 1 / (1 + Math.exp(-(strength(ra, rb) - strength(rb, ra)) * 0.9));
  const roll = rng();
  const res: Game['res'] = roll < 0.07 ? 0 : rng() < chanceA ? 1 : -1;
  const left = 2 + Math.floor(rng() * 16);
  return { a, b, res, la: res > 0 ? left : 0, lb: res < 0 ? left : 0 };
}

/**
 * Records your duel for the current round and simulates the other two matches. Returns the input
 * unchanged if the run is finished, so a repeated result cannot score a round twice.
 */
export function recordRound(t: Tournament, result: DuelResult, expectedRound = t.round): Tournament {
  if (isDone(t) || t.round !== expectedRound) return t;
  const opponent = nextOpponent(t)!;
  const res: Game['res'] = result.winner === 'player' ? 1 : result.winner === 'rival' ? -1 : 0;
  const mine: Game = { a: 0, b: opponent, res, la: Math.max(0, result.playerLife), lb: Math.max(0, result.rivalLife) };
  const rng = createRng(t.seed * 31 + t.round + 1);
  const games = [mine, ...t.sched[t.round]!.slice(1).map(([a, b]) => simulateMatch(t, a, b, rng))];
  const rows = games.reduce(record, t.rows);
  const round = t.round + 1;
  return { ...t, rows, round, results: [...t.results, games], done: round >= TOURNAMENT_ROUNDS };
}

export const champion = (t: Tournament) => standings(t)[0]!.k;

/** A level duel: nobody has traits, everyone starts at 30 life. */
export function tournamentSetup(t: Tournament, cards: DeckCards, seed: number): DuelSetup {
  const rival = getRival(t.ids[nextOpponent(t)! - 1]!);
  return {
    context: 'tournament',
    seed,
    player: { name: 'You', deck: expandDeck(cards), life: TOURNAMENT_LIFE },
    rival: { id: rival.id, name: rival.name, short: rival.short, deck: rivalDeck(rival), life: TOURNAMENT_LIFE, ai: rival.ai },
  };
}

// ---------- storage ----------

function valid(raw: unknown): raw is Tournament {
  const t = raw as Partial<Tournament> | null;
  return Boolean(t && t.v === 1 && Number.isInteger(t.seed) && Array.isArray(t.ids) && t.ids.length === TOURNAMENT_RIVALS
    && t.ids.every(id => RIVALS.some(rival => rival.id === id)) && new Set(t.ids).size === TOURNAMENT_RIVALS
    && Array.isArray(t.sched) && t.sched.length === TOURNAMENT_ROUNDS && Array.isArray(t.rows) && t.rows.length === TOURNAMENT_RIVALS + 1
    && Array.isArray(t.results) && Number.isInteger(t.round) && (t.round as number) >= 0 && (t.round as number) <= TOURNAMENT_ROUNDS
    && t.results.length === t.round);
}

const LEGACY_ORDER = ['pip', 'marrow', 'sable', 'morrow', 'grudge', 'nerissa', 'vesper', 'brannoc', 'archon'];

/**
 * Legacy runs (key "tour", rivals as indices into the legacy order, no seed) are converted when the
 * shape checks out; anything else is dropped and the player starts a fresh run. Never written back.
 */
function fromLegacy(raw: unknown): Tournament | null {
  const old = raw as { ids?: unknown; sched?: unknown; round?: unknown; results?: unknown; rows?: unknown } | null;
  if (!old || !Array.isArray(old.ids) || !Array.isArray(old.results)) return null;
  const ids = old.ids.map(index => LEGACY_ORDER[index as number]);
  const converted = { v: 1, seed: 1, ids, sched: old.sched, round: old.round, results: old.results, rows: old.rows, done: false };
  return valid(converted) ? converted : null;
}

export function loadTournament(): Tournament | null {
  const current = saved.get<unknown>(KEY, null);
  if (valid(current)) return { ...current, done: isDone(current) };
  const legacy = fromLegacy(saved.get<unknown>('tour', null));
  return legacy && { ...legacy, done: isDone(legacy) };
}

export function saveTournament(t: Tournament | null): void {
  if (t) saved.set(KEY, t);
  else saved.remove(KEY);
}

export const loadTournamentWins = (): number => Math.max(0, Math.floor(Number(saved.get<unknown>(WINS_KEY, 0))) || 0);
export const saveTournamentWins = (n: number): void => saved.set(WINS_KEY, n);
