// Seeded randomness. Every random choice in the game goes through an Rng so a #seed=N launch (and
// tests) replay exactly. The engine never calls Math.random.
import { launchParam } from './params';

export type Rng = () => number;   // returns [0, 1)

/** mulberry32: small, fast, good enough for games. */
export function createRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** True when the game was launched with #seed=N (a replay: don't save mid-duel state). */
export const FIXED_SEED = launchParam('seed') !== null;

/** The app-wide rng, seeded from #seed or the clock. */
export const random: Rng = createRng(Number(launchParam('seed') ?? Date.now()));

export function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items;
}
