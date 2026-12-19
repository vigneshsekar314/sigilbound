// Saving the mage. One campaign save; junk or a newer version loads as "no mage".
import { CARDS } from '../data/catalog';
import { ELEMENTS } from '../data/elements';
import { defaultDeck, sanitizeStore } from '../decks';
import { saved } from '../platform/storage';
import { EQUIP_SLOTS, PERKS, RELICS, type PerkId, type RelicId } from './data';
import { deckBudgetOf, type Mage } from './mage';
import { sanitizeWorld } from '../world/world';

const KEY = 'campaign';

const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);

/** Repairs a loaded mage: drops unknown cards, perks and relics; keeps numbers in range. Null if unusable. */
export function sanitizeMage(raw: unknown): Mage | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Partial<Mage>;
  if (m.v !== 1 || typeof m.name !== 'string' || !ELEMENTS.includes(m.affinity as never)) return null;
  const learned = strings(m.learned).filter(id => CARDS[id]);
  const perks = strings(m.perks).filter((id): id is PerkId => PERKS.some(p => p.id === id));
  const relics = strings(m.relics).filter((id): id is RelicId => RELICS.some(r => r.id === id));
  const equipped = Array.from({ length: EQUIP_SLOTS }, (_, i) => {
    const r = Array.isArray(m.equipped) ? m.equipped[i] : null;
    return typeof r === 'string' && relics.includes(r as RelicId) ? r as RelicId : null;
  });
  const offers = Array.isArray(m.offers) ? m.offers.map(o => strings(o).filter((id): id is PerkId => PERKS.some(p => p.id === id))).filter(o => o.length > 0) : [];
  const num = (x: unknown, min: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.floor(x)) : d);
  const mage: Mage = {
    v: 1, name: m.name, portrait: num(m.portrait, 0, 0), affinity: m.affinity!, seed: num(m.seed, 0, 1),
    level: num(m.level, 1, 1), xp: num(m.xp, 0, 0), gold: num(m.gold, 0, 0), learned, perks, offers, relics, equipped,
    cleared: strings(m.cleared), claimed: strings(m.claimed),
    decks: sanitizeStore(m.decks),
  };
  if (m.school === 'summoning' || m.school === 'shadow' || m.school === 'holy' || m.school === 'chrono' || m.school === 'artifice') mage.school = m.school;
  if (m.schoolChanged === true) mage.schoolChanged = true;
  const world = sanitizeWorld(m.world);
  if (world) mage.world = world;
  if (!mage.decks.slots[mage.decks.active]) {
    mage.decks.slots[mage.decks.active] = { name: `${mage.name}'s deck`, cards: defaultDeck([mage.affinity], learned, deckBudgetOf(mage)) };
  }
  return mage;
}

export function loadMage(): Mage | null { return sanitizeMage(saved.get<unknown>(KEY, null)); }
export function saveMage(mage: Mage | null): void { if (mage) saved.set(KEY, mage); else saved.remove(KEY); }
