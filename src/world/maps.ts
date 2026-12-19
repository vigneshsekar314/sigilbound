// The Kindling Vale as tile maps: a town, a route and a grotto (dungeon slice). Pure data.
//
// Tiles:  # wall/rock   T tree   ~ water   H house   . ground   , path   = gate (closed until its flag)
//         > < ^ v  exits (see `exits`)   * sigil stone (decoration)
export type MapId = 'town' | 'route' | 'grotto';
export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Exit { x: number; y: number; to: MapId; tx: number; ty: number; facing: Facing }

export interface NpcDef {
  id: string;
  name: string;
  glyph: string;
  x: number; y: number;
  facing: Facing;
  /** A rival: duels this encounter. With `sight`, it challenges you when you step into its line of sight. */
  encounter?: string;
  sight?: number;
  /** Where it stands once its encounter is cleared (steps aside), if it moves. */
  clearedAt?: { x: number; y: number };
  /** Plain talk (non-rivals, and rivals after they are beaten). */
  lines: string[];
  shop?: boolean;
  quest?: boolean;
}

export interface MapDef {
  id: MapId;
  name: string;
  rows: string[];
  exits: Exit[];
  npcs: NpcDef[];
  /** Gate tiles open when this campaign flag (an encounter id) is cleared. */
  gateFlag?: string;
  chest?: { x: number; y: number };
}

export const MAPS: Record<MapId, MapDef> = {
  town: {
    id: 'town', name: 'Emberford',
    rows: [
      '####################',
      '#TT.HHH......HHH..T#',
      '#T..HHH......HHH...#',
      '#.......,,,,.......#',
      '#..T....,*,........#',
      '#.......,,,,.......#',
      '#,,,,,,,,,,,,,,,,,,>',
      '#..~~~.............#',
      '#..~~~......T...TT.#',
      '####################',
    ],
    exits: [{ x: 19, y: 6, to: 'route', tx: 1, ty: 4, facing: 'right' }],
    npcs: [
      { id: 'elder', name: 'Elder Hesk', glyph: 'E', x: 5, y: 3, facing: 'down', quest: true, lines: [] },
      { id: 'merchant', name: 'Tamsin the trader', glyph: '$', x: 14, y: 3, facing: 'down', shop: true,
        lines: ['Cards, scrolls and the odd relic. Gold only, no favours.'] },
      { id: 'villager', name: 'Odo', glyph: 'o', x: 11, y: 7, facing: 'left',
        lines: ['Duelists on the east road will challenge anyone they catch sight of.', 'Walk past their gaze and you\'d better be ready.'] },
      { id: 'kid', name: 'Pell', glyph: 'p', x: 3, y: 5, facing: 'right',
        lines: ['The sigil stone in the square used to glow. Now it\'s just a rock.'] },
    ],
  },
  route: {
    id: 'route', name: 'The Ember Road',
    rows: [
      '##########################',
      '#TTTTTTTTTTTTTTTTTTTTTTTT#',
      '#TTT..TTTTTTTTT..TTTTTTTT#',
      '#TT....TTTTTTT....TTTT...#',
      '<,,,,,,,,,,,,,,,,,,,,,,,=>',
      '#TT....TTTTTTT....TTTT...#',
      '#TTT..TTTTTTTTT..TTTTTTTT#',
      '#TT~~~TTTTTTTTTTTTTTTTTTT#',
      '##########################',
    ],
    exits: [
      { x: 0, y: 4, to: 'town', tx: 18, ty: 6, facing: 'left' },
      { x: 25, y: 4, to: 'grotto', tx: 1, ty: 4, facing: 'right' },
    ],
    gateFlag: 'vale-sable',
    npcs: [
      { id: 'pip', name: 'Pip the Kindler', glyph: 'P', x: 5, y: 2, facing: 'down', encounter: 'vale-pip', sight: 3,
        lines: ['Practice makes... less singed. Want a rematch?'] },
      { id: 'marrow', name: 'Old Marrow', glyph: 'M', x: 16, y: 6, facing: 'up', encounter: 'vale-marrow', sight: 4,
        lines: ['Mm. The stones remember you now.'] },
      { id: 'sable', name: 'Sable Quickwind', glyph: 'S', x: 23, y: 4, facing: 'left', encounter: 'vale-sable', sight: 0,
        clearedAt: { x: 23, y: 3 }, lines: ['The gate is yours. Do try not to embarrass me in there.'] },
    ],
  },
  grotto: {
    id: 'grotto', name: 'The Still Grotto',
    rows: [
      '################',
      '#..~~~~~~~~~~..#',
      '#..~........~..#',
      '#..~.######.~..#',
      '<,,,,,,,,,,,,,.#',
      '#..~.######.~..#',
      '#..~........~..#',
      '#..~~~~~~~~~~..#',
      '################',
    ],
    exits: [{ x: 0, y: 4, to: 'route', tx: 24, ty: 4, facing: 'left' }],
    chest: { x: 14, y: 4 },
    npcs: [
      { id: 'morrow', name: 'Abbess Morrow', glyph: 'A', x: 12, y: 4, facing: 'left', encounter: 'vale-morrow', sight: 4,
        clearedAt: { x: 11, y: 3 }, lines: ['Take the shard home. The water will keep my peace.'] },
    ],
  },
};

export const START = { map: 'town' as MapId, x: 9, y: 6, facing: 'down' as Facing };
/** Where the mage wakes after losing a duel. */
export const RESPAWN = { map: 'town' as MapId, x: 5, y: 4, facing: 'down' as Facing };
