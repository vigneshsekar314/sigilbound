// The eight saved-deck slots: use, new, rename, duplicate, delete (with a confirm).
import { useState } from 'react';
import { ELEMENT_NAME } from '../../data/elements';
import { NAME_MAX, validateDeck, type DeckStore } from '../../decks';
import { sound } from '../../platform/sound';
import { ElementIcon } from '../shared/icons';
import { deleteSlot, duplicate, finishName, newDeck, rename, selectSlot, type Edit } from './edit';
import styles from './DeckBuilder.module.css';

interface SlotsPanelProps {
  store: DeckStore;
  collection: string[];
  budget: number;
  apply: (edit: Edit, ok?: () => void) => boolean;
  /** Back to the card grid (after picking or creating a deck to edit). */
  onOpen: () => void;
}

export function SlotsPanel({ store, collection, budget, apply, onOpen }: SlotsPanelProps) {
  const [renaming, setRenaming] = useState(-1);
  const [confirmDel, setConfirmDel] = useState(-1);
  const deckCount = store.slots.filter(Boolean).length;
  const freeSlot = store.slots.indexOf(null);

  return (
    <div className={styles.slots} aria-label="Saved decks" onClick={() => setConfirmDel(-1)}>
      {store.slots.map((d, i) => {
        if (!d) return (
          <div key={i} className={`${styles.slot} ${styles.slotEmpty}`}>
            <span className="dim">Slot {i + 1} · empty</span>
            <div className={styles.srow}>
              <button type="button" className={styles.btn} onClick={() => apply(newDeck(store, i), () => { sound(620, 0.05, 'triangle', 880, 0.08); onOpen(); })}>New deck</button>
            </div>
          </div>
        );
        const v = validateDeck(d.cards, collection, budget);
        const isActive = i === store.active;
        return (
          <div key={i} className={`${styles.slot} ${isActive ? styles.slotCur : ''}`} data-slot={i}>
            <div className={styles.srow}>
              <span className="dim">{i + 1}</span>
              {renaming === i
                ? <input className={styles.slotInput} autoFocus value={d.name} maxLength={NAME_MAX} aria-label="Deck name"
                    onChange={e => apply(rename(store, i, e.target.value))}
                    onBlur={() => { apply(finishName(store, i)); setRenaming(-1); }} />
                : <span className={styles.sname} title={d.name}>{d.name}</span>}
              {isActive && <span className={styles.good}>in use</span>}
            </div>
            <div className={styles.srow}>
              {v.elements.map(e => <span key={e} className={`${styles.chip} el-${e}`}><ElementIcon el={e} />{ELEMENT_NAME[e]}</span>)}
              <span className="dim">{v.size} cards · {v.points.total}/{budget} pts</span>
            </div>
            <div className={`${styles.srow} ${v.ok ? styles.good : styles.bad}`} title={v.errors.join('\n')}>
              {v.ok ? 'Ready' : `${v.errors.length} problem${v.errors.length > 1 ? 's' : ''}: ${v.errors[0]}`}
            </div>
            <div className={styles.srow}>
              <button type="button" className={`${styles.btn} ${isActive ? '' : styles.primary}`}
                onClick={() => apply(selectSlot(store, i), () => { sound(620, 0.05, 'triangle', 880, 0.08); onOpen(); })}>
                {isActive ? 'Edit' : 'Use'} · {i + 1}
              </button>
              <button type="button" className={styles.btn} onClick={() => setRenaming(i)}>Rename</button>
              <button type="button" className={styles.btn} disabled={freeSlot < 0} title={freeSlot < 0 ? 'No empty slot' : 'Copy into the first empty slot'}
                onClick={() => apply(duplicate(store, i))}>Copy</button>
              {confirmDel === i
                ? <button type="button" className={`${styles.btn} ${styles.danger}`} onClick={e => { e.stopPropagation(); apply(deleteSlot(store, i)); setConfirmDel(-1); }}>Sure? Delete</button>
                : <button type="button" className={styles.btn} disabled={deckCount <= 1} title={deckCount <= 1 ? 'Keep at least one deck' : 'Delete'} aria-label="Delete"
                    onClick={e => { e.stopPropagation(); setConfirmDel(i); }}>&times;</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
