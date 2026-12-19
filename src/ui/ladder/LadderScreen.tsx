import { getCard } from '../../data/catalog';
import { ELEMENT_NAME } from '../../data/elements';
import { RIVALS, type RivalDef } from '../../data/rivals';
import type { DeckStore, DeckValidation } from '../../decks';
import { isRivalUnlocked } from '../../modes/ladder';
import { canLeave, leaveGame } from '../../platform/host';
import { ElementIcon } from '../shared/icons';
import styles from './Ladder.module.css';

interface Props {
  selected: number;
  rival: RivalDef;
  beaten: string[];
  store: DeckStore;
  validation: DeckValidation;
  onSelectRival: (index: number) => void;
  onSelectDeck: (index: number) => void;
  onBuildDeck: () => void;
  onStart: () => void;
  onTournament: () => void;
  onCampaign?: () => void;
  onPuzzles?: () => void;
  onMore?: (view: 'library' | 'history' | 'hotseat') => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function LadderScreen({
  selected, rival, beaten, store, validation, onSelectRival, onSelectDeck, onBuildDeck, onStart, onTournament, onCampaign, onPuzzles, onMore, muted, onToggleMute,
}: Props) {
  const deck = store.slots[store.active];
  const cleared = beaten.includes(rival.id);

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1>Sigilbound</h1>
        <div className={styles.actions}>
          {onCampaign && <button type="button" className={styles.button} onClick={onCampaign}>Campaign</button>}
          <button type="button" className={styles.button} onClick={onTournament}>Tournament</button>
          {onPuzzles && <button type="button" className={styles.button} onClick={onPuzzles}>Puzzles</button>}
          {onMore && <button type="button" className={styles.button} onClick={() => onMore('hotseat')}>Hotseat</button>}
          {onMore && <button type="button" className={styles.button} onClick={() => onMore('library')}>Library</button>}
          {onMore && <button type="button" className={styles.button} onClick={() => onMore('history')}>History</button>}
          <button type="button" className={styles.button} onClick={onToggleMute}>{muted ? 'Sound off' : 'Sound on'}</button>
          {canLeave() && <button type="button" className={styles.button} onClick={leaveGame}>Leave</button>}
        </div>
      </header>

      <div className={styles.layout}>
        <section className={styles.rivals} aria-labelledby="rivals-title">
          <div className={styles.sectionHead}>
            <h2 id="rivals-title">Rival ladder</h2>
            <span>{beaten.length}/{RIVALS.length} beaten</span>
          </div>
          <ol className={styles.rivalList}>
            {RIVALS.map((entry, index) => {
              const unlocked = isRivalUnlocked(index, beaten);
              const won = beaten.includes(entry.id);
              return (
                <li key={entry.id}>
                  <button type="button" className={styles.rivalButton} aria-pressed={selected === index}
                    disabled={!unlocked} onClick={() => onSelectRival(index)}>
                    <span>{entry.name}</span>
                    <span className={styles.rivalState}>
                      {won ? 'Beaten' : !unlocked ? 'Locked' : entry.els.map(element => <ElementIcon key={element} el={element} />)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <div className={styles.detail}>
          <section className={styles.encounter} aria-labelledby="rival-name">
            <div className={styles.elements}>
              {rival.els.map(element => (
                <span key={element} className={`el-${element}`}><ElementIcon el={element} /> {ELEMENT_NAME[element]}</span>
              ))}
            </div>
            <h2 id="rival-name">{rival.name}</h2>
            <p className={styles.subtitle}>{rival.title}</p>
            <blockquote>“{rival.lines.greet[0]}”</blockquote>
            <dl className={styles.traits}>
              <div><dt>Starting life</dt><dd>{rival.life}</dd></div>
              <div><dt>{cleared ? 'Rare earned' : 'First-win reward'}</dt><dd>{getCard(rival.rare).name}</dd></div>
            </dl>
            <p className={styles.trait}>{rival.traitText}</p>
          </section>

          <section className={styles.deck} aria-labelledby="choose-deck">
            <div className={styles.sectionHead}>
              <h2 id="choose-deck">Your deck</h2>
              <button type="button" className={styles.button} onClick={onBuildDeck}>Build deck</button>
            </div>
            <select className={styles.select} aria-label="Active deck" value={deck ? store.active : ''}
              onChange={event => onSelectDeck(Number(event.target.value))}>
              {!deck && <option value="">Select a saved deck</option>}
              {store.slots.map((entry, index) => entry && (
                <option key={index} value={index}>{index + 1}. {entry.name}</option>
              ))}
            </select>
            <p className={styles.deckSummary}>{validation.size} cards · {validation.points.total}/{validation.points.budget} points</p>
            {!validation.ok && (
              <ul className={styles.errors} id="deck-errors">{validation.errors.map(error => <li key={error}>{error}</li>)}</ul>
            )}
            <button type="button" className={`${styles.button} ${styles.primary}`} disabled={!validation.ok}
              aria-describedby={validation.ok ? undefined : 'deck-errors'} onClick={onStart}>
              {cleared ? 'Duel again' : 'Start duel'}
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}
