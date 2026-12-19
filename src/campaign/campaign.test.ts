// @vitest-environment jsdom
// Cycle 6: mage progression and rewards (pure campaign rules).
import { beforeEach, describe, expect, it } from 'vitest';
import { validateDeck } from '../decks';
import { createDuel, type DuelResult } from '../engine';
import { ENCOUNTERS, PERKS, STARTING_GOLD } from './data';
import {
  addXp, campaignSetup, choosePerk, createMage, deckBudgetOf, isUnlocked, mageCollection, mageModifiers, mergeModifiers, xpToNext, type Mage,
} from './mage';
import { applyDuelResult, buy, equip, grant, priceOfCard, valeShop } from './rewards';
import { loadMage, sanitizeMage, saveMage } from './store';

const win = (rivalId: string): DuelResult => ({ winner: 'player', rounds: 9, playerLife: 20, rivalLife: 0, rivalId });
const loss = (rivalId: string): DuelResult => ({ winner: 'rival', rounds: 9, playerLife: 0, rivalLife: 10, rivalId });
const fresh = (): Mage => createMage({ name: 'Ilsa', portrait: 2, affinity: 'ember', school: 'shadow', seed: 42 });

beforeEach(() => localStorage.clear());

describe('mage creation', () => {
  it('starts at level 1 with gold, its affinity cores, two school cards and a legal deck', () => {
    const m = fresh();
    expect([m.level, m.xp, m.gold]).toEqual([1, 0, STARTING_GOLD]);
    expect(m.learned).toContain('e1');
    expect(m.learned).toContain('sh1');
    expect(m.learned).not.toContain('t1');
    const deck = m.decks.slots[0]!;
    expect(validateDeck(deck.cards, mageCollection(m), deckBudgetOf(m)).ok).toBe(true);
    expect(createMage({ name: '   ', portrait: 99, affinity: 'tide', seed: 1 })).toMatchObject({ name: 'Nameless', portrait: 5 });
  });

  it('the affinity gives 1 starting attunement in its element', () => {
    expect(mageModifiers(fresh()).startingAttune).toEqual({ ember: 1 });
  });
});

describe('levels and perks', () => {
  it('a first win at tier 1 gives a level and queues an offer of 3 distinct perks', () => {
    const { mage, report } = applyDuelResult(fresh(), 'vale-pip', win('pip'), 'seed-1');
    expect(report.levels).toBe(1);
    expect(mage.level).toBe(2);
    expect(mage.offers).toHaveLength(1);
    expect(new Set(mage.offers[0]).size).toBe(3);
  });

  it('choosing a perk applies it; a perk not on offer changes nothing', () => {
    let m = addXp(fresh(), xpToNext(1)).mage;
    const offered = m.offers[0]!;
    const notOffered = PERKS.map(p => p.id).find(id => !offered.includes(id))!;
    expect(choosePerk(m, notOffered)).toBe(m);
    m = choosePerk(m, offered[0]!);
    expect(m.perks).toEqual([offered[0]]);
    expect(m.offers).toEqual([]);
  });

  it('several levels at once queue several offers without repeating perks', () => {
    const m = addXp(fresh(), 40 + 60 + 80).mage;
    expect(m.level).toBe(4);
    expect(m.offers).toHaveLength(3);
    expect(m.offers.map(o => o.length)).toEqual([3, 3, 2]);   // only 8 perks exist
    expect(new Set(m.offers.flat()).size).toBe(8);
  });

  it('levels raise the deck budget; Deep Pockets adds more', () => {
    const m = fresh();
    expect(deckBudgetOf({ ...m, level: 3 })).toBe(deckBudgetOf(m) + 20);
    expect(deckBudgetOf({ ...m, perks: ['deepPockets'] })).toBe(deckBudgetOf(m) + 15);
  });
});

describe('rewards', () => {
  it('first wins teach cards usable in the builder; the encounter unlocks the next one', () => {
    const m = applyDuelResult(fresh(), 'vale-pip', win('pip'), 'a').mage;
    expect(m.learned).toContain('x_kindle');
    expect(mageCollection(m)).toContain('e8');
    expect(m.cleared).toEqual(['vale-pip']);
    expect(isUnlocked(m, ENCOUNTERS[1]!)).toBe(true);
    expect(isUnlocked(fresh(), ENCOUNTERS[1]!)).toBe(false);
  });

  it('a repeated result key or a repeat win never double-grants the one-time reward', () => {
    const once = applyDuelResult(fresh(), 'vale-pip', win('pip'), 'k').mage;
    expect(applyDuelResult(once, 'vale-pip', win('pip'), 'k').mage).toBe(once);
    const again = applyDuelResult(once, 'vale-pip', win('pip'), 'k2');
    expect(again.report.cards).toEqual([]);
    expect(again.report.gold).toBe(12);        // half of 25
    expect(again.mage.learned.filter(id => id === 'x_kindle')).toHaveLength(1);
  });

  it('a loss pays a little and clears nothing', () => {
    const { mage, report } = applyDuelResult(fresh(), 'vale-pip', loss('pip'), 'l');
    expect(report).toMatchObject({ xp: 10, gold: 3 });
    expect(mage.cleared).toEqual([]);
  });

  it('Bounty Hunter adds gold; a keyed grant is given once', () => {
    const r = applyDuelResult({ ...fresh(), perks: ['bountyHunter'] }, 'vale-pip', loss('pip'), 'x');
    expect(r.report.gold).toBe(4);
    const g = grant(fresh(), { gold: 10 }, 'scroll:1').mage;
    expect(grant(g, { gold: 10 }, 'scroll:1').mage).toBe(g);
  });
});

