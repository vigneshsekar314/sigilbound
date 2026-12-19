// Effective mana cost: the one number used for legality, payment, the AI and display.
import { getCard } from '../data/catalog';
import type { CardId, DuelState, SideId } from './types';

/** Ogres in hand cost 1 less for each of the side's own Ogres that has fallen (max 3). */
export function ogreDiscount(s: DuelState, side: SideId, id: CardId): number {
  if (getCard(id).species !== 'ogre') return 0;
  return Math.min(3, s[side].fallen.filter(f => getCard(f).species === 'ogre').length);
}

/** Drakes (Hoard) cost 1 less for each other Drake in the side's hand (max 2). */
export function hoardDiscount(s: DuelState, side: SideId, id: CardId): number {
  if (!getCard(id).kw.includes('hoard')) return 0;
  const drakes = s[side].hand.filter(h => getCard(h).species === 'drake').length;
  return Math.min(2, Math.max(0, drakes - (s[side].hand.includes(id) ? 1 : 0)));
}

/**
 * Mana cards: base cost minus the side's discount (at most rules.maxDiscount), never below rules.costFloor.
 * A card whose base cost is already under the floor keeps it.
 */
export function cardCost(s: DuelState, side: SideId, id: CardId): number {
  const card = getCard(id), base = card.cost;
  if (card.school) return base;   // school costs (charge, life) are never discounted
  const discount = Math.min(s[side].discount, s.rules.maxDiscount) + ogreDiscount(s, side, id) + hoardDiscount(s, side, id);
  return Math.max(Math.min(base, s.rules.costFloor), base - discount);
}
