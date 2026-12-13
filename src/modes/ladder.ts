import { RIVALS, type RivalDef } from '../data/rivals';
import { expandDeck, rivalDeck, type DeckCards } from '../decks';
import type { DuelResult, DuelSetup } from '../engine';
import { saved } from '../platform/storage';

const PROGRESS_KEY = 'ladderProgress';
const LEGACY_ORDER = ['pip', 'marrow', 'sable', 'morrow', 'grudge', 'nerissa', 'vesper', 'brannoc', 'archon'];

export function loadLadderProgress(): string[] {
  const progress = saved.get<{ v?: number; beaten?: unknown } | null>(PROGRESS_KEY, null);
  if (progress?.v === 1 && Array.isArray(progress.beaten)) {
    const beaten = progress.beaten;
    return RIVALS.filter(rival => beaten.includes(rival.id)).map(rival => rival.id);
  }

  const legacy = saved.get<{ v?: number; beaten?: unknown } | null>('progress', null);
  if (!Array.isArray(legacy?.beaten)) return [];
  const flags = legacy.beaten;
  return LEGACY_ORDER.filter((id, index) => {
    if (legacy.v) return flags[index] === true;
    if (id === 'nerissa') return false;
    if (id === 'archon') return flags[index] === true || flags[5] === true;
    return flags[index] === true;
  });
}

export function saveLadderProgress(beaten: string[]): void {
  saved.set(PROGRESS_KEY, { v: 1, beaten });
}

export function isRivalUnlocked(index: number, beaten: string[]): boolean {
  const rival = RIVALS[index];
  const previous = RIVALS[index - 1];
  return Boolean(rival && (!previous || beaten.includes(previous.id) || beaten.includes(rival.id)));
}

export function recordLadderResult(beaten: string[], result: DuelResult): string[] {
  if (result.winner !== 'player' || beaten.includes(result.rivalId)) return beaten;
  return RIVALS.filter(rival => rival.id === result.rivalId || beaten.includes(rival.id)).map(rival => rival.id);
}

export function ladderSetup(rival: RivalDef, cards: DeckCards, seed: number): DuelSetup {
  return {
    context: 'ladder',
    seed,
    player: { name: 'You', deck: expandDeck(cards) },
    rival: {
      id: rival.id, name: rival.name, short: rival.short, deck: rivalDeck(rival),
      life: rival.life, modifiers: rival.modifiers, ai: rival.ai,
    },
  };
}
