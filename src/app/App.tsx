import { useEffect, useState } from 'react';
import { RIVALS } from '../data/rivals';
import { deckBudget, loadDeckStore, playerCollection, saveDeckStore, validateDeck, type DeckStore } from '../decks';
import type { DuelResult, DuelSetup } from '../engine';
import { isRivalUnlocked, ladderSetup, loadLadderProgress, recordLadderResult, saveLadderProgress } from '../modes/ladder';
import {
  isDone, loadTournament, loadTournamentWins, newTournament, nextOpponent, recordRound, champion,
  saveTournament, saveTournamentWins, tournamentSetup, type Tournament,
} from '../modes/tournament';
import { random } from '../platform/rng';
import { isMuted, toggleMute, unlockSound } from '../platform/sound';
import { DeckBuilder } from '../ui/deckbuilder/DeckBuilder';
import { DuelScreen } from '../ui/duel/DuelScreen';
import { DuelResultScreen } from '../ui/ladder/DuelResultScreen';
import { LadderScreen } from '../ui/ladder/LadderScreen';
import { TournamentScreen } from '../ui/tournament/TournamentScreen';
import { CampaignHub, describeReport, MageCreation } from '../ui/campaign/CampaignScreen';
import { campaignSetup, choosePerk, createMage, deckBudgetOf, encounter, mageCollection, type Mage } from '../campaign/mage';
import { applyDuelResult, type GrantReport } from '../campaign/rewards';
import { loadMage, saveMage } from '../campaign/store';
import type { PerkId } from '../campaign/data';
import { OverworldScreen } from '../ui/world/OverworldScreen';
import { PuzzleScreen } from '../ui/puzzles/PuzzleScreen';
import { loadSolved, markSolved } from '../modes/puzzles';
import { getPuzzle } from '../data/puzzles';
import { createPuzzle } from '../engine';
import { afterDuel, newWorld, type WorldState } from '../world/world';

type Screen =
  | { view: 'ladder' }
  | { view: 'builder'; back: 'ladder' | 'tournament' }
  | { view: 'tournament' }
  | { view: 'tournamentDuel'; setup: DuelSetup; round: number }
  | { view: 'duel'; setup: DuelSetup }
  | { view: 'result'; result: DuelResult; firstWin: boolean }
  | { view: 'campaign' }
  | { view: 'campaignBuilder' }
  | { view: 'campaignDuel'; setup: DuelSetup; encounterId: string; from: 'campaign' | 'world' }
  | { view: 'world' }
  | { view: 'puzzles' }
  | { view: 'puzzleDuel'; id: string; attempt: number };

