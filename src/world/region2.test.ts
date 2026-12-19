// Cycle 9 slice: Ogres, the Rimeforge Hollows (region 2) and the region transition.
import { describe, expect, it } from 'vitest';
import { CAMPAIGN_RIVALS, RIVALS, getRival } from '../data/rivals';
import { getCard } from '../data/catalog';
import { rivalDeck } from '../decks';
import { createMage, campaignSetup, isUnlocked, encounter, type Mage } from '../campaign/mage';
import { applyDuelResult, buy, hollowsShop } from '../campaign/rewards';
import { ENCOUNTERS, REGIONS } from '../campaign/data';
import { createDuel } from '../engine';
import { cardCost } from '../engine/cost';
import { makeUnit } from '../engine/play';
import { damageUnit } from '../engine/primitives';
import { resolveDeaths } from '../engine/effects';
import { liveCtx } from '../engine/state';
import { announce, castIntent } from '../engine/boss';
import { MAPS, RESPAWNS, type Facing } from './maps';
import { afterDuel, interact, questLog, sanitizeWorld, spottedBy, step, type WorldState } from './world';

const AI = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
const deck = (id: string) => Array.from({ length: 20 }, () => id);
const fresh = (): Mage => createMage({ name: 'Wren', portrait: 0, affinity: 'ember', seed: 9 });
const at = (map: WorldState['map'], x: number, y: number, facing: Facing = 'right', flags: string[] = []): WorldState => ({ v: 1, map, x, y, facing, flags });
const win = (rivalId: string) => ({ winner: 'player' as const, rounds: 9, playerLife: 10, rivalLife: 0, rivalId });

function duel() {
  const s = createDuel({ seed: 2, player: { name: 'You', deck: deck('s1') }, rival: { name: 'R', short: 'R', id: 'r', deck: deck('s1'), ai: AI } });
  s.phase = 'main';
  return s;
}

describe('Ogres', () => {
  it('Hunger: every living Ogre, on either side, grows +1/+1 when another unit dies', () => {
    const s = duel();
    s.p.slots[0] = makeUnit(s, 'p', 'og1');
    s.e.slots[3] = makeUnit(s, 'e', 'og1');
    s.e.slots[1] = makeUnit(s, 'e', 'e1');
    const ctx = liveCtx(s);
    damageUnit(ctx, 'e', 1, 5);
    resolveDeaths(ctx);
    expect([s.p.slots[0]!.atk, s.p.slots[0]!.hp]).toEqual([4, 6]);
    expect([s.e.slots[3]!.atk, s.e.slots[3]!.hp]).toEqual([4, 6]);
  });

  it('an Ogre in hand costs 1 less for each of your own fallen Ogres (max 3)', () => {
    const s = duel();
    expect(cardCost(s, 'p', 'og3')).toBe(7);
    s.p.fallen = ['og1', 'e1', 'og2'];
    expect(cardCost(s, 'p', 'og3')).toBe(5);
    expect(cardCost(s, 'e', 'og3')).toBe(7);
    s.p.fallen = ['og1', 'og1', 'og1', 'og1', 'og1'];
    expect(cardCost(s, 'p', 'og3')).toBe(4);
    expect(cardCost(s, 'p', 'og4')).toBe(2);   // Feast is not an Ogre
  });

  it('are campaign-only: not in catalog rivals\' decks, but Mok and the Forgemother field them', () => {
    for (const r of RIVALS) expect(Object.keys(rivalDeck(r).reduce((m, id) => ({ ...m, [id]: 1 }), {})).some(id => getCard(id).campaign), r.id).toBe(false);
    expect(rivalDeck(getRival('mok'))).toContain('og1');
    expect(rivalDeck(getRival('forgemother'))).toContain('og3');
    expect(CAMPAIGN_RIVALS.every(r => !RIVALS.includes(r))).toBe(true);
  });
});

