// THE DECK BUILDER SCREEN (contract: props). The deck agent implements it; the app shell mounts it.
// The card grid edits the active saved deck; the side panel shows its stats; S swaps the grid for the
// eight saved-deck slots. Every edit calls onChange with a new store (the shell saves it).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CARDS } from '../../data/catalog';
import { ELEMENTS, ELEMENT_NAME } from '../../data/elements';
import type { CardId, Element } from '../../engine/types';
import { MAX_COPIES, compareCards, validateDeck, type DeckStore } from '../../decks';
import { sound } from '../../platform/sound';
import { CardFace } from '../shared/CardFace';
import { ElementIcon } from '../shared/icons';
import { addCopy, currentDeck, removeCopy, selectSlot, type Edit } from './edit';
import { SidePanel } from './SidePanel';
import { SlotsPanel } from './SlotsPanel';
import styles from './DeckBuilder.module.css';

export interface DeckBuilderProps {
  store: DeckStore;
  collection: CardId[];
  budget: number;
  /** Called with every change; the shell saves it. */
  onChange: (store: DeckStore) => void;
  /** Close the builder (Esc / Done). */
  onClose: () => void;
}

type Filter = 'all' | Element | 'deck';
const FILTERS: Filter[] = ['all', ...ELEMENTS, 'deck'];
const filterLabel = (f: Filter) => (f === 'all' ? 'All' : f === 'deck' ? 'In deck' : ELEMENT_NAME[f]);

const blip = {
  add: () => sound(700, 0.04, 'triangle', 820, 0.05),
  remove: () => sound(420, 0.04, 'triangle', 340, 0.05),
  refuse: () => sound(160, 0.07, 'square', 120, 0.04),
  select: () => sound(620, 0.05, 'triangle', 880, 0.08),
};

