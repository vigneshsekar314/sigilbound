// Cycle 9: the Greenmarrow (region 4), the Verdant and the Rootking.
import { describe, expect, it } from 'vitest';
import { getRival } from '../data/rivals';
import { getCard } from '../data/catalog';
import { rivalDeck } from '../decks';
import { createMage, campaignSetup, isUnlocked, encounter, type Mage } from '../campaign/mage';
import { applyDuelResult, buy, greenShop } from '../campaign/rewards';
import { ENCOUNTERS } from '../campaign/data';
import { applyAction, createDuel } from '../engine';
import { makeUnit } from '../engine/play';
import { damageUnit } from '../engine/primitives';
import { resolveDeaths } from '../engine/effects';
import { liveCtx } from '../engine/state';
import { announce, castIntent } from '../engine/boss';
import { MAPS, RESPAWNS, type Facing } from './maps';
import { afterDuel, interact, questLog, spottedBy, step, type WorldState } from './world';

const AI = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
const deck = (id: string) => Array.from({ length: 20 }, () => id);
const fresh = (): Mage => createMage({ name: 'Wren', portrait: 0, affinity: 'stone', seed: 6 });
const at = (map: WorldState['map'], x: number, y: number, facing: Facing = 'right', flags: string[] = []): WorldState => ({ v: 1, map, x, y, facing, flags });
const win = (rivalId: string) => ({ winner: 'player' as const, rounds: 9, playerLife: 10, rivalLife: 0, rivalId });
const REGION3 = ['vale-pip', 'vale-marrow', 'vale-sable', 'vale-morrow', 'hollows-mok', 'hollows-grudge', 'hollows-ysolde', 'hollows-forgemother',
  'shoals-lisle', 'shoals-nerissa', 'shoals-corra', 'shoals-cantor'];

function duel(boss?: string) {
  const s = createDuel({ seed: 2, player: { name: 'You', deck: deck('s1') }, rival: { name: 'R', short: 'R', id: 'r', deck: deck('s1'), ai: AI, ...(boss ? { boss } : {}) } });
  s.phase = 'main';
  return s;
}

describe('Verdant', () => {
  it('Seed: a Seedling grows where a Verdant unit falls; Seedlings leave nothing', () => {
    const s = duel();
    s.p.slots[2] = makeUnit(s, 'p', 'vd2');
    const ctx = liveCtx(s);
    damageUnit(ctx, 'p', 2, 9);
    resolveDeaths(ctx);
    expect(s.p.slots[2]).toMatchObject({ id: 'tok_seedling', atk: 1, hp: 1 });
    damageUnit(ctx, 'p', 2, 1);
    resolveDeaths(ctx);
    expect(s.p.slots[2]).toBeNull();
  });

  it('Bloomcaller grows Seedlings; Heartwood plants them beside it; Overgrowth fills two empty slots', () => {
    const s = duel();
    s.p.slots[0] = makeUnit(s, 'p', 'tok_seedling');
    s.p.hand = ['vd3', 'x_heartwood', 'vd5'];
    s.p.mana = 15;
    s.p.maxMana = 15;
    let r = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 1 } }).state;
    expect(r.p.slots[0]).toMatchObject({ atk: 2, hp: 2 });
    r = applyAction(r, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 3 } }).state;
    expect([r.p.slots[2]?.id, r.p.slots[4]?.id]).toEqual(['tok_seedling', 'tok_seedling']);
    r = applyAction(r, { type: 'play', handIndex: 0, target: null }).state;
    expect(r.p.slots[5]?.id).toBe('tok_seedling');
    expect(rivalDeck(getRival('bramble'))).toContain('vd1');
  });
});

