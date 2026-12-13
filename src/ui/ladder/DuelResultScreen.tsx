import { getCard } from '../../data/catalog';
import type { RivalDef } from '../../data/rivals';
import type { DuelResult } from '../../engine';
import styles from './Ladder.module.css';

interface Props {
  result: DuelResult;
  rival: RivalDef;
  firstWin: boolean;
  nextRival?: RivalDef;
  onRematch: () => void;
  onContinue: () => void;
}

export function DuelResultScreen({ result, rival, firstWin, nextRival, onRematch, onContinue }: Props) {
  const title = { player: 'Victory', rival: 'Defeat', draw: 'Draw' }[result.winner];
  const line = result.winner === 'player' ? rival.lines.lose : result.winner === 'rival' ? rival.lines.win : null;

  return (
    <main className={`${styles.screen} ${styles.result}`}>
      <section className={styles.encounter} aria-labelledby="duel-result-title">
        <p className={styles.subtitle}>{rival.name} · Round {result.rounds}</p>
        <h1 id="duel-result-title">{title}</h1>
        {line && <blockquote>“{line}”</blockquote>}
        <dl className={styles.traits}>
          <div><dt>Your life</dt><dd>{Math.max(0, result.playerLife)}</dd></div>
          <div><dt>{rival.short}’s life</dt><dd>{Math.max(0, result.rivalLife)}</dd></div>
        </dl>
        {firstWin && (
          <p className={styles.reward}>
            <strong>{getCard(rival.rare).name}</strong> added to your collection.
            {nextRival && <> {nextRival.name} unlocked.</>}
          </p>
        )}
        <div className={styles.actions}>
          <button type="button" className={`${styles.button} ${styles.primary}`} onClick={onContinue} autoFocus>Back to rivals</button>
          <button type="button" className={styles.button} onClick={onRematch}>Rematch</button>
        </div>
      </section>
    </main>
  );
}
