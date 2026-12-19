// Puzzle list: each puzzle's goal, whether it is solved, and the last attempt's outcome.
import { PUZZLES } from '../../data/puzzles';
import { TERRAIN_NAME } from '../../engine';
import ladder from '../ladder/Ladder.module.css';
import styles from '../campaign/Campaign.module.css';

interface Props {
  solved: string[];
  last: { id: string; solved: boolean } | null;
  onStart: (id: string) => void;
  onClose: () => void;
}

export function PuzzleScreen({ solved, last, onStart, onClose }: Props) {
  const lastDef = last && PUZZLES.find(p => p.id === last.id);
  return (
    <main className={ladder.screen}>
      <header className={ladder.header}>
        <div>
          <h1>Puzzles</h1>
          <p className={ladder.subtitle}>Fixed positions, one objective. Solved {solved.length}/{PUZZLES.length}.</p>
        </div>
        <div className={ladder.actions}><button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button></div>
      </header>
      {last && lastDef && (
        <p className={styles.notice} role="status">
          <strong>{last.solved ? 'Solved!' : 'Not quite.'}</strong> {lastDef.title}
          {last.solved ? '' : ` · Hint: ${lastDef.hint}`}{' '}
          {!last.solved && <button type="button" className={ladder.button} onClick={() => onStart(last.id)}>Try again</button>}
        </p>
      )}
      <ul className={styles.list}>
        {PUZZLES.map(p => (
          <li key={p.id} className={styles.row}>
            <span>{p.title}{solved.includes(p.id) ? ' ✓' : ''}
              <small>{p.goal} Rival at {p.rival.life} life · {p.player.mana ?? 0} mana
                {p.terrain ? ` · terrain: ${[...new Set(p.terrain.filter(t => t))].map(t => TERRAIN_NAME[t!]).join(', ')}` : ''}</small>
            </span>
            <button type="button" className={`${ladder.button} ${ladder.primary}`} onClick={() => onStart(p.id)}>
              {solved.includes(p.id) ? 'Play again' : 'Start'}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
