// The Kindling Vale as tile maps: a town, a route and a grotto (dungeon slice). Pure data.
//
// Tiles:  # wall/rock   T tree   ~ water   H house   . ground   , path   = gate (closed until its flag)
//         > < ^ v  exits (see `exits`)   * sigil stone (decoration)
import type { RegionId, ShopId, RelicId } from '../campaign/data';
import type { CardId } from '../engine/types';

export type MapId = 'town' | 'route' | 'grotto' | 'kettleby' | 'ashpass' | 'rimeforge';
export type QuestId = 'dimmed' | 'forge';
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
  shop?: ShopId;
  quest?: QuestId;
}

/** A fetch quest: talk to the giver, fetch the item from a chest, bring it back for a once-only reward. */
export interface QuestDef {
  id: QuestId;
  name: string;
  /** Story flags in the world state. */
  flags: { accepted: string; item: string; done: string };
  reward: { gold: number; cards: CardId[]; relics: RelicId[] };
  lines: { offer: string[]; hint: string[]; handIn: string[]; thanks: string[] };
  log: { todo: string; accepted: string; item: string; done: string };
}

export interface MapDef {
  id: MapId;
  name: string;
  region: RegionId;
  rows: string[];
  exits: Exit[];
  npcs: NpcDef[];
  /** Gate tiles ('=') open once this encounter is cleared, or this world flag is set. */
  gate?: { encounter?: string; flag?: string; closed: string };
  /** A chest holding a quest item: opening it sets the item flag. */
  chest?: { x: number; y: number; flag: string; text: string };
}

export const MAPS: Record<MapId, MapDef> = {
  town: {
    id: 'town', name: 'Emberford', region: 'vale',
    rows: [
      '####################',
      '#TT.HHH......HHH..T#',
      '#T..HHH......HHH...#',
      '#.......,,,,.......#',
      '#..T....,*,........#',
      '#.......,,,,.......#',
      '#,,,,,,,,,,,,,,,,,,>',
      '#..~~~.............#',
      '#..~~~....=.T...TT.#',
      '##########v#########',
    ],
    exits: [
      { x: 19, y: 6, to: 'route', tx: 1, ty: 4, facing: 'right' },
      { x: 10, y: 9, to: 'kettleby', tx: 1, ty: 5, facing: 'right' },
    ],
    gate: { flag: 'quest:done', closed: 'The south road is barred until the sigil stone is lit again.' },
    npcs: [
      { id: 'elder', name: 'Elder Hesk', glyph: 'E', x: 5, y: 3, facing: 'down', quest: 'dimmed', lines: [] },
      { id: 'merchant', name: 'Tamsin the trader', glyph: '$', x: 14, y: 3, facing: 'down', shop: 'vale',
        lines: ['Cards, scrolls and the odd relic. Gold only, no favours.'] },
      { id: 'villager', name: 'Odo', glyph: 'o', x: 11, y: 7, facing: 'left',
        lines: ['Duelists on the east road will challenge anyone they catch sight of.', 'Walk past their gaze and you\'d better be ready.'] },
      { id: 'kid', name: 'Pell', glyph: 'p', x: 3, y: 5, facing: 'right',
        lines: ['The sigil stone in the square used to glow. Now it\'s just a rock.'] },
    ],
  },
  route: {
    id: 'route', name: 'The Ember Road', region: 'vale',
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
    gate: { encounter: 'vale-sable', closed: 'Barred. Sable Quickwind keeps the key.' },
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
    id: 'grotto', name: 'The Still Grotto', region: 'vale',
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
    chest: { x: 14, y: 4, flag: 'shard', text: 'Inside, wrapped in wet linen: a shard of the sigil stone, still faintly warm.' },
    npcs: [
      { id: 'morrow', name: 'Abbess Morrow', glyph: 'A', x: 12, y: 4, facing: 'left', encounter: 'vale-morrow', sight: 4,
        clearedAt: { x: 11, y: 3 }, lines: ['Take the shard home. The water will keep my peace.'] },
    ],
  },
  kettleby: {
    id: 'kettleby', name: 'Kettleby', region: 'hollows',
    rows: [
      '####################',
      '#T..HHH.....HHH...T#',
      '#...HHH.....HHH....#',
      '#..................#',
      '#...,,,,,,,,,,,....#',
      '<,,,,..........,,,,>',
      '#.....~~~....*.....#',
      '#.....~~~..........#',
      '####################',
    ],
    exits: [
      { x: 0, y: 5, to: 'town', tx: 10, ty: 7, facing: 'up' },
      { x: 19, y: 5, to: 'ashpass', tx: 1, ty: 4, facing: 'right' },
    ],
    npcs: [
      { id: 'hagan', name: 'Smith Hagan', glyph: 'H', x: 5, y: 3, facing: 'down', quest: 'forge', lines: [] },
      { id: 'brannt', name: 'Brannt the smith', glyph: '$', x: 12, y: 3, facing: 'down', shop: 'hollows',
        lines: ['Ember steel and frost glass. And, if you have met the Ogres, a few things they left behind.'] },
      { id: 'miner', name: 'Wenna', glyph: 'w', x: 16, y: 6, facing: 'left',
        lines: ['Ogres grow every time something dies near them. Kill fast, or not at all.', 'And the bogs in the slag fields hold a unit fast: nothing moves out of them.'] },
    ],
  },
  ashpass: {
    id: 'ashpass', name: 'The Ashen Pass', region: 'hollows',
    rows: [
      '##########################',
      '#~~~~TTTTTTTTTTTTTTTTTTTT#',
      '#~~~...TTTTTT....TTTT~~~~#',
      '#~~.....TTTT......TT.....#',
      '<,,,,,,,,,,,,,,,,,,,,,,,=>',
      '#~~.....TTTT......TT.....#',
      '#~~~...TTTTTT....TTTT~~~~#',
      '#~~~~TTTTTTTTTTTTTTTTTTTT#',
      '##########################',
    ],
    exits: [
      { x: 0, y: 4, to: 'kettleby', tx: 18, ty: 5, facing: 'left' },
      { x: 25, y: 4, to: 'rimeforge', tx: 1, ty: 3, facing: 'right' },
    ],
    gate: { encounter: 'hollows-ysolde', closed: 'The forge gate is frozen shut. Ysolde keeps it.' },
    npcs: [
      { id: 'mok', name: 'Mok the Hungry', glyph: 'O', x: 5, y: 2, facing: 'down', encounter: 'hollows-mok', sight: 4,
        lines: ['Mok is still hungry. Again?'] },
      { id: 'grudge', name: 'Grudge Ironroot', glyph: 'G', x: 16, y: 6, facing: 'up', encounter: 'hollows-grudge', sight: 4,
        lines: ['Hah. You fight like a forge hammer. Another round?'] },
      { id: 'ysolde', name: 'Ysolde Rimeheart', glyph: 'Y', x: 23, y: 4, facing: 'left', encounter: 'hollows-ysolde', sight: 0,
        clearedAt: { x: 23, y: 3 }, lines: ['The gate is open. The Forgemother waits below.'] },
    ],
  },
  rimeforge: {
    id: 'rimeforge', name: 'The Rimeforge', region: 'hollows',
    rows: [
      '################',
      '#~~..........~~#',
      '#~..######....~#',
      '<,,,,,,,,,,,,..#',
      '#~..######....~#',
      '#~~..........~~#',
      '################',
    ],
    exits: [{ x: 0, y: 3, to: 'ashpass', tx: 24, ty: 4, facing: 'left' }],
    chest: { x: 14, y: 3, flag: 'ember', text: 'In the cold ashes of the great forge: the forge-ember, a coal that will not go out.' },
    npcs: [
      { id: 'forgemother', name: 'The Forgemother', glyph: 'F', x: 12, y: 3, facing: 'left', encounter: 'hollows-forgemother', sight: 4,
        clearedAt: { x: 12, y: 2 }, lines: ['Take the ember. My children will remember your taste.'] },
    ],
  },
};

