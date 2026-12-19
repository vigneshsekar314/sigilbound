// Hotseat setup: two names and two saved decks, then a duel on one device. Results never touch
// ladder or campaign progress (they are only written to match history).
import { useState } from 'react';
import type { DeckStore, DeckValidation } from '../../decks';
import ladder from '../ladder/Ladder.module.css';
import styles from '../campaign/Campaign.module.css';

export interface HotseatPick { name: string; deck: number }

interface Props {
  store: DeckStore;
  validate: (index: number) => DeckValidation | null;
  last: string | null;
  onStart: (a: HotseatPick, b: HotseatPick) => void;
  onClose: () => void;
}

export function HotseatScreen({ store, validate, last, onStart, onClose }: Props) {
  const firstDeck = store.slots.findIndex(Boolean);
  const [a, setA] = useState<HotseatPick>({ name: 'Player 1', deck: firstDeck });
  const [b, setB] = useState<HotseatPick>({ name: 'Player 2', deck: firstDeck });
  const va = validate(a.deck), vb = validate(b.deck);
  const sameName = a.name.trim() === b.name.trim();
  const ok = !!va?.ok && !!vb?.ok && a.name.trim() !== '' && b.name.trim() !== '' && !sameName;

  const picker = (label: string, p: HotseatPick, set: (p: HotseatPick) => void, v: DeckValidation | null) => (
    <fieldset className={styles.form}>
      <legend>{label}</legend>
      <label>Name<input className={styles.input} value={p.name} maxLength={16} onChange={e => set({ ...p, name: e.target.value })} /></label>
      <label>Deck
        <select className={ladder.select} value={p.deck} onChange={e => set({ ...p, deck: Number(e.target.value) })}>
          {store.slots.map((d, i) => d && <option key={i} value={i}>{i + 1}. {d.name}</option>)}
        </select>
      </label>
      {v && !v.ok && <ul className={ladder.errors}>{v.errors.map(err => <li key={err}>{err}</li>)}</ul>}
    </fieldset>
  );

  return (
    <main className={ladder.screen}>
      <header className={ladder.header}>
        <div>
          <h1>Hotseat</h1>
          <p className={ladder.subtitle}>Two players, one device. Hands stay hidden at every handoff. Nothing here changes ladder or campaign progress.</p>
        </div>
        <div className={ladder.actions}><button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button></div>
      </header>
      {last && <p className={styles.notice} role="status">{last}</p>}
      <div className={ladder.layout}>
        {picker('First player (moves first)', a, setA, va)}
        {picker('Second player', b, setB, vb)}
      </div>
      {sameName && <p role="alert">Give the players different names.</p>}
      <button type="button" className={`${ladder.button} ${ladder.primary}`} disabled={!ok} onClick={() => onStart(a, b)}>Start duel</button>
    </main>
  );
}
