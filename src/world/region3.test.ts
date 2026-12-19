// Cycle 9: the Mistral Shoals (region 3), the Spirits and the Drowned Cantor.
import { describe, expect, it } from 'vitest';
import { getRival } from '../data/rivals';
import { CARD_LIST, echoId, getCard } from '../data/catalog';
import { rivalDeck } from '../decks';
import { collectionFor } from '../decks/rules';
import { createMage, campaignSetup, isUnlocked, encounter, type Mage } from '../campaign/mage';
import { applyDuelResult, buy, shoalsShop } from '../campaign/rewards';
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
const fresh = (): Mage => createMage({ name: 'Wren', portrait: 0, affinity: 'gale', seed: 4 });
const at = (map: WorldState['map'], x: number, y: number, facing: Facing = 'right', flags: string[] = []): WorldState => ({ v: 1, map, x, y, facing, flags });
const win = (rivalId: string) => ({ winner: 'player' as const, rounds: 9, playerLife: 10, rivalLife: 0, rivalId });
const REGION2 = ['vale-pip', 'vale-marrow', 'vale-sable', 'vale-morrow', 'hollows-mok', 'hollows-grudge', 'hollows-ysolde', 'hollows-forgemother'];

function duel(boss?: string) {
  const s = createDuel({ seed: 2, player: { name: 'You', deck: deck('s1') }, rival: { name: 'R', short: 'R', id: 'r', deck: deck('s1'), ai: AI, ...(boss ? { boss } : {}) } });
  s.phase = 'main';
  return s;
}

describe('Spirits', () => {
  it('Echo: the first death sends the Echo card to hand; the Echo itself dies for good', () => {
    const s = duel();
    s.p.hand = [];
    s.p.slots[1] = makeUnit(s, 'p', 'sp2');
    const ctx = liveCtx(s);
    damageUnit(ctx, 'p', 1, 5);
    resolveDeaths(ctx);
    expect(s.p.hand).toEqual([echoId('sp2')]);
    expect(getCard(echoId('sp2'))).toMatchObject({ name: 'Storm Shade (Echo)', atk: 3, hp: 2, cost: 3, rarity: 'token' });
    expect(getCard(echoId('sp2')).kw).not.toContain('echo');
    s.p.slots[1] = makeUnit(s, 'p', echoId('sp2'));
    damageUnit(ctx, 'p', 1, 5);
    resolveDeaths(ctx);
    expect(s.p.hand).toEqual([echoId('sp2')]);   // no second Echo
  });

  it('an Echo card plays like its original (summon effects included)', () => {
    const s = duel();
    s.e.slots[0] = makeUnit(s, 'e', 'e1');
    s.e.slots[3] = makeUnit(s, 'e', 's10');
    s.p.hand = [echoId('sp4')];
    s.p.mana = 9;
    const r = applyAction(s, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 2 } });
    expect(r.state.e.slots[0]).toBeNull();
    expect(r.state.e.slots[3]!.hp).toBe(5);
    expect(r.state.p.slots[2]!.id).toBe(echoId('sp4'));
  });

  it('Seance returns the last fallen unit to hand; Echo cards never reach a collection', () => {
    const s = duel();
    s.p.fallen = ['e1', 'sp1'];
    s.p.hand = ['sp5'];
    s.p.mana = 9;
    const r = applyAction(s, { type: 'play', handIndex: 0, target: null });
    expect(r.state.p.hand).toEqual(['sp1']);
    expect(collectionFor([]).some(id => id.endsWith('_echo') || getCard(id).campaign)).toBe(false);
    expect(CARD_LIST.filter(c => c.kw.includes('echo')).every(c => !!getCard(echoId(c.id)))).toBe(true);
    expect(rivalDeck(getRival('lisle'))).toContain('sp1');
  });
});

