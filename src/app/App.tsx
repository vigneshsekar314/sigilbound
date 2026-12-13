import { useEffect, useState } from 'react';
import { RIVALS } from '../data/rivals';
import { deckBudget, loadDeckStore, playerCollection, saveDeckStore, validateDeck, type DeckStore } from '../decks';
import type { DuelResult, DuelSetup } from '../engine';
import { isRivalUnlocked, ladderSetup, loadLadderProgress, recordLadderResult, saveLadderProgress } from '../modes/ladder';
import { random } from '../platform/rng';
import { isMuted, toggleMute, unlockSound } from '../platform/sound';
import { DeckBuilder } from '../ui/deckbuilder/DeckBuilder';
import { DuelScreen } from '../ui/duel/DuelScreen';
import { DuelResultScreen } from '../ui/ladder/DuelResultScreen';
import { LadderScreen } from '../ui/ladder/LadderScreen';

type Screen =
  | { view: 'ladder' }
  | { view: 'builder' }
  | { view: 'duel'; setup: DuelSetup }
  | { view: 'result'; result: DuelResult; firstWin: boolean };

export function App() {
  const [beaten, setBeaten] = useState(loadLadderProgress);
  const [store, setStore] = useState(() => loadDeckStore(beaten));
  const [selected, setSelected] = useState(() => {
    const next = RIVALS.findIndex((rival, index) => !beaten.includes(rival.id) && isRivalUnlocked(index, beaten));
    return Math.max(0, next);
  });
  const [screen, setScreen] = useState<Screen>({ view: 'ladder' });
  const [muted, setMuted] = useState(isMuted);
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

  const goToLadder = () => setScreen({ view: 'ladder' });
  const changeMute = () => {
    prepareSound();
    setMuted(toggleMute());
  };

  switch (screen.view) {
    case 'builder':
      return <DeckBuilder store={store} collection={collection} budget={budget} onChange={updateDecks} onClose={goToLadder} />;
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
        onBuildDeck={() => { prepareSound(); setScreen({ view: 'builder' }); }} onStart={startDuel}
        muted={muted} onToggleMute={changeMute} />;
  }
}
