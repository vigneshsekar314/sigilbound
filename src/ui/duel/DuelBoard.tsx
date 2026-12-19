import type { CSSProperties } from 'react';
import { getCard } from '../../data/catalog';
import { ELEMENTS, ELEMENT_NAME, KEYWORDS } from '../../data/elements';
import { CHRONO_MAX, HASTEN_COST, chargeMax, SCHOOL_NAME, TERRAIN_NAME, TERRAIN_TEXT, bossIntent, cardText, elementPower, laneTerrain, unitConditions, unitView, type DuelEvent, type DuelState, type SideId, type Target } from '../../engine';
import { ElementIcon } from '../shared/icons';
import styles from './DuelScreen.module.css';

interface Props {
  state: DuelState;
  event: DuelEvent | null;
  targets: Target[];
  moveFrom: number | null;
  /** Your Volley unit being aimed, and the enemy slots it can aim at. */
  aiming?: { slot: number; targets: number[] } | null;
  /** Your units that can be clicked to aim (Volley, your turn, nothing selected). */
  aimable?: number[];
  onSlot: (side: SideId, slot: number) => void;
  onMage: (side: SideId) => void;
}

function slotEffect(event: DuelEvent | null, side: SideId, slot: number) {
  if (!event || !('slot' in event) || event.side !== side || event.slot !== slot) return null;
  switch (event.type) {
    case 'attack': return 'strike';
    case 'damage':
    case 'die': return 'hit';
    case 'heal':
    case 'summon':
    case 'move': return 'gain';
    case 'status': return event.status === 'cleanse' ? 'gain' : 'hit';
    default: return null;
  }
}

