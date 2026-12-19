// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RIVALS } from '../data/rivals';
import { activeDeck, expandDeck, loadDeckStore, saveDeckStore } from '../decks';
import { applyAction, chooseAiAction, createDuel, mirrorAction, mulliganSide, type Action, type DuelResult, type SideId } from '../engine';
import { ladderSetup, loadLadderProgress } from '../modes/ladder';
import { campaignSetup, createMage } from '../campaign/mage';
import { INTRO } from '../world/world';
import { PUZZLES } from '../data/puzzles';
import { random } from '../platform/rng';
import { saved } from '../platform/storage';
import { DuelScreen } from '../ui/duel/DuelScreen';
import { DuelResultScreen } from '../ui/ladder/DuelResultScreen';
import { App } from './App';

vi.mock(import('../platform/rng'), async importOriginal => ({ ...await importOriginal(), random: vi.fn() }));
// Phaser needs a real canvas; the overworld's rules and React layer are tested without it.
vi.mock('../ui/world/PhaserView', () => ({ PhaserView: () => null }));

const pip = RIVALS[0]!;
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });

function winningReplay() {
  const deck = activeDeck(loadDeckStore([]));
  for (let seed = 1; seed <= 32; seed++) {
    let state = createDuel(ladderSetup(pip, deck.cards, seed));
    const actions: Action[] = [];
    for (let count = 0; state.phase !== 'over' && count < 120; count++) {
      const action: Action = state.phase === 'mulligan' ? { type: 'mulligan', redraw: true } : chooseAiAction(state);
      if (state.turn === 'p') actions.push(action);
      state = applyAction(state, action).state;
    }
    if (state.winner === 'p') return { seed, actions, life: state.p.life };
  }
  throw new Error('Could not find a winning starter-deck replay');
}

async function settle() {
  for (let count = 0; vi.getTimerCount() > 0 && count < 200; count++) {
    await act(async () => { await vi.runOnlyPendingTimersAsync(); });
  }
  expect(vi.getTimerCount()).toBe(0);
}

let rivalShort: string | null = null;   // set by tests whose rival isn't Pip (puzzles)
let youName = 'You';                    // hotseat: the name of whoever holds the device
function targetName(side: SideId) {
  return side === 'p' ? youName : rivalShort ?? pip.short;
}

async function play(action: Action) {
  switch (action.type) {
    case 'mulligan':
      fireEvent.click(button(action.redraw ? 'Redraw once' : 'Keep hand'));
      break;
    case 'endTurn':
      fireEvent.click(button('End turn'));
      if (youName === 'You') expect(button('End turn').disabled).toBe(true);
      break;
    case 'aim':
      fireEvent.click(button(new RegExp(`^You lane ${action.slot + 1},`)));
      fireEvent.click(button(new RegExp(`^${pip.short} lane ${action.target + 1},`)));
      break;
    case 'attune':
    case 'play': {
      const hand = screen.getByRole('group', { name: 'Your hand' });
      fireEvent.click(within(hand).getAllByRole('button')[action.handIndex]!);
      if (action.type === 'attune') fireEvent.click(button('Attune'));
      else if (!action.target) fireEvent.click(button(/^Play /));
      else {
        const { side, kind } = action.target;
        if (kind === 'mage') fireEvent.click(button(new RegExp(`^${targetName(side)} mage,`)));
        else {
          if (kind === 'move') fireEvent.click(button(new RegExp(`^${targetName(side)} lane ${action.target.from + 1},`)));
          fireEvent.click(button(new RegExp(`^${targetName(side)} lane ${action.target.slot + 1},`)));
        }
      }
      break;
    }
  }
  await settle();
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  rivalShort = null;
  youName = 'You';
  cleanup();
  vi.useRealTimers();
});

