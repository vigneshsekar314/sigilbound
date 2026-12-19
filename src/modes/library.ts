// The card library's memory: which cards have been seen. A card is seen once it is owned, or once it
// has shown itself in any duel (in your hand, played, summoned, attuned or on either board).
// Ownership itself is not stored here: it comes from the ladder collection and the campaign mage.
import { CARD_LIST } from '../data/catalog';
import { saved } from '../platform/storage';

const KEY = 'seen';
const KNOWN = new Set(CARD_LIST.map(c => c.id));

export function loadSeen(): Set<string> {
  const raw = saved.get<{ v?: number; ids?: unknown } | null>(KEY, null);
  const ids = Array.isArray(raw?.ids) ? raw.ids : [];
  return new Set(ids.filter((id): id is string => typeof id === 'string' && KNOWN.has(id)));
}

/** Adds cards to the seen set (saved). Returns the same set object if nothing was new. */
export function noteSeen(seen: Set<string>, ids: Iterable<string>): Set<string> {
  const fresh = [...ids].filter(id => KNOWN.has(id) && !seen.has(id));
  if (!fresh.length) return seen;
  const next = new Set([...seen, ...fresh]);
  saved.set(KEY, { v: 1, ids: [...next] });
  return next;
}
