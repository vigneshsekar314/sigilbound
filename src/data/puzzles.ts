// Curated puzzle duels. Each has one objective, a fixed position and a verified solution
// (src/engine/puzzle.test.ts plays it, and the solver checks that ending the turn alone fails).
import type { PuzzleDef } from '../engine/puzzle';

const empty = <T>(n = 6): (T | null)[] => Array.from({ length: n }, () => null);
const lanes = <T>(entries: Record<number, T>): (T | null)[] => empty<T>().map((_, i) => entries[i] ?? null);

export const PUZZLES: PuzzleDef[] = [
  {
    id: 'through-the-gap',
    title: 'Through the Gap',
    goal: 'Win this turn.',
    hint: 'Ward guards the empty lanes beside it. Find a lane it cannot reach.',
    objective: { kind: 'winThisTurn' },
    seed: 11,
    rivalName: 'Warden Oke',
    player: {
      life: 12, mana: 2, hand: ['g2', 'e2'], deck: ['s1'],
      slots: lanes({ 0: { card: 'e3', ready: true }, 1: { card: 'f1', ready: true } }),
    },
    rival: {
      life: 5,
      slots: lanes({ 0: { card: 's1' }, 1: { card: 's1' }, 2: { card: 's10' } }),
    },
    solution: [
      { type: 'play', handIndex: 0, target: { kind: 'move', side: 'p', from: 0, slot: 4 } },
      { type: 'play', handIndex: 0, target: { kind: 'mage', side: 'e' } },
      { type: 'endTurn' },
    ],
  },
  {
    id: 'cold-arithmetic',
    title: 'Cold Arithmetic',
    goal: 'Win this turn.',
    hint: 'Icicle hits a frozen unit twice as hard. Clear the lane first.',
    objective: { kind: 'winThisTurn' },
    seed: 12,
    rivalName: 'Frostbitten Ada',
    player: {
      life: 10, mana: 3, hand: ['f3', 'f2', 'f6'],
      slots: lanes({ 2: { card: 'f7', ready: true } }),
    },
    rival: {
      life: 3,
      slots: lanes({ 2: { card: 'f1', hp: 4 } }),
    },
    solution: [
      { type: 'play', handIndex: 1, target: { kind: 'slot', side: 'e', slot: 2 } },
      { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'e', slot: 2 } },
      { type: 'endTurn' },
    ],
  },
  {
    id: 'bogged-down',
    title: 'Bogged Down',
    goal: 'Win this turn.',
    hint: 'Nothing leaves a Bog. Ruins give Ward to whoever stands there, friend or foe.',
    objective: { kind: 'winThisTurn' },
    seed: 13,
    rivalName: 'Marsh-witch Hel',
    terrain: ['bog', null, 'ruins', null, null, null],
    player: {
      life: 9, mana: 4, hand: ['g2', 't3', 'e2', 'g5'], deck: ['s1'],
      slots: lanes({ 0: { card: 'e3', ready: true }, 3: { card: 'f1', ready: true } }),
    },
    rival: {
      life: 6,
      slots: lanes({ 0: { card: 's1' }, 2: { card: 's1' } }),
    },
    solution: [
      { type: 'play', handIndex: 1, target: { kind: 'slot', side: 'e', slot: 0 } },
      { type: 'play', handIndex: 0, target: { kind: 'move', side: 'p', from: 3, slot: 5 } },
      { type: 'play', handIndex: 0, target: { kind: 'mage', side: 'e' } },
      { type: 'endTurn' },
    ],
  },
];

export const getPuzzle = (id: string): PuzzleDef | undefined => PUZZLES.find(p => p.id === id);
