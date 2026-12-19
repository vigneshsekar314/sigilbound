// Effective mana cost: the one number used for legality, payment, the AI and display.
import { getCard } from '../data/catalog';
import type { CardId, DuelState, SideId } from './types';

/**
 * Mana cards: base cost minus the side's discount (at most rules.maxDiscount), never below rules.costFloor.
 * A card whose base cost is already under the floor keeps it.
 */
export function cardCost(s: DuelState, side: SideId, id: CardId): number {
  const card = getCard(id), base = card.cost;
  if (card.school) return base;   // school costs (charge, life) are never discounted
  const discount = Math.min(s[side].discount, s.rules.maxDiscount);
  return Math.max(Math.min(base, s.rules.costFloor), base - discount);
}
