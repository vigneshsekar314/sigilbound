// The builder's side panel: the active deck's name, size, elements, points, mana curve, errors and list.
import { CARDS } from '../../data/catalog';
import { ELEMENT_NAME } from '../../data/elements';
import { DECK_MAX, DECK_MIN, MAX_ELEMENTS, NAME_MAX, compareCards, deckSchools, type DeckStore, type DeckValidation } from '../../decks';
import { SCHOOL_NAME } from '../../engine';
import { ElementIcon } from '../shared/icons';
import { currentDeck, finishName, rename, type Edit } from './edit';
import styles from './DeckBuilder.module.css';

interface SidePanelProps {
  store: DeckStore;
  validation: DeckValidation;
  apply: (edit: Edit) => boolean;
  onRemove: (id: string) => void;
}

export function SidePanel({ store, validation: v, apply, onRemove }: SidePanelProps) {
  const deck = currentDeck(store);
  const ids = Object.keys(deck.cards).filter(id => CARDS[id]).sort(compareCards);
  const units = ids.filter(id => CARDS[id]?.type === 'unit').reduce((a, id) => a + (deck.cards[id] ?? 0), 0);
  const curve = Array<number>(8).fill(0);
  for (const id of ids) { const c = CARDS[id]!; curve[Math.min(7, c.cost)]! += deck.cards[id] ?? 0; }
  const top = Math.max(1, ...curve);
  const { raw, multiplier, total, budget } = v.points;
  const over = total > budget;
  const sizeBad = v.size < DECK_MIN || v.size > DECK_MAX;

  return (
    <aside className={styles.side} aria-label="Deck">
      <input className={styles.name} value={deck.name} maxLength={NAME_MAX} aria-label="Deck name" spellCheck={false}
        disabled={!store.slots[store.active]}
        onChange={e => apply(rename(store, store.active, e.target.value))}
        onBlur={() => apply(finishName(store, store.active))} />

      <div className={styles.row}>
        <b className={sizeBad ? styles.bad : ''} data-testid="size">{v.size} cards</b>
        <span className="dim">({DECK_MIN}–{DECK_MAX}) · {units} units, {v.size - units} spells</span>
      </div>

      <div className={styles.row}>
        {v.elements.length === 0 && <span className="dim">No elements yet</span>}
        {v.elements.map(e => <span key={e} className={`${styles.chip} el-${e}`}><ElementIcon el={e} />{ELEMENT_NAME[e]}</span>)}
        {v.elements.length > 0 && <span className={`dim ${v.elements.length > MAX_ELEMENTS ? styles.bad : ''}`}>{v.elements.length}/{MAX_ELEMENTS}</span>}
        {deckSchools(deck.cards).map(sc => <span key={sc} className={styles.chip} title="Your mage's school comes from this deck's school cards.">{SCHOOL_NAME[sc]} school</span>)}
      </div>

      <div className={`${styles.meter} ${over ? styles.meterOver : ''}`} data-testid="points"
        title="Card points (mana cost + 1, rares +2) × the element multiplier (1 element ×1, 2 ×1.15, 3 ×1.35)">
        <div className={styles.meterText}>
          <span>Points</span>
          <span><span className="dim">{raw} × {multiplier.toFixed(2)} =</span> <b>{total}</b> / {budget}</span>
        </div>
        <div className={styles.meterBar}><div style={{ width: `${Math.min(100, (total / Math.max(1, budget)) * 100)}%` }} /></div>
      </div>

      <div className={styles.curve} aria-label="Mana curve">
        {curve.map((k, i) => <div key={i} style={{ height: `${(k / top) * 100}%` }}><span>{k || ''}</span></div>)}
      </div>
      <div className={styles.curveLabels}>{curve.map((_, i) => <span key={i}>{i === 7 ? '7+' : i}</span>)}</div>

      {v.errors.length > 0
        ? <ul className={styles.errors} aria-label="Problems">{v.errors.map(e => <li key={e}>{e}</li>)}</ul>
        : <p className={styles.good}>Ready to duel</p>}

      <div className={styles.decklist}>
        {ids.map(id => {
          const c = CARDS[id]!;
          return (
            <div key={id} className={`${styles.dlRow} el-${c.el}`} title="Click to remove one" onClick={() => onRemove(id)}>
              <span className={styles.dlCost}>{c.cost}</span><span className={styles.grow}>{c.name}</span><b>&times;{deck.cards[id]}</b>
            </div>
          );
        })}
        {ids.length === 0 && <p className="dim">Empty. Click cards to add them.</p>}
      </div>
    </aside>
  );
}
