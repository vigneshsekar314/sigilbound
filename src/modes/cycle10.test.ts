// @vitest-environment jsdom
// Cycle 10: match history, the library's seen set and filters, and hotseat rules.
import { beforeEach, describe, expect, it } from 'vitest';
import { CARD_LIST, getCard } from '../data/catalog';
import { applyAction, createDuel, legalActions, mirrorAction, mirrorState, mulliganSide, type DuelResult } from '../engine';
import { filterCards, sourceOf, statusOf } from '../ui/library/LibraryScreen';
import { byOpponent, HISTORY_MAX, loadHistory, recordMatch, statsOf } from './history';
import { loadSeen, noteSeen } from './library';

const res = (winner: DuelResult['winner'], rounds = 10): DuelResult => ({ winner, rounds, playerLife: 5, rivalLife: 0, rivalId: 'pip' });

beforeEach(() => localStorage.clear());

describe('match history', () => {
  it('records newest first, survives reload, caps its length and drops junk', () => {
    let h = recordMatch([], res('player'), 'ladder', 'Pip', 'You', 1);
    h = recordMatch(h, res('rival', 14), 'campaign', 'Marrow', 'You', 2);
    expect(loadHistory().map(r => r.opponent)).toEqual(['Marrow', 'Pip']);
    for (let i = 0; i < HISTORY_MAX + 5; i++) h = recordMatch(h, res('draw'), 'tournament', 'Sable', 'You', 10 + i);
    expect(loadHistory()).toHaveLength(HISTORY_MAX);
    localStorage.setItem('omarchy-game:sigilbound:history', JSON.stringify({ v: 1, records: [{ junk: true }, h[0]] }));
    expect(loadHistory()).toHaveLength(1);
    localStorage.setItem('omarchy-game:sigilbound:history', '{"v":9}');
    expect(loadHistory()).toEqual([]);
  });

  it('derives win rate, average rounds, streaks and per-opponent records', () => {
    let h = recordMatch([], res('rival', 8), 'ladder', 'Pip', 'You', 1);
    h = recordMatch(h, res('player', 10), 'ladder', 'Pip', 'You', 2);
    h = recordMatch(h, res('player', 12), 'ladder', 'Marrow', 'You', 3);
    const st = statsOf(h);
    expect(st).toMatchObject({ played: 3, won: 2, lost: 1, drawn: 0, streak: 2, avgRounds: 10 });
    expect(st.winRate).toBeCloseTo(2 / 3);
    expect(byOpponent(h)[0]).toMatchObject({ opponent: 'Pip', stats: { played: 2, won: 1 } });
  });
});

describe('library', () => {
  it('remembers seen cards across reloads and ignores unknown ids', () => {
    let seen = loadSeen();
    seen = noteSeen(seen, ['e1', 'nope', 'e1']);
    expect([...loadSeen()]).toEqual(['e1']);
    expect(noteSeen(seen, ['e1'])).toBe(seen);
  });

  it('tells owned, seen-but-locked and unseen apart, and filters by text, element, type and status', () => {
    const owned = new Set(['e1', 'e2']), seen = new Set(['e1', 'e2', 'x_kindle']);
    expect(statusOf('e1', owned, seen)).toBe('owned');
    expect(statusOf('x_kindle', owned, seen)).toBe('seen');
    expect(statusOf('t1', owned, seen)).toBe('unseen');
    expect(sourceOf(getCard('x_kindle'))).toMatch(/Pip the Kindler/);
    const f = (q: string, extra = {}) => filterCards(CARD_LIST, { q, el: 'all', type: 'all', status: 'all', ...extra }, owned, seen).map(c => c.id);
    expect(f('spark')).toContain('e2');
    expect(f('brook')).toEqual([]);                                 // unseen cards can't be found by text
    expect(f('', { status: 'seen' })).toEqual(['x_kindle']);
    expect(f('', { el: 'tide', type: 'spell' }).every(id => getCard(id).el === 'tide' && getCard(id).type === 'spell')).toBe(true);
  });
});

describe('hotseat', () => {
  const ai = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
  const deck = CARD_LIST.filter(c => c.el === 'ember' && c.rarity === 'core').flatMap(c => [c.id, c.id]);
  const setup = { seed: 3, hotseat: true, player: { name: 'Ana', deck }, rival: { id: 'hotseat', name: 'Bo', short: 'Bo', deck, ai } };

  it('both players choose their opening hand, first then second, before the first turn', () => {
    let s = createDuel(setup);
    expect(s.names).toEqual({ p: 'Ana', e: 'Bo' });
    expect(mulliganSide(s)).toBe('p');
    s = applyAction(s, { type: 'mulligan', redraw: false }).state;
    expect(s.phase).toBe('mulligan');
    expect(mulliganSide(s)).toBe('e');
    expect(legalActions(s)).toHaveLength(2);
    const before = [...s.e.hand];
    s = applyAction(s, { type: 'mulligan', redraw: true }).state;
    expect(s.phase).toBe('main');
    expect(s.turn).toBe('p');
    expect(s.e.hand).not.toEqual(before);
    expect(s.log.some(l => l.includes('Bo redraws'))).toBe(true);
    expect(s.log.some(l => l.includes('Ana keeps'))).toBe(true);
  });

  it('the second chair sees a mirrored duel and its actions translate back', () => {
    let s = createDuel(setup);
    s = applyAction(s, { type: 'mulligan', redraw: false }).state;
    s = applyAction(s, { type: 'mulligan', redraw: false }).state;
    s = applyAction(s, { type: 'endTurn' }).state;
    expect(s.turn).toBe('e');
    const view = mirrorState(s);
    expect(view.turn).toBe('p');
    expect(view.p.hand).toEqual(s.e.hand);
    const spark = view.p.hand.indexOf('e2');
    const a = mirrorAction({ type: 'play', handIndex: Math.max(0, spark), target: { kind: 'mage', side: 'e' } });
    expect(a).toMatchObject({ target: { side: 'p' } });
    expect(mirrorState(mirrorState(s))).toEqual(s);
  });
});
