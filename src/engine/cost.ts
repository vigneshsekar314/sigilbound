// Effective mana cost: the one number used for legality, payment, the AI and display.
import { getCard } from '../data/catalog';
import type { CardId, DuelState, SideId } from './types';

/**
 * Base cost minus the side's discount (at most rules.maxDiscount), never below rules.costFloor.
 * A card whose base cost is already under the floor keeps it.
 */
export function cardCost(s: DuelState, side: SideId, id: CardId): number {
  const base = getCard(id).cost;
  const discount = Math.min(s[side].discount, s.rules.maxDiscount);
  return Math.max(Math.min(base, s.rules.costFloor), base - discount);
}