describe('rival ladder', () => {
  it('plays a seeded duel, unlocks the next rival, and persists the rare once', async () => {
    const replay = winningReplay();
    vi.mocked(random).mockReturnValue(replay.seed / 2 ** 32);
    const view = render(<StrictMode><App /></StrictMode>);
    expect(button(/Old Marrow/).disabled).toBe(true);
    fireEvent.click(button('Start duel'));
    expect(within(screen.getByRole('group', { name: 'Pip lanes' })).getAllByRole('button')).toHaveLength(6);
    expect(within(screen.getByRole('group', { name: 'You lanes' })).getAllByRole('button')).toHaveLength(6);
    expect(screen.queryByRole('group', { name: /Pip.*hand/i })).toBeNull();
    for (const action of replay.actions) await play(action);
    expect(screen.getByRole('heading', { name: 'Victory' })).toBeTruthy();
    expect(screen.getByText(String(replay.life), { selector: 'dd' })).toBeTruthy();
    expect(screen.getByText(/Old Marrow unlocked/)).toBeTruthy();
    expect(loadLadderProgress()).toEqual(['pip']);

    fireEvent.click(button('Rematch'));
    for (const action of replay.actions) await play(action);
    expect(screen.getByRole('heading', { name: 'Victory' })).toBeTruthy();
    expect(screen.queryByText(/added to your collection/)).toBeNull();
    expect(loadLadderProgress()).toEqual(['pip']);
    fireEvent.click(button('Back to rivals'));
    expect(button(/Old Marrow/).disabled).toBe(false);

    view.unmount();
    render(<App />);
    expect(button(/Old Marrow/).disabled).toBe(false);
    fireEvent.click(button('Build deck'));
    expect(screen.getByText('Kindle')).toBeTruthy();
  }, 15_000);

  it('rejects an invalid active deck and saves edits across reloads', () => {
    const store = loadDeckStore([]);
    store.slots[1] = { name: 'Workshop', cards: { e1: 1 } };
    saveDeckStore(store);
    const view = render(<App />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Active deck' }), { target: { value: '1' } });
    expect(button('Start duel').disabled).toBe(true);
    expect(screen.getByText('Too few cards: 1 / 20')).toBeTruthy();
    fireEvent.click(button('Build deck'));
    const name = screen.getByLabelText('Deck name');
    fireEvent.change(name, { target: { value: 'New workshop' } });
    fireEvent.blur(name);
    fireEvent.click(button(/^Done/));
    view.unmount();

    render(<App />);
    expect(screen.getByRole<HTMLOptionElement>('option', { name: '2. New workshop' }).selected).toBe(true);
    expect(button('Start duel').disabled).toBe(true);
  });

  it.each([
    { version: undefined, cleared: ['pip', 'archon'] },
    { version: 2, cleared: ['pip', 'nerissa'] },
  ])('migrates indexed ladder progress from legacy version $version', ({ version, cleared }) => {
    saved.set('progress', { v: version, beaten: [true, false, false, false, false, true] });
    const legacyDuel = { npc: 5, p: { hand: ['e1'] }, e: { lanes: [] } };
    saved.set('state', legacyDuel);
    render(<App />);
    expect(saved.get('ladderProgress', null)).toEqual({ v: 1, beaten: cleared });
    expect(saved.get('state', null)).toEqual(legacyDuel);
    expect(screen.getByRole('heading', { name: 'Rival ladder' })).toBeTruthy();
  });

  it.each([
    { title: 'Defeat', rivalLife: 2, winner: 'rival' },
    { title: 'Draw', rivalLife: 1, winner: 'draw' },
  ])('renders the $title result after the final event', async ({ title, rivalLife, winner }) => {
    const setup = ladderSetup(pip, {}, 23);
    setup.player.life = 1;
    setup.rival = { ...setup.rival, deck: [], life: rivalLife, modifiers: {} };
    setup.rules = { startHandFirst: 0, startHandSecond: 1 };
    const report = vi.fn();

    function ResultFlow() {
      const [result, setResult] = useState<DuelResult | null>(null);
      return result ? (
        <DuelResultScreen result={result} rival={pip} firstWin={false} onContinue={() => {}} onRematch={() => {}} />
      ) : (
        <DuelScreen setup={setup} onComplete={next => { report(next); setResult(next); }}
          muted onToggleMute={() => {}} onLeave={() => {}} />
      );
    }

    render(<ResultFlow />);
    await play({ type: 'mulligan', redraw: false });
    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    expect(report).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ winner }));
    expect(screen.queryByText(/added to your collection/)).toBeNull();
  });
});

