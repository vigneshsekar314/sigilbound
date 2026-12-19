// The campaign's tile maps, region by region: each a town, a route and a dungeon. Pure data.
//
// Tiles:  # wall/rock   T tree   ~ water   H house   . ground   , path   = gate (closed until its flag)
//         > < ^ v  exits (see `exits`)   * sigil stone (decoration)
import type { RegionId, ShopId, RelicId } from '../campaign/data';
import type { CardId } from '../engine/types';

export type MapId =
  | 'town' | 'route' | 'grotto' | 'kettleby' | 'ashpass' | 'rimeforge' | 'saltmere' | 'strand' | 'choir'
  | 'mossford' | 'thornway' | 'heartgrove' | 'highaerie' | 'thunderstep' | 'eyrie'
  | 'lastlight' | 'ascent' | 'sanctum';
export type QuestId = 'dimmed' | 'forge' | 'bell' | 'heart' | 'thunder' | 'last';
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
      '#.....~~~.=........#',
      '##########v#########',
    ],
    exits: [
      { x: 0, y: 5, to: 'town', tx: 10, ty: 7, facing: 'up' },
      { x: 19, y: 5, to: 'ashpass', tx: 1, ty: 4, facing: 'right' },
      { x: 10, y: 8, to: 'saltmere', tx: 1, ty: 5, facing: 'right' },
    ],
    gate: { flag: 'forge:done', closed: 'The coast road is snowed in. Hagan says it will clear once the forges burn again.' },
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
  saltmere: {
    id: 'saltmere', name: 'Saltmere', region: 'shoals',
    rows: [
      '####################',
      '#T..HHH.....HHH...T#',
      '#...HHH.....HHH....#',
      '#..................#',
      '#...,,,,,,,,,,,....#',
      '<,,,,..........,,,,>',
      '#.....~~~....*.....#',
      '#~~~~~~~~~=~~~~~~~~#',
      '##########v#########',
    ],
    exits: [
      { x: 0, y: 5, to: 'kettleby', tx: 10, ty: 7, facing: 'up' },
      { x: 19, y: 5, to: 'strand', tx: 1, ty: 4, facing: 'right' },
      { x: 10, y: 8, to: 'mossford', tx: 1, ty: 5, facing: 'right' },
    ],
    gate: { flag: 'bell:done', closed: 'The causeway south is under the tide. Orla says the bell will call it back up.' },
    npcs: [
      { id: 'orla', name: 'Keeper Orla', glyph: 'K', x: 5, y: 3, facing: 'down', quest: 'bell', lines: [] },
      { id: 'fenn', name: 'Fenn the chandler', glyph: '$', x: 12, y: 3, facing: 'down', shop: 'shoals',
        lines: ['Rope, salt, storm-glass. And a few charms the drowned folk leave on the tideline.'] },
      { id: 'tessaly', name: 'Tessaly Hourglass', glyph: 'h', x: 3, y: 6, facing: 'up', encounter: 'shoals-trial-chrono', sight: 0,
        lines: ['The trial stands open whenever you like. Time is patient.'] },
      { id: 'gull', name: 'Old Gull', glyph: 'g', x: 16, y: 6, facing: 'left',
        lines: ['Spirits come back once. Kill one twice and it stays down.', 'The Cantor blows your creatures off the field, then drowns whoever left their lanes empty. Keep your slots full.'] },
    ],
  },
  strand: {
    id: 'strand', name: 'The Gray Strand', region: 'shoals',
    rows: [
      '##########################',
      '#~~~~#####################',
      '#~~~...######....####~~~~#',
      '#~~.....####......##.....#',
      '<,,,,,,,,,,,,,,,,,,,,,,,=>',
      '#~~.....####......##.....#',
      '#~~~...######....####~~~~#',
      '#~~~~#####################',
      '##########################',
    ],
    exits: [
      { x: 0, y: 4, to: 'saltmere', tx: 18, ty: 5, facing: 'left' },
      { x: 25, y: 4, to: 'choir', tx: 1, ty: 3, facing: 'right' },
    ],
    gate: { encounter: 'shoals-corra', closed: 'A wall of sea-mist bars the cave mouth. Corra holds it.' },
    npcs: [
      { id: 'lisle', name: 'Lisle Fogwhistle', glyph: 'L', x: 5, y: 2, facing: 'down', encounter: 'shoals-lisle', sight: 4,
        lines: ['They miss you already. Play again?'] },
      { id: 'nerissa', name: 'Nerissa Saltwind', glyph: 'N', x: 16, y: 6, facing: 'up', encounter: 'shoals-nerissa', sight: 4,
        lines: ['Fair winds, mage. I still want a rematch.'] },
      { id: 'corra', name: 'Corra Saltglass', glyph: 'C', x: 23, y: 4, facing: 'left', encounter: 'shoals-corra', sight: 0,
        clearedAt: { x: 23, y: 3 }, lines: ['The mist is down. Mind the singing.'] },
    ],
  },
  choir: {
    id: 'choir', name: 'The Drowned Choir', region: 'shoals',
    rows: [
      '################',
      '#~~..........~~#',
      '#~..######....~#',
      '<,,,,,,,,,,,,..#',
      '#~..######....~#',
      '#~~..........~~#',
      '################',
    ],
    exits: [{ x: 0, y: 3, to: 'strand', tx: 24, ty: 4, facing: 'left' }],
    chest: { x: 14, y: 3, flag: 'bell', text: 'Under the Cantor\'s stone pulpit, crusted with salt: the tide-bell of Saltmere.' },
    npcs: [
      { id: 'cantor', name: 'The Drowned Cantor', glyph: 'D', x: 12, y: 3, facing: 'left', encounter: 'shoals-cantor', sight: 4,
        clearedAt: { x: 12, y: 2 }, lines: ['Take the bell. Ring it for us, now and then.'] },
    ],
  },
  mossford: {
    id: 'mossford', name: 'Mossford', region: 'greenmarrow',
    rows: [
      '####################',
      '#TT.HHH.....HHH..TT#',
      '#T..HHH.....HHH...T#',
      '#..................#',
      '#...,,,,,,,,,,,....#',
      '<,,,,..........,,,,>',
      '#..T..~~~....*..T..#',
      '#TT.......=......TT#',
      '##########v#########',
    ],
    exits: [
      { x: 0, y: 5, to: 'saltmere', tx: 10, ty: 7, facing: 'up' },
      { x: 19, y: 5, to: 'thornway', tx: 1, ty: 4, facing: 'right' },
      { x: 10, y: 8, to: 'highaerie', tx: 1, ty: 5, facing: 'right' },
    ],
    gate: { flag: 'heart:done', closed: 'Brambles choke the mountain trail. Ivo says they will part once the heartseed is home.' },
    npcs: [
      { id: 'ivo', name: 'Grovekeeper Ivo', glyph: 'I', x: 5, y: 3, facing: 'down', quest: 'heart', lines: [] },
      { id: 'hollis', name: 'Hollis the herbalist', glyph: '$', x: 12, y: 3, facing: 'down', shop: 'greenmarrow',
        lines: ['Roots, bark, a little moss for luck. And seeds, if Bramble has taken a liking to you.'] },
      { id: 'orrin', name: 'Orrin Gearwright', glyph: 'o', x: 15, y: 7, facing: 'up', encounter: 'green-trial-artifice', sight: 0,
        lines: ['The workshop is open. Come back with a better design any time.'] },
      { id: 'pell', name: 'Pell', glyph: 'p', x: 9, y: 7, facing: 'up',
        lines: ['Verdant things leave a Seedling when they fall. Clear the Seedlings too, or the line never empties.', 'The Rootking freezes your best fighter, then fills his own lanes with Seedlings. Hit hard before he roots in.'] },
    ],
  },
  thornway: {
    id: 'thornway', name: 'The Thornway', region: 'greenmarrow',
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
      { x: 0, y: 4, to: 'mossford', tx: 18, ty: 5, facing: 'left' },
      { x: 25, y: 4, to: 'heartgrove', tx: 1, ty: 3, facing: 'right' },
    ],
    gate: { encounter: 'green-sela', closed: 'A wall of thorns blocks the grove. Sela tends it.' },
    npcs: [
      { id: 'bramble', name: 'Bramble Oakhand', glyph: 'B', x: 5, y: 2, facing: 'down', encounter: 'green-bramble', sight: 4,
        lines: ['The roots remember you. Another round?'] },
      { id: 'brannoc', name: 'Brannoc Highcliff', glyph: 'R', x: 16, y: 6, facing: 'up', encounter: 'green-brannoc', sight: 4,
        lines: ['My flock is far from home, and so are you. Again?'] },
      { id: 'sela', name: 'Sela Brookstone', glyph: 'S', x: 23, y: 4, facing: 'left', encounter: 'green-sela', sight: 0,
        clearedAt: { x: 23, y: 3 }, lines: ['The thorns are down. Tread softly in the grove.'] },
    ],
  },
  heartgrove: {
    id: 'heartgrove', name: 'The Heartgrove', region: 'greenmarrow',
    rows: [
      '################',
      '#TT..........TT#',
      '#T..TTTTTT....T#',
      '<,,,,,,,,,,,,..#',
      '#T..TTTTTT....T#',
      '#TT..........TT#',
      '################',
    ],
    exits: [{ x: 0, y: 3, to: 'thornway', tx: 24, ty: 4, facing: 'left' }],
    chest: { x: 14, y: 3, flag: 'heartseed', text: 'Cradled in the roots of the oldest tree: the heartseed, green and faintly beating.' },
    npcs: [
      { id: 'rootking', name: 'The Rootking', glyph: 'K', x: 12, y: 3, facing: 'left', encounter: 'green-rootking', sight: 4,
        clearedAt: { x: 12, y: 2 }, lines: ['Plant it well, little mage.'] },
    ],
  },
  highaerie: {
    id: 'highaerie', name: 'Highaerie', region: 'stormcrown',
    rows: [
      '####################',
      '##..HHH.....HHH...##',
      '#...HHH.....HHH....#',
      '#..................#',
      '#...,,,,,,,,,,,....#',
      '<,,,,..........,,,,>',
      '#............*.....#',
      '##........=.......##',
      '##########v#########',
    ],
    exits: [
      { x: 0, y: 5, to: 'mossford', tx: 10, ty: 7, facing: 'up' },
      { x: 19, y: 5, to: 'thunderstep', tx: 1, ty: 4, facing: 'right' },
      { x: 10, y: 8, to: 'lastlight', tx: 1, ty: 5, facing: 'right' },
    ],
    gate: { flag: 'thunder:done', closed: 'Storm-cloud walls the north road. Ardra says it will lift once the thunderstone is home.' },
    npcs: [
      { id: 'ardra', name: 'Skywarden Ardra', glyph: 'A', x: 5, y: 3, facing: 'down', quest: 'thunder', lines: [] },
      { id: 'tobin', name: 'Tobin the roostmaster', glyph: '$', x: 12, y: 3, facing: 'down', shop: 'stormcrown',
        lines: ['Feathers, storm-glass, saddles for the brave. Whelps too, if Kestrel vouches for you.'] },
      { id: 'mira', name: 'Mira', glyph: 'm', x: 16, y: 6, facing: 'left',
        lines: ['Drakes come cheaper in flocks. Hold two or three in hand and they practically fly in.', 'The Tempest breathes storm across three lanes at once. Spread your units out, then watch her brood grow fiercer.'] },
    ],
  },
  thunderstep: {
    id: 'thunderstep', name: 'The Thunderstep', region: 'stormcrown',
    rows: [
      '##########################',
      '#####....#######....######',
      '####......#####......#####',
      '###........###........#..#',
      '<,,,,,,,,,,,,,,,,,,,,,,,=>',
      '###........###........#..#',
      '####......#####......#####',
      '#####....#######....######',
      '##########################',
    ],
    exits: [
      { x: 0, y: 4, to: 'highaerie', tx: 18, ty: 5, facing: 'left' },
      { x: 25, y: 4, to: 'eyrie', tx: 1, ty: 3, facing: 'right' },
    ],
    gate: { encounter: 'storm-zephra', closed: 'A crackling ward seals the eyrie stair. Zephra holds it.' },
    npcs: [
      { id: 'kestrel', name: 'Kestrel Windhook', glyph: 'W', x: 5, y: 2, facing: 'down', encounter: 'storm-kestrel', sight: 4,
        lines: ['Back for another flight? Climb on.'] },
      { id: 'vesper', name: 'Vesper Steamhand', glyph: 'V', x: 16, y: 6, facing: 'up', encounter: 'storm-vesper', sight: 4,
        lines: ['The thin air does wonders for my brews. Another round?'] },
      { id: 'zephra', name: 'Zephra Stormglass', glyph: 'Z', x: 23, y: 4, facing: 'left', encounter: 'storm-zephra', sight: 0,
        clearedAt: { x: 23, y: 3 }, lines: ['The ward is down. Mind the wind at the top.'] },
    ],
  },
  eyrie: {
    id: 'eyrie', name: 'The Stormcrown Eyrie', region: 'stormcrown',
    rows: [
      '################',
      '###..........###',
      '#...######.....#',
      '<,,,,,,,,,,,,..#',
      '#...######.....#',
      '###..........###',
      '################',
    ],
    exits: [{ x: 0, y: 3, to: 'thunderstep', tx: 24, ty: 4, facing: 'left' }],
    chest: { x: 14, y: 3, flag: 'thunderstone', text: 'In the Tempest\'s nest, warm among the eggshells: the thunderstone, humming with a storm inside.' },
    npcs: [
      { id: 'vharra', name: 'Vharra the Tempest', glyph: 'Q', x: 12, y: 3, facing: 'left', encounter: 'storm-vharra', sight: 4,
        clearedAt: { x: 12, y: 2 }, lines: ['Take the stone. The sky will remember you.'] },
    ],
  },
  lastlight: {
    id: 'lastlight', name: 'Lastlight', region: 'hollow',
    rows: [
      '####################',
      '##..HHH.....HHH...##',
      '#...HHH.....HHH....#',
      '#..................#',
      '#...,,,,,,,,,,,....#',
      '<,,,,..........,,,,>',
      '#............*.....#',
      '##................##',
      '####################',
    ],
    exits: [
      { x: 0, y: 5, to: 'highaerie', tx: 10, ty: 7, facing: 'up' },
      { x: 19, y: 5, to: 'ascent', tx: 1, ty: 4, facing: 'right' },
    ],
    npcs: [
      { id: 'hesk2', name: 'Elder Hesk', glyph: 'E', x: 5, y: 3, facing: 'down', quest: 'last', lines: [] },
      { id: 'quartermaster', name: 'Dara the quartermaster', glyph: '$', x: 12, y: 3, facing: 'down', shop: 'hollow',
        lines: ['Everything the five regions could spare. Use it well; there is no second trip.'] },
      { id: 'scout', name: 'Rook', glyph: 'r', x: 16, y: 6, facing: 'left',
        lines: ['Three knights hold the Ascent, one for each seal. Each fights with something the Archon stole from a region you saved.', 'The Archon remembers every boss you beat. Expect their spells, all of them, faster as it weakens.'] },
    ],
  },
  ascent: {
    id: 'ascent', name: 'The Hollow Ascent', region: 'hollow',
    rows: [
      '##########################',
      '#####....#######....######',
      '####......#####......#####',
      '###........###........#..#',
      '<,,,,,,,,,,,,,,,,,,,,,,,=>',
      '###........###........#..#',
      '####......#####......#####',
      '#####....#######....######',
      '##########################',
    ],
    exits: [
      { x: 0, y: 4, to: 'lastlight', tx: 18, ty: 5, facing: 'left' },
      { x: 25, y: 4, to: 'sanctum', tx: 1, ty: 3, facing: 'right' },
    ],
    gate: { encounter: 'hollow-thorns', closed: 'The last seal holds the sanctum door. The Knight of Thorns guards it.' },
    npcs: [
      { id: 'knight_flame', name: 'The Knight of Cinders', glyph: 'C', x: 5, y: 2, facing: 'down', encounter: 'hollow-cinders', sight: 4,
        lines: ['The first seal is broken. Again, if you wish.'] },
      { id: 'knight_tide', name: 'The Knight of Drowned Bells', glyph: 'B', x: 16, y: 6, facing: 'up', encounter: 'hollow-bells', sight: 4,
        lines: ['The second seal is broken. The water still remembers you.'] },
      { id: 'knight_root', name: 'The Knight of Thorns', glyph: 'K', x: 23, y: 4, facing: 'left', encounter: 'hollow-thorns', sight: 0,
        clearedAt: { x: 23, y: 3 }, lines: ['The door is open. End it.'] },
    ],
  },
  sanctum: {
    id: 'sanctum', name: 'The Archon\'s Sanctum', region: 'hollow',
    rows: [
      '################',
      '#*............*#',
      '#..########....#',
      '<,,,,,,,,,,,,..#',
      '#..########....#',
      '#*............*#',
      '################',
    ],
    exits: [{ x: 0, y: 3, to: 'ascent', tx: 24, ty: 4, facing: 'left' }],
    chest: { x: 14, y: 3, flag: 'sigilcore', text: 'Where the Archon stood: the sigil core, the heart every regional sigil drew from, glowing again.' },
    npcs: [
      { id: 'archon', name: 'The Hollow Archon', glyph: 'A', x: 12, y: 3, facing: 'left', encounter: 'hollow-archon', sight: 4,
        clearedAt: { x: 12, y: 1 }, lines: ['...THE SEAL... HOLDS.'] },
    ],
  },
};