describe('the Forgemother', () => {
  it('Ember Rain hits every unit for 1; Devour eats a small unit and heals her by its attack', () => {
    const s = createDuel({ seed: 2, player: { name: 'You', deck: deck('s1') }, rival: { name: 'F', short: 'F', id: 'f', deck: deck('s1'), ai: AI, boss: 'forgemother' } });
    s.phase = 'main';
    s.p.slots[0] = makeUnit(s, 'p', 'e1');   // 2/1
    s.p.slots[2] = makeUnit(s, 'p', 's10');  // 3/6
    const ctx = liveCtx(s);
    s.round = 2;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'emberRain', lane: null });
    castIntent(ctx, 'e');
    resolveDeaths(ctx);
    expect(s.p.slots[0]).toBeNull();
    expect(s.p.slots[2]!.hp).toBe(5);
    s.boss!.phase = 1;
    s.boss!.cast = 0;
    s.p.slots[4] = makeUnit(s, 'p', 'f1');   // 2/2
    s.e.life = 10;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'devour', lane: 4 });
    castIntent(ctx, 'e');
    expect(s.p.slots[4]).toBeNull();
    expect(s.e.life).toBe(12);
  });
});

describe('the Rimeforge Hollows', () => {
  it('opens after the vale boss; Mok unlocks the Ogres; the smithy sells them only after', () => {
    let m = { ...fresh(), gold: 999 };
    expect(isUnlocked(m, encounter('hollows-mok'))).toBe(false);
    m = { ...m, cleared: ['vale-pip', 'vale-marrow', 'vale-sable', 'vale-morrow'] };
    expect(isUnlocked(m, encounter('hollows-mok'))).toBe(true);
    expect(buy(m, 'card:og2', hollowsShop())).toMatchObject({ ok: false, error: 'Not available yet.' });
    m = applyDuelResult(m, 'hollows-mok', win('mok'), 'k').mage;
    expect(m.learned).toEqual(expect.arrayContaining(['og1', 'og3']));
    expect(buy(m, 'card:og2', hollowsShop()).ok).toBe(true);
    expect(campaignSetup(m, 'hollows-forgemother', 1).rival).toMatchObject({ boss: 'forgemother', life: 30 });
    expect(campaignSetup(m, 'hollows-grudge', 1).terrain).toHaveLength(6);
    for (const item of hollowsShop()) if (item.card) expect(getCard(item.card).id).toBe(item.card);
    expect(REGIONS.map(r => r.id)).toEqual(['vale', 'hollows', 'shoals', 'greenmarrow', 'stormcrown', 'hollow']);
    expect(ENCOUNTERS.filter(e => e.region === 'hollows')).toHaveLength(4);
  });

  it("Emberford's south gate opens with the Dimmed Sigil done, and leads to Kettleby", () => {
    const m = fresh();
    expect(step(at('town', 10, 7, 'down'), m, 'down').world).toMatchObject({ map: 'town', x: 10, y: 7 });
    const r = step(step(at('town', 10, 7, 'down', ['intro', 'quest:done']), m, 'down').world, m, 'down');
    expect(r.world).toMatchObject({ map: 'kettleby', x: 1, y: 5 });
    expect(questLog(r.world)).toMatch(/Smith Hagan/);
  });

  it('the Ashen Pass cannot be crossed without a rival seeing you', () => {
    const m = fresh();
    for (const y of [3, 4, 5, 6]) expect(spottedBy(at('ashpass', 5, y), m)?.id, `mok ${y}`).toBe('mok');
    for (const y of [2, 3, 4, 5]) expect(spottedBy(at('ashpass', 16, y), m)?.id, `grudge ${y}`).toBe('grudge');
  });

  it('the Cold Forge: accept in Kettleby, take the ember past the boss, hand it in once', () => {
    let m: Mage = { ...fresh(), cleared: ['hollows-forgemother'] };
    let r = interact(at('kettleby', 5, 4, 'up'), m);
    expect(r.world.flags).toContain('forge:accepted');
    const forge = at('rimeforge', 13, 3, 'right', r.world.flags);
    r = interact(forge, m);
    expect(r.world.flags).toContain('ember');
    const before = m.gold;
    r = interact({ ...at('kettleby', 5, 4, 'up'), flags: r.world.flags }, m);
    expect(r.event?.kind).toBe('reward');
    expect(r.mage.gold).toBe(before + 120);
    m = r.mage;
    expect(interact(r.world, m).mage).toBe(m);
  });

  it('a loss in the Hollows wakes the mage in Kettleby; saves resume on region-2 maps', () => {
    const w = at('ashpass', 6, 4);
    expect(afterDuel(w, { ...win('mok'), winner: 'rival' })).toMatchObject(RESPAWNS.hollows);
    expect(sanitizeWorld({ v: 1, map: 'rimeforge', x: 3, y: 3, facing: 'up', flags: ['forge:accepted'] })).toMatchObject({ map: 'rimeforge', x: 3 });
    expect(MAPS.kettleby.region).toBe('hollows');
  });
});
