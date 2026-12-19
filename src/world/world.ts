// Overworld rules: tile movement and collision, exits between maps, rivals' sight lines, talking to
// NPCs, gates between areas and regions, quest chests and fetch quests. Pure functions over plain JSON; the
// screen renders the state and turns events into dialogue, duels and the shop.
import type { DuelResult } from '../engine/types';
import type { Mage } from '../campaign/mage';
import { grant, type GrantReport } from '../campaign/rewards';
import { MAPS, QUESTS, RESPAWNS, START, type Facing, type MapDef, type MapId, type NpcDef, type QuestDef } from './maps';
import type { ShopId } from '../campaign/data';

export interface WorldState {
  v: 1;
  map: MapId;
  x: number;
  y: number;
  facing: Facing;
  flags: string[];          // 'intro', then each quest's accepted / item / done flags (see QUESTS)
}

export const newWorld = (): WorldState => ({ v: 1, ...START, flags: [] });

export type WorldEvent =
  | { kind: 'dialogue'; speaker: string; lines: string[] }
  | { kind: 'challenge'; npc: string; encounter: string; speaker: string; lines: string[] }
  | { kind: 'rematch'; npc: string; encounter: string; speaker: string; lines: string[] }
  | { kind: 'shop'; shop: ShopId; speaker: string; lines: string[] }
  | { kind: 'reward'; speaker: string; lines: string[]; report: GrantReport };

export const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export const INTRO: string[] = [
  'Emberford, at the edge of the Kindling Vale.',
  'Every night for a hundred years the sigil stone in the square has glowed. Three nights ago it went dark.',
  'The elder has been asking for a mage. You have just arrived.',
];

export const QUEST_REWARD = QUESTS.dimmed.reward;

const has = (w: WorldState, flag: string) => w.flags.includes(flag);
const withFlag = (w: WorldState, flag: string): WorldState => (has(w, flag) ? w : { ...w, flags: [...w.flags, flag] });

/** Where an NPC stands now: aside once its encounter is cleared, if it moves. */
export function npcPos(npc: NpcDef, mage: Mage): { x: number; y: number } {
  return npc.encounter && npc.clearedAt && mage.cleared.includes(npc.encounter) ? npc.clearedAt : { x: npc.x, y: npc.y };
}

export function npcAt(map: MapDef, mage: Mage, x: number, y: number): NpcDef | undefined {
  return map.npcs.find(n => { const p = npcPos(n, mage); return p.x === x && p.y === y; });
}

export const gateOpen = (map: MapDef, mage: Mage, w: WorldState): boolean =>
  !map.gate || (map.gate.encounter ? mage.cleared.includes(map.gate.encounter) : true) && (map.gate.flag ? has(w, map.gate.flag) : true);
export const chestOpen = (w: WorldState, map: MapDef = MAPS[w.map]): boolean => !!map.chest && has(w, map.chest.flag);

export function tile(map: MapDef, x: number, y: number): string {
  return map.rows[y]?.[x] ?? '#';
}

/** Can the mage stand on (x, y)? Walls, trees, water, houses, the stone, a closed gate, NPCs and the closed chest block. */
export function walkable(w: WorldState, mage: Mage, x: number, y: number): boolean {
  const map = MAPS[w.map], t = tile(map, x, y);
  if ('#T~H*'.includes(t)) return false;
  if (t === '=' && !gateOpen(map, mage, w)) return false;
  if (map.chest && map.chest.x === x && map.chest.y === y && !chestOpen(w, map)) return false;
  return !npcAt(map, mage, x, y);
}

/** The first undefeated rival whose line of sight reaches the mage (walls and NPCs block it). */
export function spottedBy(w: WorldState, mage: Mage): NpcDef | undefined {
  const map = MAPS[w.map];
  for (const npc of map.npcs) {
    if (!npc.encounter || !npc.sight || mage.cleared.includes(npc.encounter)) continue;
    const [dx, dy] = DIRS[npc.facing];
    const p = npcPos(npc, mage);
    for (let i = 1; i <= npc.sight; i++) {
      const x = p.x + dx * i, y = p.y + dy * i;
      if (x === w.x && y === w.y) return npc;
      if ('#T~H*'.includes(tile(map, x, y)) || (tile(map, x, y) === '=' && !gateOpen(map, mage, w)) || npcAt(map, mage, x, y)) break;
    }
  }
  return undefined;
}

function challenge(npc: NpcDef): WorldEvent {
  return { kind: 'challenge', npc: npc.id, encounter: npc.encounter!, speaker: npc.name, lines: ['You there! A duel!'] };
}

/**
 * One step: turn to face `dir`, then move if the tile is free. Stepping onto an exit changes map.
 * After moving, an undefeated rival who can see the mage challenges it.
 */
