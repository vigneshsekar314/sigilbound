// Match history: totals by mode, records by opponent, and the latest duels.
import { useState } from 'react';
import { byOpponent, HISTORY_MODES, MODE_NAME, statsOf, type HistoryMode, type MatchRecord } from '../../modes/history';
import ladder from '../ladder/Ladder.module.css';
import table from '../tournament/Tournament.module.css';

const pct = (n: number) => `${Math.round(n * 100)}%`;
const result = (r: MatchRecord) => (r.winner === 'draw' ? 'Draw' : r.winner === 'player' ? (r.mode === 'hotseat' ? `${r.me} won` : 'Won') : (r.mode === 'hotseat' ? `${r.opponent} won` : 'Lost'));

export function HistoryScreen({ history, onClose }: { history: MatchRecord[]; onClose: () => void }) {
  const [mode, setMode] = useState<HistoryMode | 'all'>('all');
  const records = mode === 'all' ? history : history.filter(r => r.mode === mode);
  const total = statsOf(records);
  return (
    <main className={ladder.screen}>
      <header className={ladder.header}>
        <div>
          <h1>Match history</h1>
          <p className={ladder.subtitle}>
            {total.played} duels · {total.won} won, {total.drawn} drawn, {total.lost} lost · {pct(total.winRate)} wins
            {total.played ? ` · ${total.avgRounds.toFixed(1)} rounds on average` : ''}
            {total.streak ? ` · streak ${total.streak > 0 ? `${total.streak} won` : `${-total.streak} lost`}` : ''}
          </p>
        </div>
        <div className={ladder.actions}>
          <select className={ladder.select} aria-label="Mode" value={mode} onChange={e => setMode(e.target.value as HistoryMode | 'all')}>
            <option value="all">All modes</option>
            {HISTORY_MODES.map(m => <option key={m} value={m}>{MODE_NAME[m]}</option>)}
          </select>
          <button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button>
        </div>
      </header>
      {records.length === 0 ? <p>No duels recorded yet. Ladder, tournament, campaign and hotseat duels appear here.</p> : (
        <div className={ladder.layout}>
          <section className={ladder.rivals} aria-labelledby="opp-title">
            <h2 id="opp-title">By opponent</h2>
            <table className={table.table}>
              <thead><tr><th>#</th><th>Opponent</th><th>W</th><th>D</th><th>L</th><th>Win %</th></tr></thead>
              <tbody>
                {byOpponent(records).map(({ opponent, stats }, i) => (
                  <tr key={opponent}><td>{i + 1}</td><td>{opponent}</td><td>{stats.won}</td><td>{stats.drawn}</td><td>{stats.lost}</td><td>{pct(stats.winRate)}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className={ladder.detail} aria-labelledby="recent-title">
            <h2 id="recent-title">Latest duels</h2>
            <table className={table.table} aria-label="Latest duels">
              <thead><tr><th>When</th><th>Opponent</th><th>Mode</th><th>Result</th><th>Rounds</th><th>Life</th></tr></thead>
              <tbody>
                {records.slice(0, 30).map(r => (
                  <tr key={`${r.at}-${r.opponent}`}>
                    <td>{new Date(r.at).toLocaleDateString()}</td><td>{r.mode === 'hotseat' ? `${r.me} vs ${r.opponent}` : r.opponent}</td>
                    <td>{MODE_NAME[r.mode]}</td><td>{result(r)}</td><td>{r.rounds}</td><td>{r.myLife}–{r.theirLife}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </main>
  );
}