describe('campaign', () => {
  it('creates a mage, walks to Pip, wins for XP, a level and a card, picks a perk, and keeps it all after reload', async () => {
    // find a seed where the AI, playing the new mage's deck, beats Pip
    let found: { seed: number; actions: Action[] } | null = null;
    for (let n = 1; n <= 40 && !found; n++) {
      const seed = n * 7919;
      const mage = createMage({ name: 'Ilsa', portrait: 0, affinity: 'ember', seed: Math.floor(seed / 2 ** 32 * 2 ** 31) });
      let state = createDuel(campaignSetup(mage, 'vale-pip', seed));
      const actions: Action[] = [];
      for (let count = 0; state.phase !== 'over' && count < 300; count++) {
        const action: Action = state.phase === 'mulligan' ? { type: 'mulligan', redraw: false } : chooseAiAction(state);
        if (state.turn === 'p') actions.push(action);
        state = applyAction(state, action).state;
      }
      if (state.winner === 'p') found = { seed, actions };
    }
    expect(found).not.toBeNull();
    vi.mocked(random).mockReturnValue(found!.seed / 2 ** 32);
    const view = render(<App />);
    fireEvent.click(button('Campaign'));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ilsa' } });
    fireEvent.click(button('Create mage'));
    // the intro, then out of Emberford and along the Ember Road until Pip spots the mage
    expect(screen.getByRole('heading', { name: 'Emberford' })).toBeTruthy();
    const stage = screen.getByLabelText(/Overworld/);
    for (let i = 0; i < INTRO.length; i++) fireEvent.keyDown(stage, { key: ' ' });
    expect(screen.queryByRole('dialog')).toBeNull();
    for (let i = 0; i < 10; i++) fireEvent.keyDown(stage, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'The Ember Road' })).toBeTruthy();
    for (let i = 0; i < 4; i++) fireEvent.click(button('Move right'));
    expect(screen.getByRole('dialog', { name: 'Pip the Kindler' })).toBeTruthy();
    fireEvent.click(button('Duel!'));
    for (const action of found!.actions) await play(action);
    // back on the road where the duel began, paid once
    expect(screen.getByRole('heading', { name: 'The Ember Road' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Victory!.*\+40 XP.*level up.*learned Kindle/);
    fireEvent.click(button('Mage sheet (perk!)'));
    expect(screen.getByText(/Level 2 ·/)).toBeTruthy();
    fireEvent.click(screen.getByRole('heading', { name: /choose a perk/ }).parentElement!.querySelector('button')!);
    expect(screen.getByText(/Perks: (?!none)/)).toBeTruthy();
    view.unmount();
    render(<App />);
    fireEvent.click(button('Campaign'));
    expect(screen.getByRole('heading', { name: 'The Ember Road' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();          // the intro is not replayed
    fireEvent.click(button('Mage sheet'));
    expect(screen.getByText(/Level 2 ·/)).toBeTruthy();
    expect(screen.getByText(/Pip the Kindler ✓/)).toBeTruthy();
  });

  it('buys a card from the town trader', () => {
    render(<App />);
    fireEvent.click(button('Campaign'));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ilsa' } });
    fireEvent.click(button('Create mage'));
    const stage = screen.getByLabelText(/Overworld/);
    for (let i = 0; i < INTRO.length; i++) fireEvent.keyDown(stage, { key: 'Enter' });
    // from (9,6): up to row 4, right to column 14, face up at Tamsin (14,3)
    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp', 'e']) fireEvent.keyDown(stage, { key });
    expect(screen.getByRole('dialog', { name: 'Tamsin the trader' })).toBeTruthy();
    fireEvent.keyDown(stage, { key: 'e' });
    fireEvent.click(screen.getByRole('button', { name: /^Buy Spark Wisp for 25 gold/ }));
    expect(screen.getByRole('alert').textContent).toBe('Bought Spark Wisp.');
    expect(screen.getByText(/level 1 · 25 gold/)).toBeTruthy();
    // Esc from inside the stall (focus is on the Buy button) closes it, and the journey goes on
    fireEvent.keyDown(screen.getAllByRole('button', { name: /^Buy / })[0]!, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: "Tamsin the trader's stall" })).toBeNull();
    fireEvent.keyDown(stage, { key: 'e' });
    fireEvent.keyDown(stage, { key: 'e' });
    fireEvent.click(button('Leave (Esc)'));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(stage, { key: 'ArrowDown' });
    expect(screen.getByRole('heading', { name: 'Emberford' })).toBeTruthy();
  });
});

describe('hotseat', () => {
  it('two players finish a duel on one device, each seeing only their own hand, without touching the ladder', async () => {
    const deck = expandDeck(activeDeck(loadDeckStore([])).cards);
    const ai = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
    const seed = 4242;
    let state = createDuel({ seed, hotseat: true, context: 'hotseat',
      player: { name: 'Ana', deck }, rival: { id: 'hotseat', name: 'Bo', short: 'Bo', deck, ai } });
    const script: { side: SideId; action: Action }[] = [];
    for (let n = 0; state.phase !== 'over' && n < 400; n++) {
      const side = state.phase === 'mulligan' ? mulliganSide(state) : state.turn;
      const action: Action = state.phase === 'mulligan' ? { type: 'mulligan', redraw: false } : chooseAiAction(state);
      script.push({ side, action });
      state = applyAction(state, action).state;
    }
    expect(state.phase).toBe('over');
    vi.mocked(random).mockReturnValue(seed / 2 ** 32);
    render(<App />);
    fireEvent.click(button('Hotseat'));
    fireEvent.change(screen.getAllByLabelText('Name')[0]!, { target: { value: 'Ana' } });
    fireEvent.change(screen.getAllByLabelText('Name')[1]!, { target: { value: 'Bo' } });
    fireEvent.click(button('Start duel'));
    let chair: SideId | null = null, handoffs = 0;
    for (const { side, action } of script) {
      if (side !== chair) {
        // the outgoing hand is gone before the device changes hands
        expect(screen.queryByRole('group', { name: 'Your hand' })).toBeNull();
        fireEvent.click(button(`I'm ${side === 'p' ? 'Ana' : 'Bo'}: show my hand`));
        chair = side;
        handoffs++;
        youName = side === 'p' ? 'Ana' : 'Bo';
        rivalShort = side === 'p' ? 'Bo' : 'Ana';
      }
      await play(side === 'e' ? mirrorAction(action) : action);
    }
    expect(handoffs).toBeGreaterThan(4);
    expect(screen.getByRole('status').textContent).toMatch(state.winner === 'draw' ? /draw/ : new RegExp(`${state.winner === 'p' ? 'Ana' : 'Bo'} wins`));
    expect(loadLadderProgress()).toEqual([]);
    fireEvent.click(button('Back to rivals'));
    fireEvent.click(button('History'));
    expect(screen.getByRole('table', { name: 'Latest duels' }).textContent).toMatch(/Ana vs Bo.*Hotseat/);
  });
});

describe('library and history', () => {
  it('a ladder duel records history and marks the rival\'s cards seen but locked, after reload', async () => {
    const replay = winningReplay();
    vi.mocked(random).mockReturnValue(replay.seed / 2 ** 32);
    const view = render(<App />);
    fireEvent.click(button('Start duel'));
    for (const action of replay.actions) await play(action);
    view.unmount();
    render(<App />);
    fireEvent.click(button('History'));
    expect(screen.getByText(/1 duels · 1 won/)).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Latest duels' }).textContent).toMatch(/Pip the Kindler.*Ladder.*Won/);
    fireEvent.click(button('Back to rivals'));
    fireEvent.click(button('Library'));
    expect(screen.getByText(/seen but locked/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'unseen' } });
    expect(screen.getAllByRole('listitem', { name: /^Unseen/ }).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'owned' } });
    fireEvent.change(screen.getByLabelText('Search cards'), { target: { value: 'Kindle' } });
    expect(screen.getByRole('listitem', { name: 'Kindle, owned' })).toBeTruthy();   // the first-win reward
    fireEvent.click(button('Bestiary'));
    expect(screen.getByRole('heading', { name: /^Drake/ })).toBeTruthy();
  });
});

