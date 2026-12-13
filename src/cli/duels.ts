import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { ELEMENTS } from '../data/elements';
import { getRival } from '../data/rivals';
import { deckBudget, defaultDeck, playerCollection, validateDeck } from '../decks';
import {
  applyAction, chooseAiAction, createDuel, duelResult, legalActions,
  type Action, type DuelResult, type DuelSetup, type DuelStep, type SideId,
} from '../engine';
import { ladderSetup } from '../modes/ladder';

export interface Recording {
  setup: DuelSetup;
  actions: Action[];
}

interface TraceEntry {
  round: number;
  side: SideId;
  action: Action;
  steps: DuelStep[];
}

export const MAX_SEED = 0xffffffff;

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8'));
  } catch (error) {
    throw new Error(`Cannot read ${file === '-' ? 'stdin' : file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function readSetup(value: unknown): DuelSetup {
  if (!object(value) || typeof value.seed !== 'number' || !Number.isInteger(value.seed) || value.seed < 0 || value.seed > MAX_SEED) {
    throw new Error(`Duel setup needs an integer seed from 0 to ${MAX_SEED}`);
  }
  for (const side of ['player', 'rival'] as const) {
    const duelist = value[side];
    if (!object(duelist) || !Array.isArray(duelist.deck) || duelist.deck.some(card => typeof card !== 'string')) {
      throw new Error(`Duel setup needs a ${side}.deck array of card IDs`);
    }
  }
  return value as unknown as DuelSetup;
}

export function readRecording(file: string) {
  const data = readJson(file);
  if (!object(data) || !Array.isArray(data.actions)) throw new Error('Expected a JSON object with setup and actions');
  return { setup: readSetup(data.setup), actions: data.actions as unknown[], expect: data.expect };
}

export function writeRecording(file: string, recording: Recording) {
  writeFileSync(file, JSON.stringify(recording, null, 2) + '\n', { flag: 'wx' });
}

interface SetupOptions {
  file?: string;
  rival?: string;
  elements?: string;
  seed?: number;
}

export function makeSetup({ file, rival, elements, seed }: SetupOptions): DuelSetup {
  if (file !== undefined) {
    if (rival !== undefined || elements !== undefined) throw new Error('--setup cannot be combined with --rival or --elements');
    const setup = readSetup(readJson(file));
    return seed === undefined ? setup : { ...setup, seed };
  }

  const requested = elements === undefined ? ELEMENTS.slice(0, 2) : elements.split(',').map(element => element.trim());
  const selected = requested.map(element => {
    const match = ELEMENTS.find(candidate => candidate === element);
    if (!match) throw new Error(`Unknown element "${element}". Choose from ${ELEMENTS.join(', ')}`);
    return match;
  });
  if (new Set(selected).size !== selected.length) throw new Error('List each element only once');
  const collection = playerCollection([]);
  const budget = deckBudget([]);
  const cards = defaultDeck(selected, collection, budget);
  const validation = validateDeck(cards, collection, budget);
  if (!validation.ok || validation.elements.length !== selected.length) {
    throw new Error(`No legal starter deck for ${selected.join(', ')}. Use --setup to provide a custom deck.`);
  }
  return ladderSetup(getRival(rival ?? 'pip'), cards, seed ?? 1);
}

export function replay(setup: DuelSetup, actions: unknown[], includeTrace: boolean) {
  let state = createDuel(setup);
  const trace: TraceEntry[] = [];
  for (const [index, input] of actions.entries()) {
    const legal = legalActions(state);
    const action = legal.find(candidate => isDeepStrictEqual(candidate, input));
    if (!action) {
      throw new Error(`Action ${index + 1} is illegal at round ${state.round} (${state.turn}, ${state.phase}): ${JSON.stringify(input)}\nLegal actions: ${JSON.stringify(legal)}`);
    }
    const resolved = applyAction(state, action);
    if (includeTrace) trace.push({ round: state.round, side: state.turn, action, steps: resolved.steps });
    state = resolved.state;
  }
  return {
    seed: setup.seed,
    actions: actions.length,
    result: duelResult(state),
    state,
    legalActions: legalActions(state),
    ...(includeTrace ? { trace } : {}),
  };
}

export function checkScenario(report: ReturnType<typeof replay>, expected: unknown) {
  if (!object(expected) || Object.keys(expected).length === 0) throw new Error('Scenarios need at least one JSON Pointer in expect');
  const failures: { path: string; expected: unknown; actual?: unknown; missing: boolean }[] = [];

  for (const [path, value] of Object.entries(expected)) {
    if (!path.startsWith('/') || /~(?![01])/u.test(path)) throw new Error(`Invalid JSON Pointer "${path}"`);
    const keys = path.slice(1).split('/').map(segment => segment.replaceAll('~1', '/').replaceAll('~0', '~'));
    let actual: unknown = report;
    let missing = false;
    for (const key of keys) {
      if (Array.isArray(actual) && /^(0|[1-9]\d*)$/.test(key) && Object.hasOwn(actual, key)) actual = actual[Number(key)];
      else if (object(actual) && Object.hasOwn(actual, key)) actual = actual[key];
      else {
        missing = true;
        break;
      }
    }
    if (missing) failures.push({ path, expected: value, missing });
    else if (!isDeepStrictEqual(actual, value)) failures.push({ path, expected: value, actual, missing });
  }
  return { checked: Object.keys(expected).length, failures };
}

function runMatch(setup: DuelSetup, maxActions: number) {
  let state = createDuel(setup);
  const actions: Action[] = [];
  const turns = { p: 0, e: 0 };
  const attunes = { p: 0, e: 0 };
  while (state.phase !== 'over' && actions.length < maxActions) {
    const action = chooseAiAction(state);
    if (action.type === 'attune') attunes[state.turn]++;
    const resolved = applyAction(state, action);
    for (const { event } of resolved.steps) if (event.type === 'turnStart') turns[event.side]++;
    actions.push(action);
    state = resolved.state;
  }
  return { actions, turns, attunes, result: duelResult(state), rounds: state.round };
}

export function simulate(setup: DuelSetup, count: number, maxActions: number, recordFile?: string) {
  const outcomes = { player: 0, rival: 0, draw: 0, unfinished: 0 };
  const matches: { seed: number; result: DuelResult | null; rounds: number; actions: number }[] = [];
  const turns = { p: 0, e: 0 };
  const attunes = { p: 0, e: 0 };
  if (recordFile !== undefined && count !== 1) throw new Error('Use --count 1 with --record to save one match');
  if (setup.seed + count - 1 > MAX_SEED) throw new Error(`The seed range exceeds ${MAX_SEED}`);

  for (let offset = 0; offset < count; offset++) {
    const matchSetup = { ...setup, seed: setup.seed + offset };
    let match: ReturnType<typeof runMatch>;
    try {
      match = runMatch(matchSetup, maxActions);
    } catch (error) {
      throw new Error(`Simulation failed at seed ${matchSetup.seed}: ${error instanceof Error ? error.message : String(error)}`);
    }
    outcomes[match.result?.winner ?? 'unfinished']++;
    for (const side of ['p', 'e'] as const) {
      turns[side] += match.turns[side];
      attunes[side] += match.attunes[side];
    }
    matches.push({ seed: matchSetup.seed, result: match.result, rounds: match.rounds, actions: match.actions.length });
    if (recordFile !== undefined) writeRecording(recordFile, { setup: matchSetup, actions: match.actions });
  }

  const completed = matches.filter(match => match.result);
  return {
    outcomes,
    winRates: {
      player: completed.length ? outcomes.player / completed.length : null,
      rival: completed.length ? outcomes.rival / completed.length : null,
    },
    averageRounds: completed.length ? completed.reduce((sum, match) => sum + match.rounds, 0) / completed.length : null,
    turns,
    attunes,
    attunesPerTurn: { p: turns.p ? attunes.p / turns.p : 0, e: turns.e ? attunes.e / turns.e : 0 },
    matches,
  };
}
