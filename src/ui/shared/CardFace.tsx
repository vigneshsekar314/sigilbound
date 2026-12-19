// A card as it appears in hand, previews and the deck builder. Shared by the duel UI and the deck
// builder; styling via CardFace.module.css. Pass className for state (selected, dull...).
import { getCard } from '../../data/catalog';
import { ELEMENT_NAME, KEYWORDS, SPECIES_NAME, TERMS } from '../../data/elements';
import { cardText, costKind, effectiveCost, SCHOOL_NAME, type DuelState, type SideId } from '../../engine';
import { ElementIcon } from './icons';
import styles from './CardFace.module.css';

export interface CardFaceProps {
  cardId: string;
  /** With a state and side, scaling text ({dmg}) shows the live value. */
  state?: DuelState;
  side?: SideId;
  className?: string;
}

export function CardFace({ cardId, state, side, className = '' }: CardFaceProps) {
  const card = getCard(cardId);
  const cost = state && side ? effectiveCost(state, side, cardId) : card.cost;
  const text = cardText(card.id, state, side);
  const help = [
    ...card.kw.map(k => `${KEYWORDS[k].name}: ${KEYWORDS[k].text}`),
    ...Object.entries(TERMS).filter(([term]) => text.toLowerCase().includes(term.toLowerCase())).map(([term, t]) => `${term}: ${t}`),
  ].join('\n');
  return (
    <div className={`${styles.card} el-${card.el} ${className}`} data-card={card.id} title={help || undefined}>
      <div className={styles.top}>
        <span className={styles.cost} data-discounted={cost < card.cost || undefined} data-kind={costKind(card.id)}
          title={costKind(card.id) !== 'mana' ? `${cost} ${costKind(card.id)}` : cost < card.cost ? `Discounted from ${card.cost}` : undefined}>
          {cost}{costKind(card.id) === 'life' ? '♥' : costKind(card.id) === 'charge' ? '✦' : ''}</span>
        <ElementIcon el={card.el} />
      </div>
      <div className={styles.name}>{card.name}</div>
      <div className={styles.type}>{card.school ? SCHOOL_NAME[card.school] : ELEMENT_NAME[card.el]} {card.type}{card.species ? ` · ${SPECIES_NAME[card.species]}` : ''}{card.rarity === 'rare' ? ' · rare' : ''}</div>
      {card.kw.length > 0 && <div className={styles.kw}>{card.kw.map(k => KEYWORDS[k].name).join(' · ')}</div>}
      <div className={styles.text}>{text}</div>
      {card.type === 'unit' && (
        <div className={styles.stats}>
          <span>{card.atk}<small>atk</small></span>
          <span>{card.hp}<small>hp</small></span>
        </div>
      )}
    </div>
  );
}
