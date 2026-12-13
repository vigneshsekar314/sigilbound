import { parseArgs } from 'node:util';
import { CARD_LIST } from '../data/catalog';
import { ELEMENTS } from '../data/elements';
import { RIVALS } from '../data/rivals';
import { checkScenario, makeSetup, MAX_SEED, readRecording, replay, simulate } from './duels';
import { describeAction, describeResult, describeState } from './format';
import { play } from './play';

const HELP = `Sigilbound CLI

Usage: npm run --silent cli -- <command> [options]

  play       Play a duel against the AI with numbered legal actions.
  replay     Run a recording and inspect the final state and legal actions.
  scenario   Run a recording and check the assertions in its expect object.
  simulate   Run AI vs AI across consecutive seeds and report results.
  catalog    List current card IDs, elements, and rival IDs.

  replay <file|-> [--json] [--trace]
  scenario <file|-> [--json] [--trace]
  play [--seed N] [--rival ID] [--elements LIST] [--record FILE]
  simulate [--count N] [--seed N] [--rival ID] [--elements LIST] [--json]
  catalog [--json]

  play and simulate accept --setup FILE instead of --rival and --elements.
  Both accept --max-actions N (default 1000). Use --record FILE with
  simulate --count 1 to save a replay. Recording files must be new.
  For --elements, separate element IDs with commas. The default uses the
  first two catalog elements against Pip, starting at seed 1.
  With --trace, JSON includes the engine's per-event state snapshots.
`;

const jsonOption = { json: { type: 'boolean' } } as const;
const duelOptions = {
  seed: { type: 'string' },
  rival: { type: 'string' },
  elements: { type: 'string' },
  setup: { type: 'string' },
  record: { type: 'string' },
  'max-actions': { type: 'string' },
} as const;

function integer(value: string, flag: string, min: number, max = Number.MAX_SAFE_INTEGER) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < min || number > max) {
    throw new Error(`--${flag} must be an integer from ${min} to ${max}`);
  }
  return number;
}

function printJson(value: unknown) {
  console.log(JSON.stringify(value, null, 2));
}

export async function runCli(args: string[]): Promise<number> {
  const [command, ...rest] = args;
  if (!command || command === 'help' || args.includes('--help') || args.includes('-h')) {
    console.log(HELP);
    return 0;
  }

  try {
    switch (command) {
      case 'catalog': {
        const { values } = parseArgs({ args: rest, options: jsonOption });
        if (values.json) printJson({ elements: ELEMENTS, cards: CARD_LIST, rivals: RIVALS });
        else {
          console.log(`Elements: ${ELEMENTS.join(', ')}`);
          console.log(`Rivals: ${RIVALS.map(rival => `${rival.id} (${rival.name})`).join(', ')}`);
          for (const card of CARD_LIST) console.log(`${card.id.padEnd(13)} ${card.name} · ${card.el} ${card.type} · ${card.cost} mana`);
        }
        return 0;
      }
      case 'replay':
      case 'scenario': {
        const { values, positionals } = parseArgs({
          args: rest, allowPositionals: true, options: { ...jsonOption, trace: { type: 'boolean' } },
        });
        if (positionals.length !== 1) throw new Error(`${command} needs one JSON file or - for stdin`);
        const recording = readRecording(positionals[0]!);
        const report = replay(recording.setup, recording.actions, Boolean(values.trace || command === 'scenario'));
        const checks = command === 'scenario' ? checkScenario(report, recording.expect) : undefined;
        if (!values.trace) delete report.trace;

        if (values.json) printJson({ ...report, ...(checks ? { checks } : {}) });
        else {
          for (const entry of report.trace ?? []) {
            console.log(`Round ${entry.round} · ${entry.side} · ${JSON.stringify(entry.action)}`);
            for (const step of entry.steps) console.log(`  ${JSON.stringify(step.event)}`);
          }
          console.log(`Seed ${report.seed} · ${report.actions} actions · ${describeResult(report.result)}\n${describeState(report.state, true)}`);
          if (!report.result) {
            console.log('Legal actions:');
            for (const action of report.legalActions) console.log(`  ${describeAction(report.state, action)}`);
          }
          if (checks) {
            console.log(`${checks.checked - checks.failures.length}/${checks.checked} assertions passed.`);
            for (const failure of checks.failures) {
              console.error(`${failure.path}: expected ${JSON.stringify(failure.expected)}, got ${failure.missing ? 'a missing value' : JSON.stringify(failure.actual)}`);
            }
          }
        }
        return checks?.failures.length ? 1 : 0;
      }
      case 'play':
      case 'simulate': {
        const { values } = parseArgs({
          args: rest, options: { ...duelOptions, ...jsonOption, count: { type: 'string' } },
        });
        if (command === 'play' && (values.json || values.count !== undefined)) throw new Error('--json and --count are for simulate');
        if (command === 'play' && values.setup === '-') throw new Error('Interactive play needs a setup file so stdin stays available for actions');
        const seed = values.seed === undefined ? undefined : integer(values.seed, 'seed', 0, MAX_SEED);
        const setup = makeSetup({ file: values.setup, rival: values.rival, elements: values.elements, seed });
        const maxActions = integer(values['max-actions'] ?? '1000', 'max-actions', 1);
        if (command === 'play') return await play(setup, maxActions, values.record);

        const count = integer(values.count ?? '10', 'count', 1);
        const report = simulate(setup, count, maxActions, values.record);
        if (values.json) printJson(report);
        else {
          const { outcomes, winRates, attunesPerTurn, averageRounds } = report;
          const percent = (rate: number | null) => rate === null ? 'n/a' : `${(rate * 100).toFixed(1)}%`;
          console.log(`${count} matches · seeds ${setup.seed}–${setup.seed + count - 1}`);
          console.log(`Player wins ${outcomes.player} (${percent(winRates.player)}) · Rival wins ${outcomes.rival} (${percent(winRates.rival)}) · Draws ${outcomes.draw} · Unfinished ${outcomes.unfinished}`);
          console.log(`Average completed rounds ${averageRounds?.toFixed(1) ?? 'n/a'} · Attunes per turn: player ${attunesPerTurn.p.toFixed(2)}, rival ${attunesPerTurn.e.toFixed(2)}`);
          if (outcomes.unfinished) console.error(`Stopped at ${maxActions} actions for seeds: ${report.matches.filter(match => !match.result).map(match => match.seed).join(', ')}`);
        }
        return report.outcomes.unfinished ? 1 : 0;
      }
      default:
        throw new Error(`Unknown command "${command}". Run with --help for usage.`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}
