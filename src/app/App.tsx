// The app shell: which screen is showing. The UI agent replaces this placeholder.
import { CARD_LIST } from '../data/catalog';
import { CardFace } from '../ui/shared/CardFace';

export function App() {
  return (
    <main style={{ padding: 24, display: 'flex', flexWrap: 'wrap', gap: 8, overflow: 'auto', height: '100%', boxSizing: 'border-box' }}>
      <h1 style={{ width: '100%', color: 'var(--accent)' }}>Sigilbound</h1>
      {CARD_LIST.map(c => <CardFace key={c.id} cardId={c.id} />)}
    </main>
  );
}
