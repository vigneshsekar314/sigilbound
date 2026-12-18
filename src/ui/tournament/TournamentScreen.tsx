import { getRival } from '../../data/rivals';
import type { DeckStore, DeckValidation } from '../../decks';
import {
  champion, isDone, nextOpponent, playerName, standings, TOURNAMENT_LIFE, TOURNAMENT_ROUNDS, type Game, type Tournament,
} from '../../modes/tournament';
import ladder from '../ladder/Ladder.module.css';
import styles from './Tournament.module.css';

interface Props {
  tournament: Tournament | null;
  wins: number;
  store: DeckStore;
  validation: DeckValidation;
  onSelectDeck: (index: number) => void;
  onBuildDeck: () => void;
  onNew: () => void;
  onStart: () => void;
  onAbandon: () => void;
  onClose: () => void;
}

function describe(t: Tournament, game: Game) {
  if (game.res === 0) return `${playerName(t, game.a)} drew with ${playerName(t, game.b)}`;
  const [winner, loser] = game.res > 0 ? [game.a, game.b] : [game.b, game.a];
  return `${playerName(t, winner)} beat ${playerName(t, loser)}`;
}

export function TournamentScreen(props: Props) {
  const { tournament: t, wins, store, validation, onSelectDeck, onBuildDeck, onNew, onStart, onAbandon, onClose } = props;
  const deck = store.slots[store.active];
  const opponent = t ? nextOpponent(t) : null;
  const rival = t && opponent !== null ? getRival(t.ids[opponent - 1]!) : null;
  const done = t !== null && isDone(t);

  return (
    <main className={ladder.screen}>
      <header className={ladder.header}>
        <h1>Tournament</h1>
        <div className={ladder.actions}>
          <button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button>
        </div>
      </header>
      <div className={ladder.layout}>
        <section className={ladder.rivals} aria-labelledby="standings-title">
          <div className={ladder.sectionHead}>
            <h2 id="standings-title">Standings</h2>
            <span>{wins} won</span>
          </div>
          {t ? (
            <table className={styles.table}>
              <thead><tr><th>#</th><th>Player</th><th>W</th><th>D</th><th>L</th><th>+/−</th><th>Pts</th></tr></thead>
              <tbody>
                {standings(t).map((row, index) => (
                  <tr key={row.k} className={`${row.k === 0 ? styles.you : ''} ${row.k === opponent ? styles.next : ''}`}>
                    <td>{index + 1}</td><td>{playerName(t, row.k)}</td><td>{row.w}</td><td>{row.d}</td><td>{row.l}</td>
                    <td>{row.life > 0 ? '+' : ''}{row.life}</td><td>{row.pts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className={ladder.subtitle}>Five rounds against five rivals. Win 3 points, draw 1.</p>}
          {t && t.results.length > 0 && (
            <ol className={styles.rounds} aria-label="Round results">
              {t.results.map((games, round) => (
                <li key={round}>Round {round + 1}
                  <ol>{games.map(game => <li key={`${game.a}-${game.b}`}>{describe(t, game)}</li>)}</ol>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className={ladder.detail}>
          <section className={ladder.encounter} aria-labelledby="tour-status">
            {!t && (
              <>
                <h2 id="tour-status">Round robin</h2>
                <p>Duels are level: every mage starts at {TOURNAMENT_LIFE} life and rivals fight without traits.
                  Tournament results never change ladder progress or rewards.</p>
                <button type="button" className={`${ladder.button} ${ladder.primary}`} onClick={onNew}>New tournament</button>
              </>
            )}
            {t && done && (
              <>
                <h2 id="tour-status">Final standings</h2>
                <p className={styles.champion}>
                  {champion(t) === 0 ? 'You are the champion!' : `Champion: ${getRival(t.ids[champion(t) - 1]!).name}`}
                </p>
                <button type="button" className={`${ladder.button} ${ladder.primary}`} onClick={onNew}>New tournament</button>
              </>
            )}
            {t && rival && (
              <>
                <p className={ladder.subtitle}>Round {t.round + 1} of {TOURNAMENT_ROUNDS}</p>
                <h2 id="tour-status">Next: {rival.name}</h2>
                <p className={ladder.subtitle}>{rival.title}</p>
                <button type="button" className={ladder.button} onClick={onAbandon}>Abandon tournament</button>
              </>
            )}
          </section>

          {t && rival && (
            <section className={ladder.deck} aria-labelledby="tour-deck">
              <div className={ladder.sectionHead}>
                <h2 id="tour-deck">Your deck</h2>
                <button type="button" className={ladder.button} onClick={onBuildDeck}>Build deck</button>
              </div>
              <select className={ladder.select} aria-label="Active deck" value={deck ? store.active : ''}
                onChange={event => onSelectDeck(Number(event.target.value))}>
                {!deck && <option value="">Select a saved deck</option>}
                {store.slots.map((entry, index) => entry && <option key={index} value={index}>{index + 1}. {entry.name}</option>)}
              </select>
              <p className={ladder.deckSummary}>{validation.size} cards · {validation.points.total}/{validation.points.budget} points</p>
              {!validation.ok && <ul className={ladder.errors} id="tour-errors">{validation.errors.map(error => <li key={error}>{error}</li>)}</ul>}
              <button type="button" className={`${ladder.button} ${ladder.primary}`} disabled={!validation.ok} onClick={onStart}>
                Start round {t.round + 1}
              </button>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
