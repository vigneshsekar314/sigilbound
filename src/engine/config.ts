// Default rule numbers (ROADMAP.md §2). Tune here; a DuelSetup can override per duel.
import type { RuleConfig } from './types';

export const DEFAULT_RULES: RuleConfig = {
  slots: 6,
  startingLife: 40,
  manaCap: 15,
  manaGrowthPerTurn: 1,
  handMax: 8,
  startHandFirst: 4,
  startHandSecond: 5,
  drawsPerTurn: 1,
  attunesPerTurn: 1,
  attuneImmediateMana: 1,
  elementBeatBonus: 1,
  costFloor: 1,
  maxDiscount: 2,
};
