// A card as it appears in hand, previews and the deck builder. Shared by the duel UI and the deck
// builder; styling via CardFace.module.css. Pass className for state (selected, dull...).
import { getCard } from '../../data/catalog';
import { ELEMENT_NAME, KEYWORDS } from '../../data/elements';
import { cardText, effectiveCost, type DuelState, type SideId } from '../../engine';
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
  return (
    <div className={`${styles.card} el-${card.el} ${className}`} data-card={card.id}>
      <div className={styles.top}>
        <span className={styles.cost} data-discounted={cost < card.cost || undefined}
          title={cost < card.cost ? `Discounted from ${card.cost}` : undefined}>{cost}</span>
        <ElementIcon el={card.el} />
      </div>
      <div className={styles.name}>{card.name}</div>
      <div className={styles.type}>{ELEMENT_NAME[card.el]} {card.type}{card.rarity === 'rare' ? ' · rare' : ''}</div>
      {card.kw.length > 0 && <div className={styles.kw}>{card.kw.map(k => KEYWORDS[k].name).join(' · ')}</div>}
      <div className={styles.text}>{cardText(card.id, state, side)}</div>
      {card.type === 'unit' && (
        <div className={styles.stats}>
          <span>{card.atk}<small>atk</small></span>
          <span>{card.hp}<small>hp</small></span>
        </div>
      )}
    </div>
  );
}
