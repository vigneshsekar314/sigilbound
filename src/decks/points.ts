// Deck points: what a deck "costs" against the player's budget (ROADMAP §2.3b).
//
// CARD POINTS = mana cost + 1, and +2 more for a rare card. Core and extra cards are priced alike.
//   Kindle (1, rare) 4 · Spark (1) 2 · Flame Hound (3) 4 · Pyre Titan (7) 8 · Oblivion (5, rare) 8
//   The +1 floor means every card costs something, so a deck's size always matters a little.
//
// ELEMENT MULTIPLIER on the deck's summed points: 1 element ×1.0, 2 ×1.15, 3 ×1.35 (4+ is not a
// legal player deck; it is priced ×1.6 only so the meter keeps rising). Total = round(raw × mult).
//
// BUDGET = 150 + 12 per beaten rival (150 at the start, 258 with all 9 rivals beaten).
//   - The starter deck (Ember + Tide cores ×2, trimmed priciest-first to fit) is ~33 cards, ~144 total.
//     The original seven cores of any two elements ×2 (28 cards) is 120–130 raw, 138–150 total.
//   - A 30-card mono-element deck of average cards (~4.5 points each) is ~135: fits at the start.
//   - A 40-card three-element deck averaging cost 3.5 is 180 raw ×1.35 = 243: needs most rivals.
//   - A 40-card three-element deck of cost-4+ cards is 240+ raw ×1.35 ≥ 324: never fits.
import { getCard } from '../data/catalog';
import type { CardId } from '../engine/types';
import type { DeckCards } from './index';

export const RARE_BONUS = 2;
export const BASE_BUDGET = 150;
export const BUDGET_PER_RIVAL = 12;

/** Multiplier by number of elements in the deck (index = element count). */
const MULTIPLIERS = [1, 1, 1.15, 1.35, 1.6];

export function cardPoints(id: CardId): number {
  const card = getCard(id);
  return card.cost + 1 + (card.rarity === 'rare' ? RARE_BONUS : 0);
}

export function elementMultiplier(elementCount: number): number {
  return MULTIPLIERS[Math.max(0, Math.min(MULTIPLIERS.length - 1, elementCount))] ?? 1;
}

/** Raw points (sum of card points × copies; unknown ids count 0). */
export function rawPoints(cards: DeckCards): number {
  let raw = 0;
  for (const [id, n] of Object.entries(cards)) {
    try { raw += cardPoints(id) * n; } catch { /* unknown card: validation reports it */ }
  }
  return raw;
}

export function totalPoints(raw: number, elementCount: number): number {
  return Math.round(raw * elementMultiplier(elementCount));
}

export function budgetFor(beatenCount: number): number {
  return BASE_BUDGET + BUDGET_PER_RIVAL * Math.max(0, beatenCount);
}
