// THE DECK BUILDER SCREEN (contract: props). The deck agent implements it; the app shell mounts it.
// Placeholder until then.
import type { CardId } from '../../engine/types';
import type { DeckStore } from '../../decks';

export interface DeckBuilderProps {
  store: DeckStore;
  collection: CardId[];
  budget: number;
  /** Called with every change; the shell saves it. */
  onChange: (store: DeckStore) => void;
  /** Close the builder (Esc / Done). */
  onClose: () => void;
}

export function DeckBuilder({ onClose }: DeckBuilderProps) {
  return (
    <div role="dialog" style={{ padding: 24 }}>
      <p>Deck builder coming soon.</p>
      <button onClick={onClose}>Done</button>
    </div>
  );
}
