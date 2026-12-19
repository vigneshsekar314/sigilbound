// The campaign hub (first progression slice): mage creation, the mage sheet, level-up perks, the
// Kindling Vale's encounters, its shop and relics. A stand-in for the overworld until Cycle 7.
// All rules live in src/campaign; this screen only calls them and shows the results.
import { useState } from 'react';
import { getCard } from '../../data/catalog';
import { ELEMENTS, ELEMENT_NAME } from '../../data/elements';
import { getRival } from '../../data/rivals';
import { ENCOUNTERS, EQUIP_SLOTS, PERKS, PORTRAITS, REGIONS, SCHOOL_CHANGE_COST, SCHOOL_TRIALS, RELICS, type RelicId, type ShopItem } from '../../campaign/data';
import { deckBudgetOf, isUnlocked, xpToNext, NAME_MAX, type Mage, type NewMage } from '../../campaign/mage';
import { buy, changeSchool, equip, schoolChangeBlock, shopFor, type GrantReport } from '../../campaign/rewards';
import type { DeckValidation } from '../../decks';
import { SCHOOL_NAME, type Element, type School } from '../../engine';
import ladder from '../ladder/Ladder.module.css';
import styles from './Campaign.module.css';

const perkName = (id: string) => PERKS.find(p => p.id === id)?.name ?? id;
const relicDef = (id: string) => RELICS.find(r => r.id === id);

