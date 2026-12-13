import { spawnSync } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { applyAction, createDuel, duelResult, legalActions, type Action, type DuelSetup } from '../engine';

const runner = fileURLToPath(new URL('./run.mjs', import.meta.url));
const fixture = fileURLToPath(new URL('./examples/ward.json', import.meta.url));
const ward = JSON.parse(readFileSync(fixture, 'utf8')) as { setup: DuelSetup; actions: Action[]; expect: Record<string, unknown> };
const scratch: string[] = [];

function invoke(args: string[], input = '') {
  const dir = tempDirectory();
  const stdin = join(dir, 'stdin');
  const stdout = join(dir, 'stdout');
  const stderr = join(dir, 'stderr');
  writeFileSync(stdin, input);
  const stdio = [openSync(stdin, 'r'), openSync(stdout, 'w'), openSync(stderr, 'w')];
  try {
    const result = spawnSync(process.execPath, [runner, ...args], { stdio, timeout: 10_000 });
    if (result.error) throw result.error;
    return { status: result.status, stdout: readFileSync(stdout, 'utf8'), stderr: readFileSync(stderr, 'utf8') };
  } finally {
    stdio.forEach(closeSync);
  }
}

function tempDirectory() {
  const path = mkdtempSync(join(tmpdir(), 'sigilbound-cli-'));
  scratch.push(path);
  return path;
}

afterEach(() => {
  for (const path of scratch.splice(0)) rmSync(path, { recursive: true });
});

describe('Sigilbound CLI', () => {
  it('reports exactly the state and snapshots produced by the engine', () => {
    let state = createDuel(ward.setup);
    const steps = [];
    for (const action of ward.actions) {
      const applied = applyAction(state, action);
      steps.push(applied.steps);
      state = applied.state;
    }

    const result = invoke(['scenario', fixture, '--json', '--trace']);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.checks).toEqual({ checked: 3, failures: [] });
    expect(report.legalActions).toEqual(legalActions(state));
    expect(report.result).toEqual(duelResult(state));
    expect(report.state).toEqual(state);
    expect(report.trace.map((entry: { steps: unknown }) => entry.steps)).toEqual(steps);
  });

  it('returns distinct errors for incorrect assertions and illegal actions', () => {
    const incorrect = { ...ward, expect: { '/state/e/life': 39, '/state/nonexistent': null } };
    const failed = invoke(['scenario', '-', '--json'], JSON.stringify(incorrect));
    expect(failed.status).toBe(1);
    expect(JSON.parse(failed.stdout).checks.failures).toEqual([
      { path: '/state/e/life', expected: 39, actual: 40, missing: false },
      { path: '/state/nonexistent', expected: null, missing: true },
    ]);

    const invalid = invoke(['replay', '-'], JSON.stringify({ ...ward, actions: [{ type: 'madeUpAction' }] }));
    expect(invalid.status).toBe(2);
    expect(invalid.stderr).toContain('Action 1 is illegal');
    expect(invalid.stderr).toContain('Legal actions: [{"type":"mulligan"');
  });

  it('plays a terminal duel to completion and replays its recording', () => {
    const dir = tempDirectory();
    const setupFile = join(dir, 'setup.json');
    const recording = join(dir, 'recording.json');
    const setup: DuelSetup = {
      ...ward.setup,
      player: { name: 'Player', deck: ['e2'] },
      rival: { ...ward.setup.rival, life: 2, modifiers: {} },
      rules: { ...ward.setup.rules, startHandFirst: 1 },
    };
    writeFileSync(setupFile, JSON.stringify(setup));
    const played = invoke(['play', '--setup', setupFile, '--record', recording], '1\n1\n');
    expect(played.status).toBe(0);
    expect(played.stdout).toContain('Player wins in round 1');

    const replayed = invoke(['replay', recording, '--json']);
    expect(replayed.status).toBe(0);
    expect(JSON.parse(replayed.stdout)).toMatchObject({ actions: 2, result: { winner: 'player', rivalLife: 0 } });
  });

  it('reports unfinished simulation seeds and saves a reproducible match', () => {
    const recording = join(tempDirectory(), 'match.json');
    const limited = invoke(['simulate', '--count', '2', '--seed', '7', '--max-actions', '1', '--json']);
    expect(limited.status).toBe(1);
    expect(JSON.parse(limited.stdout)).toMatchObject({
      outcomes: { unfinished: 2 }, matches: [{ seed: 7, result: null }, { seed: 8, result: null }],
    });

    const simulated = invoke(['simulate', '--count', '1', '--seed', '7', '--record', recording, '--json']);
    expect(simulated.status).toBe(0);
    const { matches } = JSON.parse(simulated.stdout);
    const replayed = invoke(['replay', recording, '--json']);
    expect(replayed.status).toBe(0);
    expect(JSON.parse(replayed.stdout)).toMatchObject({ seed: 7, actions: matches[0].actions, result: matches[0].result });
  });
});
