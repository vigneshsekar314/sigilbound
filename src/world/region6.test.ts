// Cycle 9: the Hollow (region 6), the three Hollow Knights and the Archon finale.
import { describe, expect, it } from 'vitest';
import { getCard } from '../data/catalog';
import { createMage, campaignSetup, isUnlocked, encounter, type Mage } from '../campaign/mage';
import { applyDuelResult, hollowShop } from '../campaign/rewards';
import { ENCOUNTERS, REGIONS } from '../campaign/data';
import { createDuel } from '../engine';
import { BOSSES, checkPhase } from '../engine/boss';
import { liveCtx } from '../engine/state';
import { MAPS, RESPAWNS, type Facing } from './maps';
import { afterDuel, interact, questLog, spottedBy, step, type WorldState } from './world';

const fresh = (): Mage => createMage({ name: 'Wren', portrait: 0, affinity: 'ember', seed: 12 });
const at = (map: WorldState['map'], x: number, y: number, facing: Facing = 'right', flags: string[] = []): WorldState => ({ v: 1, map, x, y, facing, flags });
const win = (rivalId: string) => ({ winner: 'player' as const, rounds: 9, playerLife: 10, rivalLife: 0, rivalId });
const ALL_BUT_FINAL = ENCOUNTERS.filter(e => !e.final && !e.id.includes('trial')).map(e => e.id);
const REGION5 = ALL_BUT_FINAL.filter(id => !id.startsWith('hollow-'));

describe('the Hollow', () => {
  it('is the sixth and last region, opened by Vharra, with exactly one final encounter', () => {
    expect(REGIONS.map(r => r.id)).toEqual(['vale', 'hollows', 'shoals', 'greenmarrow', 'stormcrown', 'hollow']);
    expect(ENCOUNTERS.filter(e => e.final).map(e => e.id)).toEqual(['hollow-archon']);
    let m: Mage = { ...fresh(), cleared: REGION5.filter(id => id !== 'storm-vharra') };
    expect(isUnlocked(m, encounter('hollow-cinders'))).toBe(false);
    m = { ...m, cleared: REGION5 };
    expect(isUnlocked(m, encounter('hollow-cinders'))).toBe(true);
    expect(isUnlocked(m, encounter('hollow-archon'))).toBe(false);
    for (const item of hollowShop()) if (item.card) expect(getCard(item.card).id).toBe(item.card);
  });

  it('the Archon fights in three phases, each echoing the earlier bosses, and pays the Seal', () => {
    const m: Mage = { ...fresh(), cleared: ALL_BUT_FINAL };
    const setup = campaignSetup(m, 'hollow-archon', 4);
    expect(setup.rival).toMatchObject({ boss: 'archon', life: 38, modifiers: {} });
    const s = createDuel(setup);
    s.phase = 'main';
    const ctx = liveCtx(s);
    s.e.life = 25;   // <= 66% of 38
    checkPhase(ctx);
    expect(s.boss!.phase).toBe(1);
    s.e.life = 12;   // <= 33%
    checkPhase(ctx);
    expect(s.boss!.phase).toBe(2);
    const spells = new Set(BOSSES.archon!.phases.flatMap(p => p.rotation));
    expect(spells.size).toBe(8);   // a spell from each region boss, plus Ember Rain twice
    const after = applyDuelResult(m, 'hollow-archon', win('archon'), 'k').mage;
    expect(after.relics).toContain('archonSeal');
  });

  it("Highaerie's north road opens with the Silent Thunder done, and leads to Lastlight", () => {
    const m = fresh();
    expect(step(at('highaerie', 10, 6, 'down'), m, 'down').world).toMatchObject({ map: 'highaerie', x: 10, y: 6 });
    const r = step(step(at('highaerie', 10, 6, 'down', ['thunder:done']), m, 'down').world, m, 'down');
    expect(r.world).toMatchObject({ map: 'lastlight', x: 1, y: 5 });
    expect(questLog(r.world)).toMatch(/Elder Hesk/);
  });

  it('the Ascent cannot be crossed without a knight seeing you; the last seal holds the sanctum door', () => {
    const m = fresh();
    for (const y of [3, 4, 5, 6]) expect(spottedBy(at('ascent', 5, y), m)?.id, `cinders ${y}`).toBe('knight_flame');
    for (const y of [2, 3, 4, 5]) expect(spottedBy(at('ascent', 16, y), m)?.id, `bells ${y}`).toBe('knight_tide');
    expect(step(at('ascent', 23, 3, 'down'), m, 'down').world).toMatchObject({ x: 23, y: 3 });
  });

  it('the Last Sigil ends the story once, and a loss in the Hollow wakes the mage at Lastlight', () => {
    const m: Mage = { ...fresh(), cleared: [...ALL_BUT_FINAL, 'hollow-archon'] };
    let r = interact(at('lastlight', 5, 4, 'up'), m);
    r = interact(at('sanctum', 13, 3, 'right', r.world.flags), m);
    expect(r.world.flags).toContain('sigilcore');
    r = interact({ ...at('lastlight', 5, 4, 'up'), flags: r.world.flags }, m);
    expect(r.mage.gold).toBe(m.gold + 300);
    expect(questLog(r.world)).toMatch(/Hollow is sealed/);
    expect(afterDuel(at('ascent', 6, 4), { ...win('archon'), winner: 'rival' })).toMatchObject(RESPAWNS.hollow);
    expect(MAPS.sanctum.region).toBe('hollow');
  });
});