export function step(w: WorldState, mage: Mage, dir: Facing): { world: WorldState; event?: WorldEvent } {
  const [dx, dy] = DIRS[dir];
  const x = w.x + dx, y = w.y + dy;
  const turned = { ...w, facing: dir };
  const exit = MAPS[w.map].exits.find(e => e.x === x && e.y === y);
  if (exit) return { world: { ...turned, map: exit.to, x: exit.tx, y: exit.ty, facing: exit.facing } };
  if (!walkable(w, mage, x, y)) return { world: turned };
  const moved = { ...turned, x, y };
  const npc = spottedBy(moved, mage);
  return npc ? { world: moved, event: challenge(npc) } : { world: moved };
}

/** Talk to whatever is in front of the mage. May grant the quest reward (returns the new mage). */
export function interact(w: WorldState, mage: Mage): { world: WorldState; mage: Mage; event?: WorldEvent } {
  const map = MAPS[w.map], [dx, dy] = DIRS[w.facing];
  const x = w.x + dx, y = w.y + dy;
  const npc = npcAt(map, mage, x, y);
  if (npc) {
    if (npc.encounter && !mage.cleared.includes(npc.encounter)) return { world: w, mage, event: challenge(npc) };
    if (npc.encounter) return { world: w, mage, event: { kind: 'rematch', npc: npc.id, encounter: npc.encounter, speaker: npc.name, lines: npc.lines } };
    if (npc.shop) return { world: w, mage, event: { kind: 'shop', shop: npc.shop, speaker: npc.name, lines: npc.lines } };
    if (npc.quest) return questTalk(w, mage, QUESTS[npc.quest], npc.name);
    return { world: w, mage, event: { kind: 'dialogue', speaker: npc.name, lines: npc.lines } };
  }
  if (map.chest && map.chest.x === x && map.chest.y === y && !chestOpen(w, map)) {
    return { world: withFlag(w, map.chest.flag), mage, event: { kind: 'dialogue', speaker: 'Chest', lines: [map.chest.text] } };
  }
  if (tile(map, x, y) === '*') {
    const lit = map.region === 'vale' ? has(w, 'quest:done') : has(w, 'forge:done');
    const name = map.region === 'vale' ? 'Sigil stone' : 'Kettleby hearthstone';
    return { world: w, mage, event: { kind: 'dialogue', speaker: name, lines: [lit ? 'The stone glows again, warm as a hearth.' : 'Cold, grey and dark. Something that kept it warm is missing.'] } };
  }
  if (tile(map, x, y) === '=' && map.gate && !gateOpen(map, mage, w)) {
    return { world: w, mage, event: { kind: 'dialogue', speaker: 'Gate', lines: [map.gate.closed] } };
  }
  return { world: w, mage };
}

/** A fetch quest's giver: offer it, hint while it runs, take the item for the reward (once), then thanks. */
function questTalk(w: WorldState, mage: Mage, q: QuestDef, speaker: string): { world: WorldState; mage: Mage; event: WorldEvent } {
  if (has(w, q.flags.done)) return { world: w, mage, event: { kind: 'dialogue', speaker, lines: q.lines.thanks } };
  if (has(w, q.flags.item)) {
    const g = grant(mage, q.reward, `quest:${q.id === 'dimmed' ? 'dimmed-sigil' : q.id}`);
    return { world: withFlag(w, q.flags.done), mage: g.mage, event: { kind: 'reward', speaker, report: g.report, lines: q.lines.handIn } };
  }
  if (has(w, q.flags.accepted)) return { world: w, mage, event: { kind: 'dialogue', speaker, lines: q.lines.hint } };
  return { world: withFlag(w, q.flags.accepted), mage, event: { kind: 'dialogue', speaker, lines: q.lines.offer } };
}

/** The quest-log line for the region the mage is in. */
export function questLog(w: WorldState): string {
  const q = MAPS[w.map].region === 'vale' ? QUESTS.dimmed : QUESTS.forge;
  if (has(w, q.flags.done)) return q.log.done;
  if (has(w, q.flags.item)) return q.log.item;
  if (has(w, q.flags.accepted)) return q.log.accepted;
  return q.log.todo;
}

/** Back from a duel: a win keeps the mage where it stood; a loss or draw wakes it in Emberford. */
export function afterDuel(w: WorldState, result: DuelResult): WorldState {
  if (result.winner === 'player') return w;
  return { ...w, ...RESPAWNS[MAPS[w.map].region] };
}

/** Repairs a loaded world state; unknown maps or positions fall back to the start. */
export function sanitizeWorld(raw: unknown): WorldState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<WorldState>;
  const flags = Array.isArray(r.flags) ? r.flags.filter((f): f is string => typeof f === 'string') : [];
  const map = r.map && r.map in MAPS ? r.map : null;
  const ok = map && typeof r.x === 'number' && typeof r.y === 'number' && tile(MAPS[map], r.x, r.y) !== '#';
  const facing = r.facing && r.facing in DIRS ? r.facing : 'down';
  return ok ? { v: 1, map: map!, x: r.x!, y: r.y!, facing, flags } : { ...newWorld(), flags };
}
