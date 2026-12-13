import { describe, expect, it } from 'vitest';
import { ELEMENTS } from '../data/elements';
import { RIVALS } from '../data/rivals';
import { applyAction, chooseAiAction, createDuel, legalActions } from './index';
import { clean, deckOf, makeSetup, place, started } from './test-helpers';
import type { DuelSetup, DuelState, Element } from './types';

const PAIRS: Element[][] = ELEMENTS.flatMap((a, i) => ELEMENTS.slice(i + 1).map(b => [a, b]));
const key = (els: Element[]) => els.join('+');

function setupFor(seed: number): { setup: DuelSetup; pairs: [Element[], Element[]] } {
  const a = PAIRS[seed % PAIRS.length]!, b = PAIRS[Math.floor(seed / PAIRS.length) % PAIRS.length]!;
  const rival = RIVALS[seed % RIVALS.length]!;
  const setup = makeSetup({ seed: seed * 7919 + 13 });
  setup.player.deck = deckOf(a);
  setup.rival.deck = deckOf(b);
  setup.rival.ai = { skill: rival.ai.skill, weights: { ...rival.ai.weights } };
  return { setup, pairs: [a, b] };
}

/** Plays a duel to the end with the AI on both sides. Returns the final state. */
function selfPlay(setup: DuelSetup, maxRounds = 60): { state: DuelState; actions: number; maxMs: number } {
  let s = createDuel(setup), actions = 0, perTurn = 0, maxMs = 0;
  while (s.phase !== 'over' && s.round <= maxRounds) {
    const t0 = performance.now();
    const a = chooseAiAction(s);
    maxMs = Math.max(maxMs, performance.now() - t0);
    s = applyAction(s, a).state;
    actions++;
    perTurn = a.type === 'endTurn' ? 0 : perTurn + 1;
    if (perTurn > 40) throw new Error('AI looped within one turn');
  }
  return { state: s, actions, maxMs };
}

describe('AI', () => {
  it('only returns legal actions and plays a lethal Spark', () => {
    const s = clean(started(), ['e2', 'e1'], 3);
    s.e.life = 2;
    const a = chooseAiAction(s);
    expect(legalActions(s)).toContainEqual(a);
    expect(a).toEqual({ type: 'play', handIndex: 0, target: { kind: 'mage', side: 'e' } });
  });

  it('attunes when nothing is playable and the hand is deep', () => {
    const s = clean(started(), ['e7', 's7', 't7', 'g7'], 1);
    expect(chooseAiAction(s).type).toBe('attune');
  });

  it('decides quickly on a busy board', () => {
    const s = clean(started(), ['g2', 'e4', 'x_kindle', 'g4', 's5', 'e2', 'e9', 'g5'], 10);
    for (let i = 0; i < 4; i++) { place(s, 'p', i, 'e3'); place(s, 'e', i + 1, 's4'); }
    const t0 = performance.now();
    chooseAiAction(s);
    expect(performance.now() - t0).toBeLessThan(200);
  });

  it('is deterministic', () => {
    const { setup } = setupFor(5);
    expect(JSON.stringify(selfPlay(setup).state)).toBe(JSON.stringify(selfPlay(setup).state));
  });

  it('200 AI-vs-AI duels all finish within 60 rounds', () => {
    const N = 200;
    let rounds = 0, firstWins = 0, draws = 0, maxMs = 0, attunes = 0, turns = 0;
    const pairStats = new Map<string, { w: number; n: number }>();
    const stat = (k: string) => pairStats.get(k) ?? pairStats.set(k, { w: 0, n: 0 }).get(k)!;
    for (let i = 0; i < N; i++) {
      const { setup, pairs } = setupFor(i);
      const r = selfPlay(setup);
      expect(r.state.phase, `duel ${i} unfinished`).toBe('over');
      rounds += r.state.round;
      maxMs = Math.max(maxMs, r.maxMs);
      turns += r.state.round * 2;
      attunes += Object.values(r.state.p.attune).reduce((x, y) => x + y, 0) + Object.values(r.state.e.attune).reduce((x, y) => x + y, 0);
      if (r.state.winner === 'p') firstWins++;
      if (r.state.winner === 'draw') draws++;
      const [a, b] = pairs;
      stat(key(a)).n++; stat(key(b)).n++;
      if (r.state.winner === 'p') stat(key(a)).w++;
      if (r.state.winner === 'e') stat(key(b)).w++;
    }
    const lines = [
      `AI vs AI over ${N} duels: avg rounds ${(rounds / N).toFixed(1)}, first-player win rate ${(100 * firstWins / N).toFixed(1)}%, draws ${draws}`,
      `attunes per turn ${(attunes / turns).toFixed(2)}, slowest AI decision ${maxMs.toFixed(1)} ms`,
      ...[...pairStats].sort().map(([k, v]) => `  ${k}: ${(100 * v.w / v.n).toFixed(0)}% of ${v.n}`),
    ];
    console.log(lines.join('\n'));
  }, 120_000);
});
