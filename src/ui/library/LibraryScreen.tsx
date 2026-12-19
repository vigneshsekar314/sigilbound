// The card library and bestiary. Owned cards show in full. Seen-but-locked cards also show in full,
// marked locked, with how to get them. Unseen cards show only their element, type and cost.
import { useMemo, useState } from 'react';
import { CARD_LIST } from '../../data/catalog';
import { ELEMENTS, ELEMENT_NAME, KEYWORDS, SPECIES_NAME, SPECIES_STYLE } from '../../data/elements';
import { RIVALS } from '../../data/rivals';
import { SCHOOL_NAME, type CardDef, type Element, type Species } from '../../engine';
import { CardFace } from '../shared/CardFace';
import ladder from '../ladder/Ladder.module.css';
import styles from './Library.module.css';

export type CardStatus = 'owned' | 'seen' | 'unseen';

interface Props {
  owned: ReadonlySet<string>;
  seen: ReadonlySet<string>;
  onClose: () => void;
}

const SPECIES: Species[] = ['dwarf', 'elf', 'orc', 'beast', 'tidefolk', 'ogre'];
/** Species the campaign will unlock later (Cycle 9): listed, but undiscovered. */
export const FUTURE_SPECIES = ['Verdant', 'Spirits', 'Drakes'];

export function statusOf(id: string, owned: ReadonlySet<string>, seen: ReadonlySet<string>): CardStatus {
  return owned.has(id) ? 'owned' : seen.has(id) ? 'seen' : 'unseen';
}

/** Where a locked card comes from, in a few words. */
export function sourceOf(card: CardDef): string {
  if (card.campaign) return `Campaign only: found in ${card.campaign}.`;
  if (card.rarity === 'rare') {
    const rival = RIVALS.find(r => r.rare === card.id);
    return rival ? `First win against ${rival.name} on the ladder, or a campaign scroll.` : 'A campaign reward.';
  }
  if (card.rarity === 'token') return 'Made by other cards; never in a deck.';
  if (card.school) return `${SCHOOL_NAME[card.school]} school card: learned in the campaign.`;
  return 'Sold in the campaign market, or found as a reward.';
}

/** Cards matching the library filters (search matches name, rules text and keyword names). */
export function filterCards(cards: CardDef[], f: { q: string; el: Element | 'all'; type: 'all' | 'unit' | 'spell'; status: CardStatus | 'all' },
  owned: ReadonlySet<string>, seen: ReadonlySet<string>): CardDef[] {
  const q = f.q.trim().toLowerCase();
  return cards.filter(c => {
    const st = statusOf(c.id, owned, seen);
    if (f.status !== 'all' && st !== f.status) return false;
    if (f.el !== 'all' && c.el !== f.el) return false;
    if (f.type !== 'all' && c.type !== f.type) return false;
    if (!q) return true;
    if (st === 'unseen') return false;   // hidden text can't be searched
    const words = [c.name, c.text, ...c.kw.map(k => KEYWORDS[k].name), c.species ? SPECIES_NAME[c.species] : '', c.school ? SCHOOL_NAME[c.school] : ''];
    return words.some(w => w.toLowerCase().includes(q));
  }).sort((a, b) => ELEMENTS.indexOf(a.el) - ELEMENTS.indexOf(b.el) || a.cost - b.cost || a.name.localeCompare(b.name));
}

export function LibraryScreen({ owned, seen, onClose }: Props) {
  const [tab, setTab] = useState<'cards' | 'bestiary'>('cards');
  const [q, setQ] = useState('');
  const [el, setEl] = useState<Element | 'all'>('all');
  const [type, setType] = useState<'all' | 'unit' | 'spell'>('all');
  const [status, setStatus] = useState<CardStatus | 'all'>('all');
  const cards = useMemo(() => CARD_LIST.filter(c => c.rarity !== 'token' || seen.has(c.id)), [seen]);
  const shown = filterCards(cards, { q, el, type, status }, owned, seen);
  const counts = { owned: cards.filter(c => owned.has(c.id)).length, seen: cards.filter(c => !owned.has(c.id) && seen.has(c.id)).length };

  return (
    <main className={ladder.screen}>
      <header className={ladder.header}>
        <div>
          <h1>Library</h1>
          <p className={ladder.subtitle}>{counts.owned} owned · {counts.seen} seen but locked · {cards.length} cards</p>
        </div>
        <div className={ladder.actions}>
          <button type="button" className={ladder.button} aria-pressed={tab === 'cards'} onClick={() => setTab('cards')}>Cards</button>
          <button type="button" className={ladder.button} aria-pressed={tab === 'bestiary'} onClick={() => setTab('bestiary')}>Bestiary</button>
          <button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button>
        </div>
      </header>

      {tab === 'cards' ? (
        <>
          <div className={styles.filters} role="search">
            <input className={styles.input} type="search" aria-label="Search cards" placeholder="Search name, text or keyword" value={q} onChange={e => setQ(e.target.value)} />
            <select className={ladder.select} aria-label="Element" value={el} onChange={e => setEl(e.target.value as Element | 'all')}>
              <option value="all">All elements</option>
              {ELEMENTS.map(x => <option key={x} value={x}>{ELEMENT_NAME[x]}</option>)}
            </select>
            <select className={ladder.select} aria-label="Type" value={type} onChange={e => setType(e.target.value as 'all' | 'unit' | 'spell')}>
              <option value="all">Units and spells</option><option value="unit">Units</option><option value="spell">Spells</option>
            </select>
            <select className={ladder.select} aria-label="Status" value={status} onChange={e => setStatus(e.target.value as CardStatus | 'all')}>
              <option value="all">Any status</option><option value="owned">Owned</option><option value="seen">Seen, locked</option><option value="unseen">Unseen</option>
            </select>
          </div>
          <p className={ladder.subtitle} aria-live="polite">{shown.length} shown</p>
          <ul className={styles.grid} aria-label="Cards">
            {shown.map(card => {
              const st = statusOf(card.id, owned, seen);
              return (
                <li key={card.id} className={styles.entry} data-status={st} aria-label={st === 'unseen' ? `Unseen ${ELEMENT_NAME[card.el]} ${card.type}` : `${card.name}, ${st === 'owned' ? 'owned' : 'locked'}`}>
                  {st === 'unseen' ? (
                    <div className={`${styles.unknown} el-${card.el}`}><strong>?</strong><span>{ELEMENT_NAME[card.el]} {card.type} · cost {card.cost}</span></div>
                  ) : <CardFace cardId={card.id} />}
                  {st === 'seen' && <p className={styles.lock}>Locked. {sourceOf(card)}</p>}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <ul className={styles.beasts} aria-label="Bestiary">
          {SPECIES.map(sp => {
            const members = CARD_LIST.filter(c => c.species === sp);
            const known = members.filter(c => seen.has(c.id) || owned.has(c.id));
            return (
              <li key={sp} className={styles.beast}>
                <h2>{SPECIES_NAME[sp]} <small>{known.length}/{members.length} seen</small></h2>
                <p>{known.length ? SPECIES_STYLE[sp] : 'Not yet met. Duel rivals who field them to learn more.'}</p>
                {known.length > 0 && <p className={ladder.subtitle}>{known.map(c => c.name).join(', ')}</p>}
              </li>
            );
          })}
          {FUTURE_SPECIES.map(name => (
            <li key={name} className={`${styles.beast} ${styles.undiscovered}`}>
              <h2>{name}</h2><p>Undiscovered. Rumoured beyond the Kindling Vale.</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