describe('the Drowned Cantor', () => {
  it('Squall blows the strongest unit back to hand; Drown hits for each empty slot (max 4)', () => {
    const s = duel('cantor');
    s.p.hand = [];
    s.p.slots[0] = makeUnit(s, 'p', 'e1');
    s.p.slots[3] = makeUnit(s, 'p', 's10');
    const ctx = liveCtx(s);
    s.round = 2;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'squall', lane: 3 });
    castIntent(ctx, 'e');
    expect(s.p.slots[3]).toBeNull();
    expect(s.p.hand).toEqual(['s10']);
    s.boss!.phase = 1;
    s.boss!.cast = 0;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'drown', lane: null });
    const life = s.p.life;
    castIntent(ctx, 'e');
    expect(s.p.life).toBe(life - 4);   // five empty slots, capped at 4
  });
});

describe('the Mistral Shoals', () => {
  it('opens after the Forgemother; Lisle unlocks the Spirits; the chandlery sells them after', () => {
    let m: Mage = { ...fresh(), gold: 999, cleared: REGION2.slice(0, -1) };
    expect(isUnlocked(m, encounter('shoals-lisle'))).toBe(false);
    m = { ...m, cleared: REGION2 };
    expect(isUnlocked(m, encounter('shoals-lisle'))).toBe(true);
    expect(buy(m, 'card:sp1', shoalsShop())).toMatchObject({ ok: false });
    m = applyDuelResult(m, 'shoals-lisle', win('lisle'), 'k').mage;
    expect(m.learned).toEqual(expect.arrayContaining(['sp1', 'sp2', 'sp5']));
    expect(buy(m, 'card:sp1', shoalsShop()).ok).toBe(false);   // already learned
    expect(campaignSetup(m, 'shoals-cantor', 1).rival).toMatchObject({ boss: 'cantor', life: 28 });
    for (const item of shoalsShop()) if (item.card) expect(getCard(item.card).id).toBe(item.card);
    expect(ENCOUNTERS.filter(e => e.region === 'shoals')).toHaveLength(5);   // 4 + the Chrono trial
  });

  it("Kettleby's coast road opens with the Cold Forge done, and leads to Saltmere", () => {
    const m = fresh();
    expect(step(at('kettleby', 10, 6, 'down'), m, 'down').world).toMatchObject({ map: 'kettleby', x: 10, y: 6 });
    const r = step(step(at('kettleby', 10, 6, 'down', ['forge:done']), m, 'down').world, m, 'down');
    expect(r.world).toMatchObject({ map: 'saltmere', x: 1, y: 5 });
    expect(questLog(r.world)).toMatch(/Keeper Orla/);
  });

  it('the Gray Strand cannot be crossed without a rival seeing you', () => {
    const m = fresh();
    for (const y of [3, 4, 5, 6]) expect(spottedBy(at('strand', 5, y), m)?.id, `lisle ${y}`).toBe('lisle');
    for (const y of [2, 3, 4, 5]) expect(spottedBy(at('strand', 16, y), m)?.id, `nerissa ${y}`).toBe('nerissa');
  });

  it('the Silent Bell pays once, and a loss in the Shoals wakes the mage in Saltmere', () => {
    const m: Mage = { ...fresh(), cleared: [...REGION2, 'shoals-lisle', 'shoals-nerissa', 'shoals-corra', 'shoals-cantor'] };
    let r = interact(at('saltmere', 5, 4, 'up'), m);
    r = interact(at('choir', 13, 3, 'right', r.world.flags), m);
    expect(r.world.flags).toContain('bell');
    r = interact({ ...at('saltmere', 5, 4, 'up'), flags: r.world.flags }, m);
    expect(r.mage.gold).toBe(m.gold + 150);
    expect(r.world.flags).toContain('bell:done');
    expect(afterDuel(at('strand', 6, 4), { ...win('lisle'), winner: 'rival' })).toMatchObject(RESPAWNS.shoals);
    expect(MAPS.choir.region).toBe('shoals');
  });
});