export const START = { map: 'town' as MapId, x: 9, y: 6, facing: 'down' as Facing };
/** Where the mage wakes after losing a duel, by region. */
export const RESPAWNS: Record<RegionId, { map: MapId; x: number; y: number; facing: Facing }> = {
  vale: { map: 'town', x: 5, y: 4, facing: 'down' },
  hollows: { map: 'kettleby', x: 5, y: 4, facing: 'down' },
  shoals: { map: 'saltmere', x: 5, y: 4, facing: 'down' },
  greenmarrow: { map: 'mossford', x: 5, y: 4, facing: 'down' },
  stormcrown: { map: 'highaerie', x: 5, y: 4, facing: 'down' },
  hollow: { map: 'lastlight', x: 5, y: 4, facing: 'down' },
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
      handIn: ['You... actually did it. Feel that heat!', 'Kettleby\'s hearths will burn tonight. Take these, and my hammer\'s thanks.', 'The snow on the coast road will melt now. Saltmere, down south, has been ringing for help for weeks.'],
      thanks: ['Every forge in town is singing. Come back any time.'],
    },
    log: {
      todo: 'Speak with Smith Hagan in Kettleby.',
      accepted: 'The Cold Forge: take the forge-ember from the Rimeforge, past Ysolde\'s gate.',
      item: 'The Cold Forge: bring the forge-ember back to Smith Hagan in Kettleby.',
      done: 'The Cold Forge: complete. The coast road south of Kettleby is open.',
    },
  },
  bell: {
    id: 'bell', name: 'The Silent Bell',
    flags: { accepted: 'bell:accepted', item: 'bell', done: 'bell:done' },
    reward: { gold: 150, cards: ['w12', 'tf4'], relics: [] },
    lines: {
      offer: ['You came down the coast road? Then you are braver than the fishers.', 'Our tide-bell calls the boats home through the mist. The Drowned Cantor took it into her cave, and now the dead sing instead.', 'Walk the Gray Strand, get past Corra at the choir gate, and bring the bell back.'],
      hint: ['The bell is in the Drowned Choir, past Corra\'s mist gate at the end of the Gray Strand.'],
      handIn: ['Listen... it still rings true.', 'The boats will find their way home tonight. Take these, from all of Saltmere.', 'Hear that? The causeway south is rising with the bell. The Greenmarrow lies beyond, and its keepers have gone quiet.'],
      thanks: ['Hear that? Every boat is home. Thank you, mage.'],
    },
    log: {
      todo: 'Speak with Keeper Orla in Saltmere.',
      accepted: 'The Silent Bell: take the tide-bell from the Drowned Choir, past Corra\'s gate.',
      item: 'The Silent Bell: bring the tide-bell back to Keeper Orla in Saltmere.',
      done: 'The Silent Bell: complete. The causeway south to the Greenmarrow is open.',
    },
  },
  heart: {
    id: 'heart', name: 'The Withered Heart', flags: { accepted: 'heart:accepted', item: 'heartseed', done: 'heart:done' },
    reward: { gold: 180, cards: ['s11', 'tf4'], relics: [] },
    lines: {
      offer: ['Ah, a traveller from the coast. Do you hear how quiet the forest is?', 'The Rootking drew the heartseed down into the Heartgrove, and the whole Greenmarrow is withering around it.', 'Walk the Thornway, get past Sela\'s thorns, and bring the heartseed home.'],
      hint: ['The heartseed lies in the Heartgrove, past Sela\'s wall of thorns at the end of the Thornway.'],
      handIn: ['It is still beating. Good, good.', 'Plant it by the stone... there. Feel the green come back? Take these, from every root and leaf.', 'The mountain trail south is clear now. The Stormcrown\'s sigil went dark the same night ours did.'],
      thanks: ['The birds are back. The Greenmarrow thanks you.'],
    },
    log: {
      todo: 'Speak with Grovekeeper Ivo in Mossford.',
      accepted: 'The Withered Heart: take the heartseed from the Heartgrove, past Sela\'s thorns.',
      item: 'The Withered Heart: bring the heartseed back to Grovekeeper Ivo in Mossford.',
      done: 'The Withered Heart: complete. The mountain trail south of Mossford is open.',
    },
  },
  thunder: {
    id: 'thunder', name: 'The Silent Thunder', flags: { accepted: 'thunder:accepted', item: 'thunderstone', done: 'thunder:done' },
    reward: { gold: 220, cards: ['w11', 'g11'], relics: [] },
    lines: {
      offer: ['You walked up here? Most come by drake.', 'Our thunderstone keeps the storms off Highaerie. Vharra the Tempest took it to her eyrie to warm her eggs.', 'Climb the Thunderstep, get past Zephra\'s ward, and bring the stone back.'],
      hint: ['The thunderstone is in the Stormcrown Eyrie, past Zephra\'s ward at the top of the Thunderstep.'],
      handIn: ['Feel it hum! Set it on the stone... there.', 'Clear skies over Highaerie at last. Take these, from all the roosts.', 'Five sigils lit. And look north, past the clouds: the Hollow is awake. The north road is open; your old elder waits at the Lastlight camp.'],
      thanks: ['Not a cloud in the sky. Highaerie thanks you.'],
    },
    log: {
      todo: 'Speak with Skywarden Ardra in Highaerie.',
      accepted: 'The Silent Thunder: take the thunderstone from the Stormcrown Eyrie, past Zephra\'s ward.',
      item: 'The Silent Thunder: bring the thunderstone back to Skywarden Ardra in Highaerie.',
      done: 'The Silent Thunder: complete. The north road to the Hollow is open.',
    },
  },
  last: {
    id: 'last', name: 'The Last Sigil', flags: { accepted: 'last:accepted', item: 'sigilcore', done: 'last:done' },
    reward: { gold: 300, cards: ['e19', 'w12'], relics: [] },
    lines: {
      offer: ['There you are. I walked all the way from Emberford to see this through.', 'Every sigil you lit, the Archon drinks from the heart of them all: the sigil core, deep in its sanctum.', 'Break the three seals on the Ascent, face the Archon, and bring the core home. Then the vale stays warm for good.'],
      hint: ['The sigil core lies in the Archon\'s Sanctum, beyond the three seals of the Hollow Ascent.'],
      handIn: ['The core... set it here, by the camp stone.', 'Can you feel it? Emberford, Kettleby, Saltmere, Mossford, Highaerie: every sigil blazing at once.', 'You did it, mage. The Hollow is sealed, and the six elements are free. Whatever comes next, the realm owes you its light.'],
      thanks: ['Rest a while, mage. You have earned it. The rivals of the realm will still want their rematches.'],
    },
    log: {
      todo: 'Speak with Elder Hesk at the Lastlight camp.',
      accepted: 'The Last Sigil: break the three seals and take the sigil core from the Archon\'s Sanctum.',
      item: 'The Last Sigil: bring the sigil core back to Elder Hesk at Lastlight.',
      done: 'The Last Sigil: complete. Every sigil is lit, and the Hollow is sealed.',
    },
  },
};

/** Each region's main quest (its quest log line and the sigil stone it lights). */
export const REGION_QUEST: Record<RegionId, QuestId> = { vale: 'dimmed', hollows: 'forge', shoals: 'bell', greenmarrow: 'heart', stormcrown: 'thunder', hollow: 'last' };
export const STONE_NAME: Record<RegionId, string> = {
  vale: 'Sigil stone', hollows: 'Kettleby hearthstone', shoals: 'Saltmere sigil stone', greenmarrow: 'Mossford sigil stone',
  stormcrown: 'Highaerie sigil stone', hollow: 'Lastlight camp stone',
};