export function MageCreation({ onCreate, onClose }: { onCreate: (m: Omit<NewMage, 'seed'>) => void; onClose: () => void }) {
  const [name, setName] = useState('');
  const [portrait, setPortrait] = useState(0);
  const [affinity, setAffinity] = useState<Element>('ember');
  const [school, setSchool] = useState<School | undefined>(undefined);
  return (
    <main className={ladder.screen}>
      <header className={ladder.header}>
        <h1>New mage</h1>
        <div className={ladder.actions}><button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button></div>
      </header>
      <form className={styles.form} onSubmit={e => { e.preventDefault(); onCreate({ name, portrait, affinity, ...(school ? { school } : {}) }); }}>
        <label>Name
          <input className={styles.input} value={name} maxLength={NAME_MAX} onChange={e => setName(e.target.value)} placeholder="Your mage's name" autoFocus />
        </label>
        <fieldset>
          <legend>Sigil</legend>
          <div className={styles.choices}>
            {PORTRAITS.map((glyph, i) => (
              <button key={i} type="button" className={`${styles.choice} ${styles.portrait}`} aria-pressed={portrait === i}
                aria-label={`Sigil ${i + 1}`} onClick={() => setPortrait(i)}>{glyph}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Affinity: you learn its core cards and start each duel with 1 attunement in it</legend>
          <div className={styles.choices}>
            {ELEMENTS.map(el => (
              <button key={el} type="button" className={`${styles.choice} el-${el}`} aria-pressed={affinity === el} onClick={() => setAffinity(el)}>{ELEMENT_NAME[el]}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>School: you learn two of its cards (you can't change it later)</legend>
          <div className={styles.choices}>
            <button type="button" className={styles.choice} aria-pressed={!school} onClick={() => setSchool(undefined)}>None</button>
            {(['summoning', 'shadow', 'holy'] as const).map(sc => (
              <button key={sc} type="button" className={styles.choice} aria-pressed={school === sc} onClick={() => setSchool(sc)}>{SCHOOL_NAME[sc]}</button>
            ))}
          </div>
        </fieldset>
        <div><button type="submit" className={`${ladder.button} ${ladder.primary}`}>Create mage</button></div>
      </form>
    </main>
  );
}

interface HubProps {
  mage: Mage;
  validation: DeckValidation;
  report: { title: string; report: GrantReport } | null;
  onChange: (mage: Mage) => void;
  onChoosePerk: (perk: string) => void;
  onStart: (encounterId: string) => void;
  onBuildDeck: () => void;
  onRetire: () => void;
  onExplore: () => void;
  onClose: () => void;
}

export function describeReport(r: GrantReport): string {
  const parts = [`+${r.xp} XP`, `+${r.gold} gold`];
  if (r.levels) parts.push(`${r.levels > 1 ? `${r.levels} levels` : 'level up'}!`);
  if (r.cards.length) parts.push(`learned ${r.cards.map(id => getCard(id).name).join(', ')}`);
  if (r.relics.length) parts.push(`found ${r.relics.map(id => relicDef(id)?.name ?? id).join(', ')}`);
  return parts.join(' · ');
}

export function CampaignHub({ mage, validation, report, onChange, onChoosePerk, onStart, onBuildDeck, onRetire, onExplore, onClose }: HubProps) {
  const offer = mage.offers[0];
  return (
    <main className={ladder.screen}>
      <header className={ladder.header}>
        <div className={styles.sheet}>
          <span className={styles.bigPortrait} aria-hidden="true">{PORTRAITS[mage.portrait]}</span>
          <div>
            <h1>{mage.name}</h1>
            <p className={ladder.subtitle}>
              Level {mage.level} · {ELEMENT_NAME[mage.affinity]} affinity{mage.school ? ` · ${SCHOOL_NAME[mage.school]}` : ''} · <span className={styles.gold}>{mage.gold} gold</span>
            </p>
            <div className={styles.xp} role="progressbar" aria-label="Experience" aria-valuenow={mage.xp} aria-valuemax={xpToNext(mage.level)}>
              <span style={{ width: `${Math.min(100, mage.xp / xpToNext(mage.level) * 100)}%` }} />
            </div>
          </div>
        </div>
        <div className={ladder.actions}>
          <button type="button" className={`${ladder.button} ${ladder.primary}`} onClick={onExplore}>Explore the realm</button>
          <button type="button" className={ladder.button} onClick={onRetire}>Retire mage</button>
          <button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button>
        </div>
      </header>

      {report && <p className={styles.notice} role="status"><strong>{report.title}</strong> {describeReport(report.report)}</p>}

      {ENCOUNTERS.some(e => e.final && mage.cleared.includes(e.id)) && (
        <p className={styles.notice} role="note"><strong>The Hollow is sealed.</strong> {mage.name} has finished the main story. Every rival still wants a rematch, and the trials and shops stay open.</p>
      )}

      <SchoolChange mage={mage} onChange={onChange} />

      {offer && (
        <section className={ladder.encounter} aria-labelledby="perk-title">
          <h2 id="perk-title">Level {mage.level - mage.offers.length + 1}: choose a perk</h2>
          <div className={styles.offer}>
            {offer.map(id => {
              const p = PERKS.find(x => x.id === id)!;
              return <button key={id} type="button" className={ladder.button} onClick={() => onChoosePerk(id)}><strong>{p.name}</strong><br /><small>{p.text}</small></button>;
            })}
          </div>
        </section>
      )}

      <div className={ladder.layout}>
        <section className={ladder.rivals} aria-labelledby="route-title">
          <div className={ladder.sectionHead}><h2 id="route-title">Campaign</h2><span>{mage.cleared.length}/{ENCOUNTERS.length} cleared</span></div>
          {REGIONS.filter(r => !r.requires || mage.cleared.includes(r.requires) || r.id === 'vale').map(region => (
            <div key={region.id}>
              <h3 className={styles.region}>{region.name}</h3>
              <ul className={styles.list} aria-label={region.name}>
                {ENCOUNTERS.filter(e => e.region === region.id).map(e => {
                  const rival = getRival(e.rivalId), open = isUnlocked(mage, e), done = mage.cleared.includes(e.id);
                  return (
                    <li key={e.id} className={`${styles.row} ${open ? '' : styles.locked}`}>
                      <span>{rival.name}{done ? ' ✓' : ''}<small>{e.title}{done ? '' : ` · first win: ${e.firstWin.cards?.map(id => getCard(id).name).join(', ') ?? ''}${e.firstWin.relics?.length ? `, ${e.firstWin.relics.map(id => relicDef(id)?.name).join(', ')}` : ''}`}</small></span>
                      <button type="button" className={`${ladder.button} ${ladder.primary}`} disabled={!open || !validation.ok || !!offer}
                        onClick={() => onStart(e.id)}>{open ? done ? 'Duel again' : 'Duel' : 'Locked'}</button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {REGIONS.filter(r => r.requires && !mage.cleared.includes(r.requires)).map(r => (
            <p key={r.id} className={ladder.subtitle}>{r.name}: opens when you beat {getRival(ENCOUNTERS.find(e => e.id === r.requires)!.rivalId).name}.</p>
          ))}
        </section>

        <div className={ladder.detail}>
          <section className={ladder.deck} aria-labelledby="mage-deck">
            <div className={ladder.sectionHead}>
              <h2 id="mage-deck">Deck</h2>
              <button type="button" className={ladder.button} onClick={onBuildDeck}>Build deck</button>
            </div>
            <p>{validation.size} cards · {validation.points.total}/{deckBudgetOf(mage)} points · {mage.learned.length} cards learned</p>
            {!validation.ok && <ul className={ladder.errors}>{validation.errors.map(error => <li key={error}>{error}</li>)}</ul>}
            <p className={ladder.subtitle}>Perks: {mage.perks.length ? mage.perks.map(perkName).join(', ') : 'none yet'}</p>
          </section>

          <section className={ladder.deck} aria-labelledby="relics-title">
            <h2 id="relics-title">Relics</h2>
            {mage.relics.length === 0 && <p className={ladder.subtitle}>No relics yet. Bosses and the market have them.</p>}
            {Array.from({ length: EQUIP_SLOTS }, (_, slot) => (
              <label key={slot} className={styles.row}>Slot {slot + 1}
                <select className={ladder.select} aria-label={`Relic slot ${slot + 1}`} value={mage.equipped[slot] ?? ''}
                  onChange={e => onChange(equip(mage, slot, (e.target.value || null) as RelicId | null))}>
                  <option value="">Empty</option>
                  {mage.relics.map(id => <option key={id} value={id}>{relicDef(id)?.name}: {relicDef(id)?.text}</option>)}
                </select>
              </label>
            ))}
          </section>

        </div>
      </div>
    </main>
  );
}

/** The market: buys go through the campaign's purchase rules; failures leave the mage unchanged. */
interface MarketProps {
  mage: Mage;
  onChange: (mage: Mage) => void;
  title?: string;
  shop?: ShopItem[];
  /** Shown as a dialog (the overworld): a Leave button in the header, and the list fills the dialog. */
  onClose?: () => void;
}

/** After a school trial: change to that school, once, for gold (two clicks, since it can't be undone). */
function SchoolChange({ mage, onChange }: { mage: Mage; onChange: (mage: Mage) => void }) {
  const [confirm, setConfirm] = useState<School | null>(null);
  const open = (Object.entries(SCHOOL_TRIALS) as [School, string][])
    .filter(([sc, trial]) => mage.cleared.includes(trial) && mage.school !== sc && !mage.schoolChanged);
  if (!open.length) return null;
  return (
    <section className={ladder.encounter} aria-label="School trials">
      {open.map(([sc]) => {
        const block = schoolChangeBlock(mage, sc);
        return (
          <p key={sc}>
            You passed the {SCHOOL_NAME[sc]} trial. Become a {SCHOOL_NAME[sc]} mage for {SCHOOL_CHANGE_COST} gold?
            {' '}You can only change school once{mage.school ? `, and your ${SCHOOL_NAME[mage.school]} cards leave your decks` : ''}.{' '}
            {confirm === sc ? (
              <>
                <button type="button" className={`${ladder.button} ${ladder.primary}`}
                  onClick={() => { const r = changeSchool(mage, sc); if (r.ok) onChange(r.mage); setConfirm(null); }}>
                  Yes, become {SCHOOL_NAME[sc]}
                </button>{' '}
                <button type="button" className={ladder.button} onClick={() => setConfirm(null)}>Not now</button>
              </>
            ) : (
              <button type="button" className={ladder.button} disabled={!!block} title={block ?? undefined} onClick={() => setConfirm(sc)}>
                {block ?? `Become ${SCHOOL_NAME[sc]} (${SCHOOL_CHANGE_COST} g)`}
              </button>
            )}
          </p>
        );
      })}
    </section>
  );
}

export function MarketPanel({ mage, onChange, title = 'Market', shop: items, onClose }: MarketProps) {
  const [shopNote, setShopNote] = useState<string | null>(null);
  const shop = shopFor(mage, items).filter(item => !item.card || !mage.learned.includes(item.card));
  return (
    <section className={`${ladder.deck} ${onClose ? styles.marketDialog : ''}`} aria-labelledby="shop-title">
            <div className={ladder.sectionHead}>
              <h2 id="shop-title">{title}</h2>
              <span className={styles.gold}>{mage.gold} gold</span>
              {onClose && <button type="button" className={ladder.button} onClick={onClose} autoFocus>Leave (Esc)</button>}
            </div>
            {shopNote && <p role="alert">{shopNote}</p>}
            <ul className={`${styles.list} ${onClose ? styles.shopFill : styles.shop}`}>
              {shop.map(item => {
                const label = item.card ? getCard(item.card).name : relicDef(item.relic!)?.name ?? '';
                const sub = item.card ? `${getCard(item.card).school ? SCHOOL_NAME[getCard(item.card).school!] : ELEMENT_NAME[getCard(item.card).el]} ${getCard(item.card).type}` : relicDef(item.relic!)?.text;
                const owned = item.relic && mage.relics.includes(item.relic);
                const locked = item.requires && !mage.cleared.includes(item.requires);
                return (
                  <li key={item.id} className={`${styles.row} ${locked ? styles.locked : ''}`}>
                    <span>{label}<small>{sub}{locked ? ' · not yet available' : ''}</small></span>
                    <button type="button" className={ladder.button} disabled={!!owned} aria-label={`Buy ${label} for ${item.price} gold`}
                      onClick={() => {
                        const r = buy(mage, item.id, items);
                        setShopNote(r.ok ? `Bought ${label}.` : r.error);
                        if (r.ok) onChange(r.mage);
                      }}>{owned ? 'Owned' : `${item.price} g`}</button>
                  </li>
                );
              })}
            </ul>
          </section>
  );
}
