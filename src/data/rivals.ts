// Rivals: who they are, which elements they play, their AI personality and quirks.
// Life is scaled from the legacy 30-life game to the new 40-life rules.
import type { AiProfile, Element, School, SideModifiers } from '../engine/types';

export interface RivalLines { greet: string[]; big: string[]; hurt: string[]; winning: string[]; win: string; lose: string }
export interface RivalDef {
  id: string;
  name: string;
  short: string;
  title: string;
  els: Element[];
  life: number;
  /** Their rare card: added to their deck, and to your collection once you beat them. */
  rare: string;
  /** Cards added on top of the element pool (campaign rivals field campaign-only cards this way). */
  extraCards?: Record<string, number>;
  /** The rival's school, if any: one of each of its school cards joins the deck. */
  school?: School;
  trait: string;
  traitText: string;
  modifiers: SideModifiers;
  ai: AiProfile;
  lines: RivalLines;
}

export const RIVALS: RivalDef[] = [
  {
    id: "pip", name: "Pip the Kindler", short: "Pip", title: "Overeager apprentice",
    els: ["ember", "gale"], life: 29, rare: "x_kindle",
    trait: "eager", traitText: "Eager: starts a mana ahead, but with only 29 life.",
    modifiers: {"startingMaxMana": 1},
    ai: { skill: 0.55, weights: {"face": 1.4, "life": 0.6, "board": 0.9, "hand": 0.8} },
    lines: {"greet": ["Ooh, a real duel! I've been practising fireballs. Mostly on my eyebrows."], "big": ["Watch THIS!", "Big one coming, duck!"], "hurt": ["Ow! Ow ow ow.", "That was NOT in the textbook!"], "winning": ["Wait... am I winning? I'm winning!"], "win": "I did it! Wait till my master hears!", "lose": "No fair! I wasn't even warmed up!"},
  },
  {
    id: "marrow", name: "Old Marrow", short: "Marrow", title: "Hermit of the Quiet Cairn",
    els: ["stone", "tide"], life: 40, rare: "x_shell",
    trait: "patient", traitText: "Patient: begins with a Bulwark guarding a middle slot.",
    modifiers: {"startingUnits": [{"slot": 2, "card": "s3"}]},
    ai: { skill: 0.75, weights: {"face": 0.7, "life": 1.3, "board": 1.25, "hand": 1} },
    lines: {"greet": ["Mm. Sit. The stones waited a thousand years. They can wait for your move."], "big": ["Slow and heavy wins.", "Mm. Here is a mountain."], "hurt": ["A crack. Stones mend.", "Hrm. Bold."], "winning": ["You rush, like water downhill."], "win": "Patience, young one. Always patience.", "lose": "Mm. So the river carves the stone after all."},
  },
  {
    id: "sable", name: "Sable Quickwind", short: "Sable", title: "Duelist of the Spire",
    els: ["gale", "ember"], life: 37, rare: "x_skyblade",
    trait: "showboat", traitText: "Showboat: the first unit Sable plays each turn gains Swift.",
    modifiers: {"firstUnitEachTurnSwift": true},
    ai: { skill: 0.85, weights: {"face": 1.5, "life": 0.8, "board": 0.9, "hand": 0.7} },
    lines: {"greet": ["Try to keep up, darling. Nobody ever does."], "big": ["Blink and you'll miss it.", "Applause is welcome."], "hurt": ["You scuffed my coat.", "Lucky. Truly."], "winning": ["This is barely a warm-up."], "win": "Too slow. Do take notes.", "lose": "...Fine. Rematch. Same time tomorrow."},
  },
  {
    id: "morrow", name: "Abbess Morrow", short: "Morrow", title: "Keeper of the Still Tide",
    els: ["tide", "frost"], life: 40, rare: "x_stillwaters", school: "holy",
    trait: "serene", traitText: "Serene: recovers 1 life at the start of each of her turns.",
    modifiers: {"lifePerTurn": 1},
    ai: { skill: 0.9, weights: {"face": 0.9, "life": 1.2, "board": 1.1, "hand": 1.3} },
    lines: {"greet": ["Breathe. Still water freezes, and every wave returns to the sea. So will your creatures."], "big": ["Be still.", "The tide turns."], "hurt": ["Pain is a passing current.", "Ah. Noted."], "winning": ["Let go. It is easier."], "win": "Go in peace. The water remembers you.", "lose": "The tide goes out. It always comes back."},
  },
  {
    id: "grudge", name: "Grudge Ironroot", short: "Grudge", title: "Warden of the Deep Forge",
    els: ["stone", "ember"], life: 43, rare: "x_brute",
    trait: "stubborn", traitText: "Stubborn: her units enter with +1 life.",
    modifiers: {"unitBonusHp": 1},
    ai: { skill: 0.93, weights: {"face": 1, "life": 1, "board": 1.4, "hand": 0.8} },
    lines: {"greet": ["You're in my forge now. Hit hard or go home."], "big": ["HAH! Feel that?", "Forged it myself."], "hurt": ["That all you got?", "Rrgh. Again!"], "winning": ["Crack like cheap iron, you do."], "win": "Back to the anvil with you.", "lose": "Hah! Good hit. Drinks are on me."},
  },
  {
    id: "nerissa", name: "Nerissa Saltwind", short: "Nerissa", title: "Corsair of the Gray Squall",
    els: ["tide", "gale"], life: 37, rare: "x_squall",
    trait: "foresight", traitText: "Foresight: starts the duel with two extra cards.",
    modifiers: {"extraStartingCards": 2},
    ai: { skill: 0.93, weights: {"face": 1.15, "life": 0.9, "board": 1, "hand": 1.2} },
    lines: {"greet": ["Ahoy, landlubber. I've read the winds, and they say you're sunk."], "big": ["All hands, hoist!", "Here comes the squall!"], "hurt": ["Just spray on the deck.", "Blast! A hole in the hull!"], "winning": ["Feel that list? You're taking on water."], "win": "Plunder's mine. Off the plank with you.", "lose": "Ha! You sail a fair course. Keep the map."},
  },
  {
    id: "vesper", name: "Vesper Steamhand", short: "Vesper", title: "Alchemist of the Boiling Vat",
    els: ["storm", "tide"], life: 40, rare: "x_geyser", school: "summoning",
    trait: "volatile", traitText: "Volatile: starts with 1 Storm and 1 Tide power already brewing.",
    modifiers: {"startingAttune": {"storm": 1, "tide": 1}},
    ai: { skill: 0.95, weights: {"face": 1.1, "life": 1, "board": 1.1, "hand": 1.1} },
    lines: {"greet": ["Lightning in a boiling vat makes... results. Shall we experiment?"], "big": ["Mind the fumes!", "Ah, the reaction begins!"], "hurt": ["Fascinating. Painful, but fascinating.", "Note to self: that stung."], "winning": ["The data is very clear."], "win": "Hypothesis confirmed. You lose.", "lose": "An unexpected result! I must write this down."},
  },
  {
    id: "brannoc", name: "Brannoc Highcliff", short: "Brannoc", title: "Shepherd of the Windward Crags",
    els: ["gale", "stone"], life: 43, rare: "x_cliff",
    trait: "surefooted", traitText: "Sure-footed: begins with a Pebble Golem in each outer slot.",
    modifiers: {"startingUnits": [{"slot": 0, "card": "s1"}, {"slot": 5, "card": "s1"}]},
    ai: { skill: 0.97, weights: {"face": 1, "life": 1.15, "board": 1.3, "hand": 0.9} },
    lines: {"greet": ["Wind on the peaks, rock underfoot. Mind your step up here."], "big": ["The mountain answers.", "Here's a gust for you."], "hurt": ["A pebble slips. The cliff stands.", "Oof. Steep."], "winning": ["You're losing your footing, friend."], "win": "Down the slope you go. Gently, now.", "lose": "Well climbed. The summit's yours."},
  },
  {
    id: "archon", name: "The Hollow Archon", short: "Archon", title: "That Which Was Sealed",
    els: ["ember", "tide", "gale", "stone", "frost", "storm"], life: 53, rare: "x_oblivion", school: "shadow",
    trait: "ancient", traitText: "Ancient: 53 life, wields all six elements, draws two cards a turn.",
    modifiers: {"extraDrawsPerTurn": 1},
    ai: { skill: 1, weights: {"face": 1.1, "life": 1.1, "board": 1.2, "hand": 0.9} },
    lines: {"greet": ["SIX ELEMENTS. ONE VESSEL. KNEEL, SMALL SPARK."], "big": ["WITNESS.", "ALL THINGS RETURN TO THE HOLLOW."], "hurt": ["YOU... WOUND ME?", "IMPOSSIBLE."], "winning": ["YOUR LIGHT DIMS."], "win": "SILENCE. FOREVER.", "lose": "THE SEAL... HOLDS... AGAIN..."},
  },
];