export function DeckBuilder({ store, collection, budget, onChange, onClose }: DeckBuilderProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [cursor, setCursor] = useState(0);
  const [kb, setKb] = useState(false);
  const [slotView, setSlotView] = useState(false);
  const [status, setStatus] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);
  const statusTimer = useRef<number>(0);

  const deck = currentDeck(store);
  const validation = useMemo(() => validateDeck(deck.cards, collection, budget), [deck.cards, collection, budget]);
  const owned = useMemo(() => new Set(collection), [collection]);

  const visible = useMemo<CardId[]>(() => {
    if (filter === 'deck') return Object.keys(deck.cards).filter(id => CARDS[id]).sort(compareCards);
    const ids = collection.filter(id => CARDS[id] && (filter === 'all' || CARDS[id].el === filter));
    return [...new Set(ids)].sort(compareCards);
  }, [filter, collection, deck.cards]);
  const cur = Math.max(0, Math.min(cursor, visible.length - 1));

  const say = useCallback((text: string) => {
    setStatus(text);
    window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatus(''), 2200);
  }, []);
  useEffect(() => () => window.clearTimeout(statusTimer.current), []);

  /** Applies an edit: a new store goes to onChange, a refusal is shown. */
  const apply = useCallback((edit: Edit, ok?: () => void) => {
    if (typeof edit === 'string') { blip.refuse(); say(edit); return false; }
    if (edit !== store) onChange(edit);
    ok?.();
    return true;
  }, [store, onChange, say]);

  const add = (id: CardId | undefined) => { if (id) apply(addCopy(store, id), blip.add); };
  const remove = (id: CardId | undefined) => { if (id) apply(removeCopy(store, id), blip.remove); };

  // Keep the keyboard cursor in view.
  useLayoutEffect(() => {
    if (!kb || slotView) return;
    const el = gridRef.current?.children[cur] as HTMLElement | undefined;
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [cur, kb, slotView, filter]);

  // Keyboard. Listens on window in the capture phase so it runs before the app's own handlers, and
  // stops the keys it uses (Esc above all) from reaching them.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    const stop = () => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
    if (typing) {
      // Text fields keep their keys; Esc / Enter just leave the field.
      e.stopPropagation(); e.stopImmediatePropagation();
      if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); (e.target as HTMLElement).blur(); }
      return;
    }
    if (e.code === 'KeyS') { stop(); setSlotView(v => !v); return; }
    if (slotView) {
      const digit = /^(?:Digit|Numpad)([1-8])$/.exec(e.code);
      if (digit) { stop(); apply(selectSlot(store, Number(digit[1]) - 1), blip.select); }
      else if (e.code === 'Escape') { stop(); setSlotView(false); }
      else if (e.code === 'KeyD') { stop(); onClose(); }
      return;
    }
    const digit = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
    if (digit) { stop(); setFilter(FILTERS[Number(digit[1]) - 1]!); setCursor(0); return; }
    const grid = gridRef.current, items = grid ? [...grid.children] as HTMLElement[] : [];
    const cols = Math.max(1, items.filter(x => x.offsetTop === items[0]?.offsetTop).length);
    const move = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols } as Record<string, number>)[e.code];
    if (move !== undefined) {
      stop(); setKb(true);
      setCursor(Math.max(0, Math.min(visible.length - 1, cur + (kb ? move : 0))));
    } else if (e.code === 'Space' || e.code === 'Enter') { stop(); setKb(true); add(visible[cur]); }
    else if (e.code === 'KeyX' || e.code === 'Backspace' || e.code === 'Delete') { stop(); setKb(true); remove(visible[cur]); }
    else if (e.code === 'Escape' || e.code === 'KeyD') { stop(); onClose(); }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const tabs = (
    <nav className={styles.tabs} aria-label="Filter cards">
      {FILTERS.map((f, i) => (
        <button key={f} type="button" className={`${styles.tab} ${f !== 'all' && f !== 'deck' ? `el-${f}` : ''} ${filter === f ? styles.on : ''}`}
          aria-pressed={filter === f} title={`${filterLabel(f)} · ${i + 1}`}
          onClick={() => { setFilter(f); setCursor(0); setSlotView(false); }}>
          {f !== 'all' && f !== 'deck' && <ElementIcon el={f} />}
          {filterLabel(f)}
          {f === 'deck' && <span className={styles.tabCount}>{validation.size}</span>}
        </button>
      ))}
    </nav>
  );

  return (
    <div className={styles.root} role="dialog" aria-label="Deck builder" onMouseMove={() => kb && setKb(false)}>
      <header className={styles.head}>
        <h1>DECK BUILDER</h1>
        {tabs}
        <div className={styles.headButtons}>
          <button type="button" className={`${styles.btn} ${slotView ? styles.btnOn : ''}`} onClick={() => setSlotView(v => !v)}>
            {slotView ? 'Back to cards' : 'Saved decks'} <span className="key">S</span>
          </button>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={onClose}>Done <span>D</span></button>
        </div>
      </header>

      {slotView ? (
        <SlotsPanel store={store} collection={collection} budget={budget} apply={apply}
          onOpen={() => setSlotView(false)} />
      ) : (
        <div className={styles.grid} ref={gridRef} aria-label="Cards">
          {visible.map((id, i) => {
            const n = deck.cards[id] ?? 0;
            const cls = [styles.pc, n ? '' : styles.none, kb && i === cur ? styles.kbsel : '', owned.has(id) ? '' : styles.unowned].join(' ');
            return (
              <div key={id} className={cls} data-card={id} title={owned.has(id) ? 'Click: add · Right-click: remove' : 'Not in your collection · Right-click: remove'}
                onClick={() => { setCursor(i); if (owned.has(id)) add(id); else { blip.refuse(); say(`${CARDS[id]?.name} is not in your collection`); } }}
                onContextMenu={e => { e.preventDefault(); setCursor(i); remove(id); }}>
                <CardFace cardId={id} className={styles.face} />
                <span className={styles.copies}>{n}/{MAX_COPIES}</span>
              </div>
            );
          })}
          {visible.length === 0 && <p className={styles.empty}>{filter === 'deck' ? 'The deck is empty. Pick cards from the other tabs.' : 'No cards here yet.'}</p>}
        </div>
      )}

      <SidePanel store={store} validation={validation} apply={apply} onRemove={remove} />

      <footer className={styles.foot}>
        {slotView
          ? <span className="dim"><span className="key">1–8</span> use deck · <span className="key">S</span>/<span className="key">Esc</span> back to cards · <span className="key">D</span> done</span>
          : <span className="dim"><span className="key">Arrows</span> move · <span className="key">Space</span> add · <span className="key">X</span> remove · click / right-click · <span className="key">1–6</span> filter · <span className="key">Esc</span> done</span>}
        <span className={styles.status} role="status">{status}</span>
      </footer>
    </div>
  );
}
