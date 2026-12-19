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

export function getRival(id: string): RivalDef {
  const rival = RIVALS.find(r => r.id === id);
  if (!rival) throw new Error(`Unknown rival: ${id}`);
  return rival;
}
