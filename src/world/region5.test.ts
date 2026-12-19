// Cycle 9: the Stormcrown Eyries (region 5), the Drakes and Vharra the Tempest.
import { describe, expect, it } from 'vitest';
import { getRival } from '../data/rivals';
import { getCard } from '../data/catalog';
import { rivalDeck } from '../decks';
import { createMage, campaignSetup, isUnlocked, encounter, type Mage } from '../campaign/mage';
import { applyDuelResult, buy, stormShop } from '../campaign/rewards';
import { ENCOUNTERS } from '../campaign/data';
import { applyAction, createDuel } from '../engine';
import { cardCost } from '../engine/cost';
import { makeUnit } from '../engine/play';
import { liveCtx } from '../engine/state';
import { announce, castIntent } from '../engine/boss';
import { MAPS, RESPAWNS, type Facing } from './maps';
import { afterDuel, interact, questLog, spottedBy, step, type WorldState } from './world';

const AI = { skill: 1, weights: { face: 1, life: 1, board: 1, hand: 0.5 } };
const deck = (id: string) => Array.from({ length: 20 }, () => id);
const fresh = (): Mage => createMage({ name: 'Wren', portrait: 0, affinity: 'gale', seed: 8 });
const at = (map: WorldState['map'], x: number, y: number, facing: Facing = 'right', flags: string[] = []): WorldState => ({ v: 1, map, x, y, facing, flags });
const win = (rivalId: string) => ({ winner: 'player' as const, rounds: 9, playerLife: 10, rivalLife: 0, rivalId });
const REGION4 = ['vale-pip', 'vale-marrow', 'vale-sable', 'vale-morrow', 'hollows-mok', 'hollows-grudge', 'hollows-ysolde', 'hollows-forgemother',
  'shoals-lisle', 'shoals-nerissa', 'shoals-corra', 'shoals-cantor', 'green-bramble', 'green-brannoc', 'green-sela', 'green-rootking'];

function duel(boss?: string) {
  const s = createDuel({ seed: 2, player: { name: 'You', deck: deck('s1') }, rival: { name: 'R', short: 'R', id: 'r', deck: deck('s1'), ai: AI, ...(boss ? { boss } : {}) } });
  s.phase = 'main';
  return s;
}

describe('Drakes', () => {
  it('Hoard: 1 less for each other Drake in hand, max 2', () => {
    const s = duel();
    s.p.hand = ['dr4'];
    expect(cardCost(s, 'p', 'dr4')).toBe(7);
    s.p.hand = ['dr4', 'dr1'];
    expect(cardCost(s, 'p', 'dr4')).toBe(6);
    s.p.hand = ['dr4', 'dr1', 'dr2', 'dr3'];
    expect(cardCost(s, 'p', 'dr4')).toBe(5);
    expect(cardCost(s, 'p', 'dr5')).toBe(3);   // Clutch is no Drake
  });

  it('Clutch adds two Whelps (which then make each other cheaper); Thunder Drake hits the unit across', () => {
    const s = duel();
    s.p.hand = ['dr5', 'dr2'];
    s.p.mana = 10;
    s.p.maxMana = 10;
    s.e.slots[1] = makeUnit(s, 'e', 'f1');
    let r = applyAction(s, { type: 'play', handIndex: 0, target: null }).state;
    expect(r.p.hand).toEqual(['dr2', 'dr1', 'dr1']);
    expect(cardCost(r, 'p', 'dr1')).toBe(1);
    r = applyAction(r, { type: 'play', handIndex: 0, target: { kind: 'slot', side: 'p', slot: 1 } }).state;
    expect(r.e.slots[1]).toBeNull();
    expect(rivalDeck(getRival('kestrel'))).toContain('dr1');
  });
});