describe('puzzles', () => {
  it('fails a wrong line with a hint, retries from the same position, solves it and remembers', async () => {
    const def = PUZZLES[0]!;
    rivalShort = def.rivalName;
    render(<App />);
    fireEvent.click(button('Puzzles'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[0]!);
    expect(screen.getByRole('heading', { name: def.title })).toBeTruthy();
    expect(screen.getByText(def.goal)).toBeTruthy();
    // Gust into the lane the Ward guards, then Spark: one short
    await play({ type: 'play', handIndex: 0, target: { kind: 'move', side: 'p', from: 0, slot: 3 } });
    await play({ type: 'play', handIndex: 0, target: { kind: 'mage', side: 'e' } });
    fireEvent.click(button('End turn'));
    await settle();
    expect(screen.getByRole('status').textContent).toMatch(/Not quite.*Hint/);
    fireEvent.click(button('Try again'));
    expect(screen.getByRole('button', { name: new RegExp(`^${def.rivalName} mage, ${def.rival.life} life`) })).toBeTruthy();
    for (const action of def.solution.slice(0, -1)) await play(action);
    fireEvent.click(button('End turn'));
    await settle();
    expect(screen.getByRole('status').textContent).toMatch(/Solved!/);
    expect(screen.getByText(/Solved 1\/3/)).toBeTruthy();
    cleanup();
    render(<App />);
    fireEvent.click(button('Puzzles'));
    expect(screen.getByText(/Solved 1\/3/)).toBeTruthy();
  });
});

describe('duel screen', () => {
  it('shows lane terrain and the boss telegraph, marking the threatened lane', () => {
    const setup = { ...ladderSetup(pip, activeDeck(loadDeckStore([])).cards, 9), terrain: [null, 'ley', 'ruins', null, 'bog', null] as const };
    const state = createDuel({ ...setup, terrain: [...setup.terrain], rival: { ...setup.rival, boss: 'morrow' } });
    state.phase = 'main';
    state.boss!.intent = { spell: 'tidalCrash', lane: 4 };
    render(<DuelScreen initial={state} onComplete={() => {}} onLeave={() => {}} muted onToggleMute={() => {}} />);
    expect(button(/^You lane 2 \(Ley Line\)/)).toBeTruthy();
    expect(button(new RegExp(`^${pip.short} lane 3 \\(Ruins\\)`))).toBeTruthy();
    expect(button(/^You lane 5 \(Bog\) \(threatened\)/)).toBeTruthy();
    expect(screen.getByRole('note', { name: 'Boss telegraph' }).textContent).toMatch(/Next turn.*Tidal Crash: 3 damage.*lane 5/);
  });

  it('aims a Volley unit by clicking it and then an enemy unit, and shows school charge', async () => {
    const setup = ladderSetup(pip, {}, 5);
    setup.player = { name: 'You', deck: ['ho1', 'ho1', 'e1', 'e1', 'e1', 'e1'], school: 'holy', modifiers: { startingUnits: [{ slot: 0, card: 'el1' }] } };
    setup.rival = { ...setup.rival, deck: ['e1', 'e1', 'e1', 'e1', 'e1', 'e1'], modifiers: { startingUnits: [{ slot: 2, card: 's7' }, { slot: 4, card: 'e1' }] } };
    render(<DuelScreen setup={setup} onComplete={() => {}} muted onToggleMute={() => {}} onLeave={() => {}} />);
    await play({ type: 'mulligan', redraw: false });
    expect(screen.getByText('Holy')).toBeTruthy();
    fireEvent.click(button(/^You lane 1, Elf Archer/));
    expect(screen.getByText(/to Volley/)).toBeTruthy();
    expect(button(/^Pip lane 1,/).disabled).toBe(true);
    expect(button(/^Pip lane 3,/).disabled).toBe(false);
    fireEvent.click(button(/^Pip lane 5,/));
    await settle();
    expect(button(/^You lane 1, Elf Archer/).getAttribute('aria-label')).toMatch(/Aim 5/);
  });
});

describe('tournament', () => {
  it('starts a run, plays a round with 30 life, and resumes after reload without touching the ladder', async () => {
    vi.mocked(random).mockReturnValue(0.37);
    const view = render(<App />);
    fireEvent.click(button('Tournament'));
    fireEvent.click(button('New tournament'));
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText(/Round 1 of 5/)).toBeTruthy();
    fireEvent.click(button('Start round 1'));
    expect(screen.getAllByText('30').length).toBeGreaterThan(0);
    await play({ type: 'mulligan', redraw: false });
    vi.spyOn(window, 'confirm').mockReturnValue(true);   // leaving scores nothing
    fireEvent.click(button('Leave duel'));
    expect(screen.getByText(/Round 1 of 5/)).toBeTruthy();

    view.unmount();
    render(<App />);
    fireEvent.click(button('Tournament'));
    expect(screen.getByText(/Round 1 of 5/)).toBeTruthy();
    expect(loadLadderProgress()).toEqual([]);
  });
});