describe('the Rootking', () => {
  it('Entangle freezes and slows the strongest unit; Overgrow fills his empty slots with Seedlings', () => {
    const s = duel('rootking');
    s.p.slots[1] = makeUnit(s, 'p', 's10');
    s.e.slots[0] = makeUnit(s, 'e', 'e1');
    const ctx = liveCtx(s);
    s.round = 2;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'entangle', lane: 1 });
    castIntent(ctx, 'e');
    expect(s.p.slots[1]).toMatchObject({ frozen: 1, slow: 2 });
    s.boss!.phase = 1;
    s.boss!.cast = 0;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'overgrow', lane: null });
    castIntent(ctx, 'e');
    expect(s.e.slots.map(u => u?.id)).toEqual(['e1', ...Array(5).fill('tok_seedling')]);
  });
});

describe('the Greenmarrow', () => {
  it('opens after the Cantor; Bramble unlocks the Verdant; the herbalist sells them after', () => {
    let m: Mage = { ...fresh(), gold: 999, cleared: REGION3.slice(0, -1) };
    expect(isUnlocked(m, encounter('green-bramble'))).toBe(false);
    m = { ...m, cleared: REGION3 };
    expect(isUnlocked(m, encounter('green-bramble'))).toBe(true);
    expect(buy(m, 'card:vd3', greenShop())).toMatchObject({ ok: false, error: 'Not available yet.' });
    m = applyDuelResult(m, 'green-bramble', win('bramble'), 'k').mage;
    expect(m.learned).toEqual(expect.arrayContaining(['vd1', 'vd2', 'vd5']));
    expect(campaignSetup(m, 'green-rootking', 1).rival).toMatchObject({ boss: 'rootking', life: 28 });
    for (const item of greenShop()) if (item.card) expect(getCard(item.card).id).toBe(item.card);
    expect(ENCOUNTERS.filter(e => e.region === 'greenmarrow')).toHaveLength(5);   // 4 + the Artifice trial
  });

  it("Saltmere's causeway opens with the Silent Bell done, and leads to Mossford", () => {
    const m = fresh();
    expect(step(at('saltmere', 10, 6, 'down'), m, 'down').world).toMatchObject({ map: 'saltmere', x: 10, y: 6 });
    const r = step(step(at('saltmere', 10, 6, 'down', ['bell:done']), m, 'down').world, m, 'down');
    expect(r.world).toMatchObject({ map: 'mossford', x: 1, y: 5 });
    expect(questLog(r.world)).toMatch(/Grovekeeper Ivo/);
  });

  it('the Thornway cannot be crossed without a rival seeing you', () => {
    const m = fresh();
    for (const y of [3, 4, 5, 6]) expect(spottedBy(at('thornway', 5, y), m)?.id, `bramble ${y}`).toBe('bramble');
    for (const y of [2, 3, 4, 5]) expect(spottedBy(at('thornway', 16, y), m)?.id, `brannoc ${y}`).toBe('brannoc');
  });

  it('the Withered Heart pays once, and a loss in the Greenmarrow wakes the mage in Mossford', () => {
    const m: Mage = { ...fresh(), cleared: [...REGION3, 'green-bramble', 'green-brannoc', 'green-sela', 'green-rootking'] };
    let r = interact(at('mossford', 5, 4, 'up'), m);
    r = interact(at('heartgrove', 13, 3, 'right', r.world.flags), m);
    expect(r.world.flags).toContain('heartseed');
    r = interact({ ...at('mossford', 5, 4, 'up'), flags: r.world.flags }, m);
    expect(r.mage.gold).toBe(m.gold + 180);
    expect(afterDuel(at('thornway', 6, 4), { ...win('bramble'), winner: 'rival' })).toMatchObject(RESPAWNS.greenmarrow);
    expect(MAPS.heartgrove.region).toBe('greenmarrow');
  });

  it('the Root Charm starts a duel with a Seedling in the rightmost slot', () => {
    const m: Mage = { ...fresh(), cleared: REGION3, relics: ['rootCharm'], equipped: ['rootCharm', null] };
    const s = createDuel(campaignSetup(m, 'green-bramble', 3));
    expect(s.p.slots[5]?.id).toBe('tok_seedling');
  });
});