export const START = { map: 'town' as MapId, x: 9, y: 6, facing: 'down' as Facing };
/** Where the mage wakes after losing a duel, by region. */
export const RESPAWNS: Record<RegionId, { map: MapId; x: number; y: number; facing: Facing }> = {
  vale: { map: 'town', x: 5, y: 4, facing: 'down' },
  hollows: { map: 'kettleby', x: 5, y: 4, facing: 'down' },
};
export const RESPAWN = RESPAWNS.vale;

export const QUESTS: Record<QuestId, QuestDef> = {
  dimmed: {
    id: 'dimmed', name: 'The Dimmed Sigil',
    flags: { accepted: 'quest:accepted', item: 'shard', done: 'quest:done' },
    reward: { gold: 80, cards: ['s10', 't9'], relics: ['emberCharm'] },
    lines: {
      offer: ['A mage! At last.', 'Our sigil stone has lost a shard. Without it the vale goes cold.', 'It was carried to the Still Grotto beyond the ridge gate. Win your way down the east road, pass Sable\'s gate, and bring it back.'],
      hint: ['The shard lies in the Still Grotto, past the ridge gate on the east road. Sable holds the gate.'],
      handIn: ['The shard! Hold it to the stone... there.', 'Light. Real light. Take these, with the whole village\'s thanks.', 'The vale is waking. South, in the Rimeforge Hollows, the forges have gone cold too. The south road is open to you now.'],
      thanks: ['Look at it glow! Emberford owes you, mage. The south road leads to Kettleby.'],
    },
    log: {
      todo: 'Speak with Elder Hesk in Emberford.',
      accepted: 'The Dimmed Sigil: find the shard in the Still Grotto, past the ridge gate.',
      item: 'The Dimmed Sigil: bring the shard back to Elder Hesk in Emberford.',
      done: 'The Dimmed Sigil: complete. The south road to Kettleby is open.',
    },
  },
  forge: {
    id: 'forge', name: 'The Cold Forge',
    flags: { accepted: 'forge:accepted', item: 'ember', done: 'forge:done' },
    reward: { gold: 120, cards: ['f10', 'e18'], relics: [] },
    lines: {
      offer: ['Vale folk? Good. We need warm hands.', 'The Forgemother woke in the Rimeforge and swallowed the forge-ember. Every hearth in Kettleby is going cold.', 'Cross the Ashen Pass, get past Ysolde at the forge gate, and take the ember back from that old Ogre.'],
      hint: ['The forge-ember is in the Rimeforge, past Ysolde\'s gate at the end of the Ashen Pass.'],
      handIn: ['You... actually did it. Feel that heat!', 'Kettleby\'s hearths will burn tonight. Take these, and my hammer\'s thanks.', 'Word is the other sigil stones are failing too. The road beyond is not finished yet.'],
      thanks: ['Every forge in town is singing. Come back any time.'],
    },
    log: {
      todo: 'Speak with Smith Hagan in Kettleby.',
      accepted: 'The Cold Forge: take the forge-ember from the Rimeforge, past Ysolde\'s gate.',
      item: 'The Cold Forge: bring the forge-ember back to Smith Hagan in Kettleby.',
      done: 'The Cold Forge: complete. Kettleby is warm again.',
    },
  },
};