export function App() {
  const [beaten, setBeaten] = useState(loadLadderProgress);
  const [store, setStore] = useState(() => loadDeckStore(beaten));
  const [selected, setSelected] = useState(() => {
    const next = RIVALS.findIndex((rival, index) => !beaten.includes(rival.id) && isRivalUnlocked(index, beaten));
    return Math.max(0, next);
  });
  const [tournament, setTournament] = useState<Tournament | null>(loadTournament);
  const [tournamentWins, setTournamentWins] = useState(loadTournamentWins);
  const [screen, setScreen] = useState<Screen>({ view: 'ladder' });
  const [muted, setMuted] = useState(isMuted);
  const [mage, setMage] = useState<Mage | null>(loadMage);
  const [solvedPuzzles, setSolvedPuzzles] = useState(loadSolved);
  const [lastPuzzle, setLastPuzzle] = useState<{ id: string; solved: boolean } | null>(null);
  const [puzzleAttempts, setPuzzleAttempts] = useState(0);
  const [campaignReport, setCampaignReport] = useState<{ title: string; report: GrantReport } | null>(null);
  const [soundReady, setSoundReady] = useState(false);
  const collection = playerCollection(beaten);
  const budget = deckBudget(beaten);
  const deck = store.slots[store.active];
  const validation = validateDeck(deck?.cards ?? {}, collection, budget);
  const rival = RIVALS[selected] ?? RIVALS[0]!;

  useEffect(() => { saveLadderProgress(beaten); }, [beaten]);

  function updateDecks(next: DeckStore) {
    setStore(next);
    saveDeckStore(next);
  }

  function prepareSound() {
    if (soundReady) return;
    unlockSound();
    setSoundReady(true);
  }

  function startDuel() {
    if (!deck || !validation.ok || !isRivalUnlocked(selected, beaten)) return;
    prepareSound();
    setScreen({ view: 'duel', setup: ladderSetup(rival, deck.cards, Math.floor(random() * 2 ** 32)) });
  }

  function finishDuel(result: DuelResult) {
    const next = recordLadderResult(beaten, result);
    const firstWin = next !== beaten;
    if (firstWin) setBeaten(next);
    setScreen({ view: 'result', result, firstWin });
  }

  function changeTournament(next: Tournament | null) {
    setTournament(next);
    saveTournament(next);
  }

  function startTournamentRound() {
    if (!tournament || !deck || !validation.ok || isDone(tournament)) return;
    prepareSound();
    setScreen({ view: 'tournamentDuel', round: tournament.round,
      setup: tournamentSetup(tournament, deck.cards, Math.floor(random() * 2 ** 32)) });
  }

  function finishTournamentDuel(result: DuelResult, round: number) {
    if (tournament) {
      const next = recordRound(tournament, result, round);
      if (next !== tournament) {
        changeTournament(next);
        if (isDone(next) && champion(next) === 0) {
          const total = tournamentWins + 1;
          setTournamentWins(total);
          saveTournamentWins(total);
        }
      }
    }
    setScreen({ view: 'tournament' });
  }

  function changeMage(next: Mage | null) {
    setMage(next);
    saveMage(next);
  }

  const mageValidation = mage ? validateDeck(mage.decks.slots[mage.decks.active]?.cards ?? {}, mageCollection(mage), deckBudgetOf(mage)) : null;

  const duelBlocked = !mage ? null : mage.offers.length ? 'Choose your new perk on the mage sheet first.'
    : mageValidation && !mageValidation.ok ? 'Fix your deck on the mage sheet first.' : null;

  function startCampaignDuel(encounterId: string, from: 'campaign' | 'world' = 'campaign', world?: WorldState) {
    if (!mage || !mageValidation?.ok || mage.offers.length) return;
    prepareSound();
    setCampaignReport(null);
    // The world position is saved before the duel: a reload mid-duel returns the mage to that spot.
    const m = world ? { ...mage, world } : mage;
    if (world) changeMage(m);
    setScreen({ view: 'campaignDuel', encounterId, from, setup: campaignSetup(m, encounterId, Math.floor(random() * 2 ** 32)) });
  }

  function finishCampaignDuel(result: DuelResult, encounterId: string, seed: number, from: 'campaign' | 'world') {
    if (mage) {
      // The duel's seed names this result, so reporting it twice never pays twice.
      const { mage: paid, report } = applyDuelResult(mage, encounterId, result, `${encounterId}:${seed}`);
      const next = from === 'world' ? { ...paid, world: afterDuel(paid.world ?? newWorld(), result) } : paid;
      if (next !== mage) changeMage(next);
      const title = result.winner === 'player' ? 'Victory!' : result.winner === 'draw' ? 'A draw. You wake in Emberford.' : from === 'world' ? 'Defeat. You wake in Emberford.' : 'Defeat.';
      setCampaignReport({ title, report });
    }
    setScreen({ view: from === 'world' ? 'world' : 'campaign' });
  }

  const goToLadder = () => setScreen({ view: 'ladder' });
  const changeMute = () => {
    prepareSound();
    setMuted(toggleMute());
  };

  switch (screen.view) {
    case 'campaign':
      if (!mage || !mageValidation) {
        return <MageCreation onClose={goToLadder}
          onCreate={input => {
            changeMage(createMage({ ...input, seed: Math.floor(random() * 2 ** 31) }));
            setCampaignReport(null);
            setScreen({ view: 'world' });
          }} />;
      }
      return <CampaignHub mage={mage} validation={mageValidation} report={campaignReport} onChange={changeMage}
        onChoosePerk={perk => changeMage(choosePerk(mage, perk as PerkId))}
        onStart={startCampaignDuel}
        onBuildDeck={() => { prepareSound(); setScreen({ view: 'campaignBuilder' }); }}
        onExplore={() => setScreen({ view: 'world' })}
        onRetire={() => { if (window.confirm(`Retire ${mage.name}? This mage's progress will be deleted.`)) changeMage(null); }}
        onClose={goToLadder} />;
    case 'puzzles':
      return <PuzzleScreen solved={solvedPuzzles} last={lastPuzzle} onClose={goToLadder}
        onStart={id => { prepareSound(); setPuzzleAttempts(n => n + 1); setScreen({ view: 'puzzleDuel', id, attempt: puzzleAttempts + 1 }); }} />;
    case 'puzzleDuel': {
      const def = getPuzzle(screen.id);
      if (!def) return null;
      // keyed by attempt: every start rebuilds the exact starting position
      return <DuelScreen key={screen.attempt} initial={createPuzzle(def)} title={def.title} goal={def.goal}
        muted={muted} onToggleMute={changeMute} onLeave={() => setScreen({ view: 'puzzles' })}
        onComplete={result => {
          const solved = result.winner === 'player';
          if (solved) setSolvedPuzzles(list => markSolved(list, def.id));
          setLastPuzzle({ id: def.id, solved });
          setScreen({ view: 'puzzles' });
        }} />;
    }
    case 'world':
      if (!mage) return null;
      return <OverworldScreen mage={mage} blocked={duelBlocked} onChange={changeMage}
        report={campaignReport && `${campaignReport.title} ${describeReport(campaignReport.report)}`}
        onDuel={(id, world) => startCampaignDuel(id, 'world', world)}
        onSheet={() => { setCampaignReport(null); setScreen({ view: 'campaign' }); }} onClose={goToLadder} />;
    case 'campaignBuilder':
      if (!mage) return null;
      return <DeckBuilder store={mage.decks} collection={mageCollection(mage)} budget={deckBudgetOf(mage)}
        onChange={decks => changeMage({ ...mage, decks })} onClose={() => setScreen({ view: 'campaign' })} />;
    case 'campaignDuel': {
      const greet = RIVALS.find(r => r.id === encounter(screen.encounterId).rivalId)?.lines.greet[0];
      return <DuelScreen setup={screen.setup} onComplete={result => finishCampaignDuel(result, screen.encounterId, screen.setup.seed, screen.from)}
        onLeave={() => setScreen({ view: screen.from })} muted={muted} onToggleMute={changeMute} greeting={greet} />;
    }
    case 'builder':
      return <DeckBuilder store={store} collection={collection} budget={budget} onChange={updateDecks}
        onClose={() => setScreen({ view: screen.back })} />;
    case 'tournament':
      return <TournamentScreen tournament={tournament} wins={tournamentWins} store={store} validation={validation}
        onSelectDeck={active => updateDecks({ ...store, active })}
        onBuildDeck={() => { prepareSound(); setScreen({ view: 'builder', back: 'tournament' }); }}
        onNew={() => changeTournament(newTournament(beaten, Math.floor(random() * 2 ** 31)))}
        onStart={startTournamentRound}
        onAbandon={() => { if (window.confirm('Abandon this tournament?')) changeTournament(null); }}
        onClose={goToLadder} />;
    case 'tournamentDuel': {
      const opponent = tournament && nextOpponent(tournament);
      const greeting = tournament && opponent ? RIVALS.find(r => r.id === tournament.ids[opponent - 1])?.lines.greet[0] : undefined;
      return <DuelScreen setup={screen.setup} onComplete={result => finishTournamentDuel(result, screen.round)}
        onLeave={() => setScreen({ view: 'tournament' })} muted={muted} onToggleMute={changeMute} greeting={greeting} />;
    }
    case 'duel':
      return <DuelScreen setup={screen.setup} onComplete={finishDuel} onLeave={goToLadder}
        muted={muted} onToggleMute={changeMute} greeting={rival.lines.greet[0]} />;
    case 'result': {
      const nextRival = RIVALS[selected + 1];
      return <DuelResultScreen result={screen.result} rival={rival} firstWin={screen.firstWin}
        nextRival={nextRival && isRivalUnlocked(selected + 1, beaten) ? nextRival : undefined}
        onRematch={startDuel} onContinue={() => {
          if (screen.firstWin && nextRival) setSelected(selected + 1);
          goToLadder();
        }} />;
    }
    case 'ladder':
      return <LadderScreen selected={selected} rival={rival} beaten={beaten} store={store}
        validation={validation} onSelectRival={setSelected}
        onSelectDeck={active => updateDecks({ ...store, active })}
        onBuildDeck={() => { prepareSound(); setScreen({ view: 'builder', back: 'ladder' }); }} onStart={startDuel}
        onTournament={() => setScreen({ view: 'tournament' })}
        onCampaign={() => setScreen({ view: mage ? 'world' : 'campaign' })}
        onPuzzles={() => { setLastPuzzle(null); setScreen({ view: 'puzzles' }); }}
        muted={muted} onToggleMute={changeMute} />;
  }
}