function DuelSide({ side, state, event, targets, moveFrom, aiming, aimable = [], onSlot, onMage }: Props & { side: SideId }) {
  const duelist = state[side];
  const name = state.names[side];
  const mageTarget = targets.some(target => target.kind === 'mage' && target.side === side);
  const mageEvent = (event?.type === 'damageMage' || event?.type === 'healMage' || event?.type === 'fatigue') &&
    event.side === side ? event : null;
  const life = Math.max(0, duelist.life);
  const active = state.phase === 'main' && state.turn === side;

  return (
    <div className={styles.side} data-side={side} aria-label={`${name}’s side`}>
      <div className={styles.mageRow} data-active={active || undefined}>
        <button type="button" className={styles.mage} aria-label={`${name} mage, ${life} life`}
          disabled={!mageTarget} data-target={mageTarget || undefined} onClick={() => onMage(side)}>
          <strong>{name}</strong>
          <span className={styles.life}>{life}<small> / {duelist.maxLife} life</small></span>
          <span className={styles.lifeBar} aria-hidden="true"
            style={{ '--life': `${duelist.maxLife > 0 ? life / duelist.maxLife * 100 : 0}%` } as CSSProperties} />
          {mageEvent && (
            <span className={styles.amount} data-effect={mageEvent.type === 'healMage' ? 'gain' : 'hit'}>
              {mageEvent.type === 'healMage' ? '+' : '−'}{mageEvent.amount}
            </span>
          )}
        </button>
        <dl className={styles.resources}>
          <div><dt>Mana</dt><dd>{duelist.mana}/{duelist.maxMana}</dd></div>
          <div><dt>Hand</dt><dd>{duelist.hand.length}</dd></div>
          <div><dt>Deck</dt><dd>{duelist.deck.length}</dd></div>
          {duelist.school && (
            <div title={duelist.school === 'shadow' ? 'Shadow cards cost life (you must stay at 1 or more).'
              : duelist.school === 'holy' ? 'Holy: +1 charge per point you heal or prevent. Holy cards cost charge.'
              : duelist.school === 'artifice' ? `Artifice: units enter as blueprints and complete after a few turns. Click your blueprint to hasten it (${HASTEN_COST} mana a turn).`
              : duelist.school === 'chrono' ? `Chrono: mana left unspent at the end of your turn becomes charge (max ${CHRONO_MAX}). Chrono cards cost charge.`
              : 'Summoning: +1 charge whenever any unit enters play. Summoning cards cost charge.'}>
              <dt>{SCHOOL_NAME[duelist.school]}</dt>
              <dd>{duelist.school === 'shadow' ? 'life' : duelist.school === 'artifice' ? 'mana' : `${duelist.charge}/${chargeMax(duelist.school)}`}</dd>
            </div>
          )}
        </dl>
        <dl className={styles.elements} aria-label={`${name} Attunement and power`}>
          {ELEMENTS.map(element => {
            const attunement = duelist.attune[element];
            const power = elementPower(state, side, element);
            return (
              <div key={element} className={`el-${element}`}>
                <dt><ElementIcon el={element} /> <span>{ELEMENT_NAME[element]}</span></dt>
                <dd title={`${attunement} attuned · ${power} power`}>
                  {attunement} / {power}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
      <div className={styles.slots} role="group" aria-label={`${name} lanes`}
        style={{ '--slots': state.rules.slots } as CSSProperties}>
        {duelist.slots.map((unit, slot) => {
          const aimTarget = side === 'e' && !!aiming?.targets.includes(slot);
          const targetable = aimTarget || (side === 'p' && aimable.includes(slot) && targets.length === 0) || targets.some(target => {
            if (target.side !== side || target.kind === 'mage') return false;
            if (target.kind === 'slot') return target.slot === slot;
            return moveFrom === null ? target.from === slot : target.from === moveFrom && target.slot === slot;
          });
          const source = side === 'p' && (moveFrom === slot || aiming?.slot === slot);
          const view = unitView(state, side, slot);
          const card = unit ? getCard(unit.id) : null;
          const keywords = unit?.kw.map(keyword => KEYWORDS[keyword].name) ?? [];
          const conditions = unit ? unitConditions(unit) : [];
          if (unit?.sick && !unit.frozen && !unit.kw.includes('swift')) conditions.push('Summoning');
          if (view && view.armour > 0) conditions.push(`Armour ${view.armour}`);
          if (unit?.shield) conditions.push('Shielded');
          const terrain = laneTerrain(state, slot);
          if (unit && terrain === 'ruins' && !unit.kw.includes('ward')) conditions.push('Ward (Ruins)');
          const intent = side === 'p' ? bossIntent(state) : null;
          const threatened = intent !== null && intent.lane === slot;
          const status = conditions.length ? conditions.join(', ') : null;
          const description = unit
            ? [...unit.kw.map(keyword => KEYWORDS[keyword].text), cardText(unit.id, state, side)].filter(Boolean).join(' ')
            : undefined;
          const effect = slotEffect(event, side, slot);
          const amount = (event?.type === 'damage' || event?.type === 'heal') && event.side === side && event.slot === slot
            ? event.amount : null;
          return (
            <button key={slot} type="button" className={`${styles.slot} ${unit ? `el-${unit.el}` : ''}`}
              aria-label={`${name} lane ${slot + 1}${terrain ? ` (${TERRAIN_NAME[terrain]})` : ''}${threatened ? ' (threatened)' : ''}, ${unit && card ? `${card.name}, ${view?.atk ?? unit.atk} attack, ${Math.max(0, unit.hp)} life${status ? `, ${status}` : ''}` : 'empty'}`}
              title={[description, terrain && `${TERRAIN_NAME[terrain]}: ${TERRAIN_TEXT[terrain]}`, threatened && intent.text].filter(Boolean).join('\n') || undefined}
              data-terrain={terrain ?? undefined} data-threat={threatened || undefined}
              disabled={!targetable && !source}
              data-target={targetable || undefined} data-source={source || undefined} data-effect={effect ?? undefined}
              onClick={() => onSlot(side, slot)}>
              {unit && card ? (
                <>
                  <strong className={styles.unitName}><ElementIcon el={unit.el} /> {card.name}</strong>
                  <span className={styles.status}>{[status, ...keywords].filter(Boolean).join(' · ')}</span>
                  <span className={styles.unitStats}><span title={view && view.atk !== unit.atk ? `${unit.atk} base, ${view.atk - unit.atk > 0 ? '+' : ''}${view.atk - unit.atk} from species and card bonuses` : undefined}>{view?.atk ?? unit.atk}{view && view.atk !== unit.atk ? '*' : ''} <small>atk</small></span><span>{Math.max(0, unit.hp)} <small>hp</small></span></span>
                </>
              ) : <span className={styles.laneNumber}>{slot + 1}</span>}
              {(terrain || threatened) && (
                <span className={styles.terrain} aria-hidden="true">
                  {threatened && <span className={styles.threat}>⚠ </span>}{terrain ? TERRAIN_NAME[terrain] : ''}
                </span>
              )}
              {amount !== null && <span className={styles.amount} data-effect={effect ?? undefined}>{effect === 'gain' ? '+' : '−'}{amount}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DuelBoard(props: Props) {
  return (
    <div className={styles.battlefield}>
      <DuelSide side="e" {...props} />
      <div className={styles.laneDivider} aria-hidden="true" />
      <DuelSide side="p" {...props} />
    </div>
  );
}