/** Rivals met only in the campaign (never on the ladder). Region 2: the Rimeforge Hollows; region 3: the Mistral Shoals. */
export const CAMPAIGN_RIVALS: RivalDef[] = [
  {
    id: "mok", name: "Mok the Hungry", short: "Mok", title: "Ogre of the Ashen Pass",
    els: ["ember", "frost"], life: 40, rare: "og3", extraCards: { og1: 2, og2: 2, og4: 1 },
    trait: "ravenous", traitText: "Ravenous: a big appetite and a bigger deck of Ogres.",
    modifiers: {},
    ai: { skill: 0.9, weights: { face: 1.2, life: 0.8, board: 1.3, hand: 0.6 } },
    lines: { greet: ["You look crunchy. Mok is very hungry."], big: ["MOK SMASH.", "More! MORE!"], hurt: ["Ow. Mok remembers that."], winning: ["Mok is growing. Mok likes this part."], win: "Mok is full. Go home, little snack.", lose: "...Mok will follow you. Mok wants more of that." },
  },
  {
    id: "ysolde", name: "Ysolde Rimeheart", short: "Ysolde", title: "Keeper of the Cold Forge",
    els: ["frost", "ember"], life: 40, rare: "x_rimeheart",
    trait: "patient", traitText: "Patient: begins with a ready Glacier Guard in the middle.",
    modifiers: { startingUnits: [{ slot: 2, card: "f5" }] },
    ai: { skill: 0.94, weights: { face: 0.9, life: 1.1, board: 1.3, hand: 0.9 } },
    lines: { greet: ["The forge went cold when the Forgemother woke. You will not warm it."], big: ["Hold still.", "Ice remembers everything."], hurt: ["A crack. Nothing more."], winning: ["Stillness wins. It always does."], win: "Go back to your warm little vale.", lose: "Then go. Wake the forge, if you can." },
  },
  {
    id: "forgemother", name: "The Forgemother", short: "Forgemother", title: "Matriarch of the Rimeforge",
    els: ["ember", "frost"], life: 44, rare: "x_forgeheart", extraCards: { og1: 1, og2: 1, og3: 1 },
    trait: "matriarch", traitText: "Matriarch: her brood follows her into every duel.",
    modifiers: {},
    ai: { skill: 0.96, weights: { face: 1.1, life: 1, board: 1.4, hand: 0.7 } },
    lines: { greet: ["A mage from the vale. Small. Warm. Edible."], big: ["Feed, my children!", "The forge burns for me."], hurt: ["You bite. Good."], winning: ["Every death makes us stronger."], win: "Into the forge with you.", lose: "The forge... is yours. For now." },
  },
  {
    id: "lisle", name: "Lisle Fogwhistle", short: "Lisle", title: "Spirit-caller of the Gray Strand",
    els: ["gale", "storm"], life: 40, rare: "sp3", extraCards: { sp1: 2, sp2: 2, sp5: 1 },
    trait: "haunted", traitText: "Haunted: her Spirits keep coming back.",
    modifiers: {},
    ai: { skill: 0.92, weights: { face: 1.1, life: 0.9, board: 1.2, hand: 0.9 } },
    lines: { greet: ["Shh. Can you hear them? They want to play."], big: ["Again! Again!", "Nothing stays gone on the strand."], hurt: ["That only makes them louder."], winning: ["They like you. They'll keep you."], win: "Stay a while. Everyone does.", lose: "Take a few of them with you. They're bored of me." },
  },
  {
    id: "corra", name: "Corra Saltglass", short: "Corra", title: "Warden of the Choir Gate",
    els: ["tide", "gale"], life: 40, rare: "x_mistveil",
    trait: "undertow", traitText: "Undertow: starts with an extra card and 1 Tide attunement.",
    modifiers: { extraStartingCards: 1, startingAttune: { tide: 1 } },
    ai: { skill: 0.95, weights: { face: 0.9, life: 1.1, board: 1.2, hand: 1 } },
    lines: { greet: ["The Cantor sings below. Nobody listens and comes back up."], big: ["The tide turns.", "Gone, like foam."], hurt: ["Salt in the wound. Fair."], winning: ["Feel the pull?"], win: "Back to your forges, smith-friend.", lose: "Then go down. Mind the singing." },
  },
  {
    id: "cantor", name: "The Drowned Cantor", short: "Cantor", title: "Voice of the Drowned Choir",
    els: ["tide", "storm"], life: 44, rare: "x_tidewraith", extraCards: { sp2: 2, sp4: 1 },
    trait: "chorus", traitText: "Chorus: the choir's Spirits sing beside her.",
    modifiers: {},
    ai: { skill: 0.97, weights: { face: 1, life: 1.1, board: 1.3, hand: 0.9 } },
    lines: { greet: ["A new voice for the choir. How lovely."], big: ["Sing!", "The sea takes back what it gives."], hurt: ["A sour note."], winning: ["Hush now. Listen to the water."], win: "Your voice joins ours. Forever.", lose: "The choir... falls quiet... at last." },
  },
  {
    id: "tessaly", name: "Tessaly Hourglass", short: "Tessaly", title: "Proctor of the Chrono Trial",
    els: ["storm", "tide"], life: 38, rare: "w12", extraCards: { ch2: 2, ch3: 2, ch4: 2, ch5: 1 },
    trait: "punctual", traitText: "Punctual: a Chrono mage. Every mana she leaves unspent comes back as charge.",
    modifiers: {},
    ai: { skill: 0.94, weights: { face: 1, life: 1, board: 1.1, hand: 1.1 } },
    lines: { greet: ["You are early. Or I am late. Shall we find out?"], big: ["Right on time.", "Again, from the top."], hurt: ["A lost second. I'll get it back."], winning: ["Time is on my side. Literally."], win: "Try again. You have all the time in the world.", lose: "You pass. Time is yours to borrow now." },
  },
  {
    id: "bramble", name: "Bramble Oakhand", short: "Bramble", title: "Warden of the Thornway",
    els: ["stone", "tide"], life: 41, rare: "vd4", extraCards: { vd1: 2, vd2: 2, vd5: 1 },
    trait: "rooted", traitText: "Rooted: every Verdant unit she loses grows back as a Seedling.",
    modifiers: {},
    ai: { skill: 0.95, weights: { face: 0.9, life: 1.1, board: 1.3, hand: 0.9 } },
    lines: { greet: ["Mind the roots. They bite back."], big: ["Grow.", "The forest always comes back."], hurt: ["Pruning. Good for the soul."], winning: ["Can you feel the moss on your boots?"], win: "Rest here. The moss will keep you.", lose: "Take some seeds. Plant them somewhere kind." },
  },
  {
    id: "sela", name: "Sela Brookstone", short: "Sela", title: "Keeper of the Heartgrove Gate",
    els: ["tide", "stone"], life: 40, rare: "x_heartwood",
    trait: "steadfast", traitText: "Steadfast: begins with a ready Pebble Golem in the middle.",
    modifiers: { startingUnits: [{ slot: 3, card: "s1" }] },
    ai: { skill: 0.92, weights: { face: 0.9, life: 1.2, board: 1.3, hand: 0.9 } },
    lines: { greet: ["The Rootking sleeps below. I will not let you wake him."], big: ["Stand.", "Stone and water. Patience and weight."], hurt: ["The river bends. It does not break."], winning: ["You cannot hurry a river."], win: "Go home. Let him sleep.", lose: "Then go down, and be quick about it." },
  },
  {
    id: "rootking", name: "The Rootking", short: "Rootking", title: "Heart of the Greenmarrow",
    els: ["stone", "tide"], life: 46, rare: "x_verdantcrown", extraCards: { vd2: 2, vd3: 2, vd4: 1 },
    trait: "evergreen", traitText: "Evergreen: the grove's Verdant march with him.",
    modifiers: {},
    ai: { skill: 0.98, weights: { face: 1, life: 1.1, board: 1.4, hand: 0.9 } },
    lines: { greet: ["Small, quick thing. You will stand still soon enough."], big: ["Root.", "Everything returns to the soil."], hurt: ["Bark heals."], winning: ["Be still. Grow roots. Stay."], win: "Sleep in the soil, little mage.", lose: "The heart... is yours... to tend." },
  },
  {
    id: "orrin", name: "Orrin Gearwright", short: "Orrin", title: "Proctor of the Artifice Trial",
    els: ["stone", "ember"], life: 40, rare: "s12", extraCards: { ar1: 2, ar2: 2, ar3: 1, ar4: 2, ar5: 1 },
    trait: "methodical", traitText: "Methodical: an Artifice mage. His machines start slow and end loud.",
    modifiers: {},
    ai: { skill: 0.94, weights: { face: 1, life: 1, board: 1.2, hand: 1 } },
    lines: { greet: ["Measure twice, duel once. Shall we?"], big: ["Click. Whirr. Done.", "Ahead of schedule."], hurt: ["A loose bolt. Nothing more."], winning: ["Every gear in place."], win: "Back to the drawing board for you.", lose: "Fine work. The workshop's tools are yours to use." },
  },
  {
    id: "kestrel", name: "Kestrel Windhook", short: "Kestrel", title: "Drake-rider of the Thunderstep",
    els: ["gale", "storm"], life: 46, rare: "dr3", extraCards: { dr1: 3, dr2: 2, dr5: 1 },
    trait: "flight", traitText: "Flight: her units enter with +1 life, and her Drakes come in flocks.",
    modifiers: { unitBonusHp: 1 },
    ai: { skill: 1, weights: { face: 1.2, life: 0.9, board: 1.2, hand: 0.9 } },
    lines: { greet: ["Ground-walker! Fancy a closer look at the sky?"], big: ["Wings up!", "Here comes the flock!"], hurt: ["Ha! Lost a feather."], winning: ["Look up. No, higher."], win: "Keep your feet on the ground, then.", lose: "Fine flying. Take a whelp or two, they like you." },
  },
  {
    id: "zephra", name: "Zephra Stormglass", short: "Zephra", title: "Keeper of the Eyrie Gate",
    els: ["storm", "gale"], life: 46, rare: "x_skycrown",
    trait: "charged", traitText: "Charged: begins with +1 max mana, 1 Storm attunement and an extra card; her units enter with +1 life.",
    modifiers: { startingAttune: { storm: 1 }, extraStartingCards: 1, startingMaxMana: 1, unitBonusHp: 1 },
    ai: { skill: 0.94, weights: { face: 1, life: 1.1, board: 1.2, hand: 1 } },
    lines: { greet: ["The Tempest nests above. You'll not climb past me."], big: ["Crack!", "Feel the air go thin?"], hurt: ["Static. Nothing more."], winning: ["Every storm breaks eventually. Yours just did."], win: "Back down the mountain with you.", lose: "Go up, then. She's been waiting for someone." },
  },
  {
    id: "vharra", name: "Vharra the Tempest", short: "Vharra", title: "Matriarch of the Stormcrown",
    els: ["storm", "gale"], life: 46, rare: "x_stormheart", extraCards: { dr1: 2, dr2: 2, dr3: 1, dr4: 1 },
    trait: "broodmother", traitText: "Broodmother: begins with +1 max mana; her units enter with +1 life.",
    modifiers: { startingMaxMana: 1, unitBonusHp: 1 },
    ai: { skill: 0.98, weights: { face: 1.2, life: 1, board: 1.3, hand: 0.9 } },
    lines: { greet: ["A spark climbs to meet the storm. How brave. How brief."], big: ["Burn!", "The sky is mine."], hurt: ["You'll pay in scales for that."], winning: ["Even mountains fall in my wind."], win: "The wind takes you now.", lose: "The storm... passes... the sky is yours." },
  },
  {
    id: "knight_flame", name: "The Knight of Cinders", short: "Cinders", title: "First of the Hollow Knights",
    els: ["ember", "frost"], life: 44, rare: "x_forgeheart", extraCards: { og1: 1, og2: 2, og3: 1 },
    trait: "hollowed", traitText: "Hollowed: a Hollow Knight, armed with what the Archon stole.",
    modifiers: {},
    ai: { skill: 1, weights: { face: 1.2, life: 1, board: 1.3, hand: 0.8 } },
    lines: { greet: ["The forge you rekindled. I remember its heat."], big: ["Burn and grow.", "Feed the Hollow."], hurt: ["Ash does not bleed."], winning: ["Your spark gutters."], win: "Ash to ash.", lose: "The first seal... breaks..." },
  },
  {
    id: "knight_tide", name: "The Knight of Drowned Bells", short: "Bells", title: "Second of the Hollow Knights",
    els: ["tide", "storm"], life: 44, rare: "x_tidewraith", extraCards: { sp1: 2, sp2: 2, sp4: 1 },
    trait: "hollowed", traitText: "Hollowed: a Hollow Knight, armed with what the Archon stole.",
    modifiers: {},
    ai: { skill: 1, weights: { face: 1, life: 1.1, board: 1.3, hand: 1 } },
    lines: { greet: ["The bell you rang. I heard it from the Hollow."], big: ["Again, and again.", "Nothing stays drowned."], hurt: ["An echo. Only an echo."], winning: ["Listen to the water rise."], win: "Sink.", lose: "The second seal... breaks..." },
  },
  {
    id: "knight_root", name: "The Knight of Thorns", short: "Thorns", title: "Last of the Hollow Knights",
    els: ["stone", "gale"], life: 44, rare: "x_heartwood", extraCards: { vd1: 2, vd2: 2, dr1: 2, dr3: 1 },
    trait: "hollowed", traitText: "Hollowed: its units enter with +1 life.",
    modifiers: { unitBonusHp: 1 },
    ai: { skill: 1, weights: { face: 1, life: 1.2, board: 1.4, hand: 0.9 } },
    lines: { greet: ["Root and wing. The last door. Turn back."], big: ["Grow. Fly. Crush.", "The Hollow is patient."], hurt: ["Bark and scale."], winning: ["You will root here."], win: "Stay. Forever.", lose: "The last seal... is yours... go." },
  },
];

export function getRival(id: string): RivalDef {
  const rival = RIVALS.find(r => r.id === id) ?? CAMPAIGN_RIVALS.find(r => r.id === id);
  if (!rival) throw new Error(`Unknown rival: ${id}`);
  return rival;
}