describe('Vharra the Tempest', () => {
  it('Stormbreath hits the three-lane span holding most units; Rally adds attack for good', () => {
    const s = duel('vharra');
    s.p.slots[0] = makeUnit(s, 'p', 's10');
    s.p.slots[3] = makeUnit(s, 'p', 's10');
    s.p.slots[4] = makeUnit(s, 'p', 's10');
    s.e.slots[2] = makeUnit(s, 'e', 'e1');
    const ctx = liveCtx(s);
    s.round = 2;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'stormbreath', lane: 3 });
    castIntent(ctx, 'e');
    expect([s.p.slots[0]!.hp, s.p.slots[3]!.hp, s.p.slots[4]!.hp]).toEqual([6, 4, 4]);
    s.boss!.phase = 1;
    s.boss!.cast = 0;
    announce(ctx, 'e');
    expect(s.boss!.intent).toEqual({ spell: 'rally', lane: null });
    castIntent(ctx, 'e');
    expect(s.e.slots[2]!.atk).toBe(3);
  });
});

describe('the Stormcrown Eyries', () => {
  it('opens after the Rootking; Kestrel unlocks the Drakes; the roost-market sells them after', () => {
    let m: Mage = { ...fresh(), gold: 999, cleared: REGION4.slice(0, -1) };
    expect(isUnlocked(m, encounter('storm-kestrel'))).toBe(false);
    m = { ...m, cleared: REGION4 };
    expect(isUnlocked(m, encounter('storm-kestrel'))).toBe(true);
    expect(buy(m, 'card:dr3', stormShop())).toMatchObject({ ok: false, error: 'Not available yet.' });
    m = applyDuelResult(m, 'storm-kestrel', win('kestrel'), 'k').mage;
    expect(m.learned).toEqual(expect.arrayContaining(['dr1', 'dr2', 'dr5']));
    expect(campaignSetup(m, 'storm-vharra', 1).rival).toMatchObject({ boss: 'vharra' });
    for (const item of stormShop()) if (item.card) expect(getCard(item.card).id).toBe(item.card);
    expect(ENCOUNTERS.filter(e => e.region === 'stormcrown')).toHaveLength(4);
  });

  it("Mossford's mountain trail opens with the Withered Heart done, and leads to Highaerie", () => {
    const m = fresh();
    expect(step(at('mossford', 10, 6, 'down'), m, 'down').world).toMatchObject({ map: 'mossford', x: 10, y: 6 });
    const r = step(step(at('mossford', 10, 6, 'down', ['heart:done']), m, 'down').world, m, 'down');
    expect(r.world).toMatchObject({ map: 'highaerie', x: 1, y: 5 });
    expect(questLog(r.world)).toMatch(/Skywarden Ardra/);
  });

  it('the Thunderstep cannot be crossed without a rival seeing you', () => {
    const m = fresh();
    for (const y of [3, 4, 5, 6]) expect(spottedBy(at('thunderstep', 5, y), m)?.id, `kestrel ${y}`).toBe('kestrel');
    for (const y of [2, 3, 4, 5]) expect(spottedBy(at('thunderstep', 16, y), m)?.id, `vesper ${y}`).toBe('vesper');
    // and the cliff rows above and below those lanes are rock, so the only crossings are the watched ones
    for (const [x, y] of [[4, 1], [4, 7], [15, 1], [15, 7]] as const) expect(MAPS.thunderstep.rows[y]![x], `${x},${y}`).toBe('#');
  });

  it('the Silent Thunder pays once, and a loss in the Eyries wakes the mage in Highaerie', () => {
    const m: Mage = { ...fresh(), cleared: [...REGION4, 'storm-kestrel', 'storm-vesper', 'storm-zephra', 'storm-vharra'] };
    let r = interact(at('highaerie', 5, 4, 'up'), m);
    r = interact(at('eyrie', 13, 3, 'right', r.world.flags), m);
    expect(r.world.flags).toContain('thunderstone');
    r = interact({ ...at('highaerie', 5, 4, 'up'), flags: r.world.flags }, m);
    expect(r.mage.gold).toBe(m.gold + 220);
    expect(afterDuel(at('thunderstep', 6, 4), { ...win('kestrel'), winner: 'rival' })).toMatchObject(RESPAWNS.stormcrown);
  });
});