describe('shop', () => {
  it('a purchase takes gold and teaches the card; a failed one leaves everything unchanged', () => {
    const m = fresh();
    const price = priceOfCard('t1')!;
    const r = buy(m, 'card:t1');
    expect(r.ok).toBe(true);
    expect(r.mage.gold).toBe(m.gold - price);
    expect(r.mage.learned).toContain('t1');
    for (const [id, why] of [['card:t1', 'Already learned.'], ['card:x_kindle', 'Not sold here.'], ['relic:ringOfVigor', 'Not enough gold.'], ['relic:sageLens', 'Not available yet.']] as const) {
      const fail = buy(r.mage, id);
      expect(fail.ok).toBe(false);
      expect(fail.mage).toBe(r.mage);
      if (!fail.ok) expect(fail.error).toBe(why);
    }
  });

  it("won't sell another school's cards", () => {
    const m = { ...fresh(), gold: 999 };                // a Shadow mage
    expect(buy(m, 'card:ho1')).toMatchObject({ ok: false, error: 'That belongs to another school.' });
    expect(buy(m, 'card:sh3').ok).toBe(true);
  });

  it('sells every core card, never rares or tokens', () => {
    const ids = valeShop().map(i => i.card).filter(Boolean);
    expect(ids).toContain('f1');
    expect(ids).not.toContain('x_kindle');
    expect(ids).not.toContain('tok_wisp');
  });
});

describe('relics and duel modifiers', () => {
  it('equipped relics and perks become explicit duel modifiers in the next campaign duel', () => {
    let m = grant(fresh(), { relics: ['golemCore', 'ringOfVigor', 'heartstone'] }).mage;
    m = equip(equip(m, 0, 'golemCore'), 1, 'ringOfVigor');
    m = { ...m, perks: ['meditation', 'vigor'] };
    const setup = campaignSetup(m, 'vale-pip', 7);
    expect(setup.player.life).toBe(47);
    expect(setup.player.modifiers).toMatchObject({ startingUnits: [{ slot: 0, card: 's1' }], lifePerTurn: 1, startingAttune: { ember: 1 } });
    expect(setup.player.school).toBe('shadow');
    const duel = createDuel(setup);
    expect(duel.p.slots[0]?.id).toBe('s1');
    expect(duel.p.attune.ember).toBe(1);
    // moving a relic to the other slot empties the first; an unowned relic can't be equipped
    const moved = equip(m, 1, 'golemCore');
    expect(moved.equipped).toEqual([null, 'golemCore']);
    expect(equip(m, 0, 'swiftBoots')).toBe(m);
  });

  it('merges modifiers: numbers add, flags or, attunement sums', () => {
    expect(mergeModifiers([{ lifePerTurn: 1, startingAttune: { ember: 1 } }, { lifePerTurn: 1, firstUnitEachTurnSwift: true, startingAttune: { ember: 1, tide: 1 } }]))
      .toEqual({ lifePerTurn: 2, firstUnitEachTurnSwift: true, startingAttune: { ember: 2, tide: 1 } });
  });
});

describe('saving', () => {
  it('restores levels, learned cards, gold, loadout and claims', () => {
    let m = applyDuelResult(fresh(), 'vale-pip', win('pip'), 's1').mage;
    m = choosePerk(m, m.offers[0]![0]!);
    m = equip(grant(m, { relics: ['sageLens'] }).mage, 0, 'sageLens');
    saveMage(m);
    expect(loadMage()).toEqual(m);
  });

  it('repairs junk and refuses unusable saves', () => {
    expect(sanitizeMage(null)).toBeNull();
    expect(sanitizeMage({ v: 2, name: 'x', affinity: 'ember' })).toBeNull();
    const m = sanitizeMage({ v: 1, name: 'Old', affinity: 'tide', learned: ['t1', 'nope'], relics: ['nope'], equipped: ['nope', null], gold: -5 })!;
    expect(m.learned).toEqual(['t1']);
    expect(m.relics).toEqual([]);
    expect(m.gold).toBe(0);
    expect(m.decks.slots[0]).not.toBeNull();
  });
});

describe('Cycle 8 encounters', () => {
  it('Marrow fights on terrain and Morrow is a boss with phases', () => {
    const m = { ...fresh(), cleared: ['vale-pip', 'vale-marrow', 'vale-sable'] };
    expect(campaignSetup(m, 'vale-marrow', 1).terrain).toEqual([null, 'ley', 'ruins', 'ruins', 'bog', null]);
    expect(campaignSetup(m, 'vale-morrow', 1).rival.boss).toBe('morrow');
    expect(campaignSetup(m, 'vale-pip', 1).terrain).toBeUndefined();
  });
});
