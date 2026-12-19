// Cycle 7: the overworld rules, walked step by step.
import { describe, expect, it } from 'vitest';
import { createMage, type Mage } from '../campaign/mage';
import { applyDuelResult } from '../campaign/rewards';
import { MAPS, RESPAWN, type Facing } from './maps';
import { afterDuel, interact, newWorld, sanitizeWorld, spottedBy, step, walkable, type WorldEvent, type WorldState } from './world';

const mage0 = (): Mage => createMage({ name: 'Wren', portrait: 0, affinity: 'gale', seed: 3 });
const at = (map: WorldState['map'], x: number, y: number, facing: Facing = 'right', flags: string[] = []): WorldState => ({ v: 1, map, x, y, facing, flags });
const win = (rivalId: string) => ({ winner: 'player' as const, rounds: 8, playerLife: 10, rivalLife: 0, rivalId });

/** Walks a list of steps, stopping at the first event. */
function walk(w: WorldState, mage: Mage, dirs: Facing[]): { world: WorldState; event?: WorldEvent; steps: number } {
  let world = w;
  for (let i = 0; i < dirs.length; i++) {
    const r = step(world, mage, dirs[i]!);
    world = r.world;
    if (r.event) return { world, event: r.event, steps: i + 1 };
  }
  return { world, steps: dirs.length };
}

describe('maps', () => {
  it('are rectangular, and exits, NPCs and the start stand on sensible tiles', () => {
    for (const map of Object.values(MAPS)) {
      const width = map.rows[0]!.length;
      for (const row of map.rows) expect(row.length, map.id).toBe(width);
      for (const e of map.exits) expect(MAPS[e.to].rows[e.ty]?.[e.tx], `${map.id} exit`).toMatch(/[.,=]/);
      for (const n of map.npcs) {
        expect(map.rows[n.y]?.[n.x], n.id).toMatch(/[.,]/);
        if (n.clearedAt) expect(map.rows[n.clearedAt.y]?.[n.clearedAt.x], `${n.id} aside`).toMatch(/[.,]/);
      }
    }
    expect(walkable(newWorld(), mage0(), newWorld().x, newWorld().y)).toBe(true);
  });
});

describe('movement', () => {
  it('walls block (the mage only turns); exits change map', () => {
    const m = mage0();
    const blocked = step(at('town', 1, 6), m, 'left');
    expect(blocked.world).toMatchObject({ x: 1, y: 6, facing: 'left' });
    const out = step(at('town', 18, 6), m, 'right');
    expect(out.world).toMatchObject({ map: 'route', x: 1, y: 4 });
  });

  it('NPCs block movement', () => {
    expect(step(at('town', 5, 4, 'up'), mage0(), 'up').world).toMatchObject({ x: 5, y: 4, facing: 'up' });
  });
});

describe('rivals', () => {
  it('Pip challenges the mage on sight along the road; a beaten rival no longer does', () => {
    const m = mage0();
    const r = walk(at('route', 1, 4), m, ['right', 'right', 'right', 'right', 'right', 'right']);
    expect(r.event).toMatchObject({ kind: 'challenge', encounter: 'vale-pip' });
    expect(r.world.x).toBe(5);
    const beaten = applyDuelResult(m, 'vale-pip', win('pip'), 'w').mage;
    expect(spottedBy(r.world, beaten)).toBeUndefined();
    const talk = interact(at('route', 5, 3, 'up'), beaten);
    expect(talk.event?.kind).toBe('rematch');
  });

  it('the road cannot be crossed without passing through a rival sight line', () => {
    const m = mage0();
    // every walkable tile in column 5 and column 16 between the trees is watched
    for (const y of [3, 4, 5]) expect(spottedBy(at('route', 5, y), m)?.id, `pip ${y}`).toBe('pip');
    for (const y of [2, 3, 4, 5]) expect(spottedBy(at('route', 16, y), m)?.id, `marrow ${y}`).toBe('marrow');
  });

  it('the ridge gate opens only once Sable is beaten; Sable steps aside', () => {
    let m = mage0();
    const front = at('route', 22, 4, 'right');
    expect(interact(front, m).event).toMatchObject({ kind: 'challenge', encounter: 'vale-sable' });
    expect(walkable(at('route', 24, 3), m, 24, 4)).toBe(false);
    m = { ...m, cleared: ['vale-pip', 'vale-marrow', 'vale-sable'] };
    const r = walk(front, m, ['right', 'right', 'right']);
    expect(r.world).toMatchObject({ map: 'grotto', x: 1, y: 4 });
  });
});

describe('the Dimmed Sigil quest', () => {
  it('accept, fetch the shard past the boss, hand in once for the reward', () => {
    let m = mage0(), w = at('town', 5, 4, 'up');
    let r = interact(w, m);
    expect(r.world.flags).toContain('quest:accepted');
    w = r.world;
    // the boss blocks the shard
    const grotto = at('grotto', 11, 4, 'right', w.flags);
    expect(interact(grotto, m).event).toMatchObject({ kind: 'challenge', encounter: 'vale-morrow' });
    m = { ...m, cleared: ['vale-morrow'] };
    const walked = walk(grotto, m, ['right', 'right']);
    expect(walked.world.x).toBe(13);
    r = interact(walked.world, m);
    expect(r.world.flags).toContain('shard');
    w = { ...r.world, ...RESPAWN, facing: 'up' };
    const before = m.gold;
    r = interact(w, m);
    expect(r.event?.kind).toBe('reward');
    expect(r.mage.gold).toBe(before + 80);
    expect(r.mage.learned).toContain('s10');
    expect(r.mage.relics).toContain('emberCharm');
    const again = interact(r.world, r.mage);
    expect(again.mage).toBe(r.mage);
    expect(again.event?.kind).toBe('dialogue');
  });
});

describe('duel outcomes and saves', () => {
  it('a loss or draw wakes the mage in Emberford; a win leaves it in place', () => {
    const w = at('route', 5, 4);
    expect(afterDuel(w, win('pip'))).toBe(w);
    expect(afterDuel(w, { ...win('pip'), winner: 'rival' })).toMatchObject(RESPAWN);
    expect(afterDuel(w, { ...win('pip'), winner: 'draw' })).toMatchObject(RESPAWN);
  });

  it('repairs a junk world save', () => {
    expect(sanitizeWorld(null)).toBeUndefined();
    expect(sanitizeWorld({ map: 'nowhere', x: 1, y: 1, flags: ['intro'] })).toMatchObject({ map: 'town', flags: ['intro'] });
    expect(sanitizeWorld({ map: 'route', x: 3, y: 4, facing: 'left', flags: [] })).toMatchObject({ map: 'route', x: 3, y: 4 });
  });
});
