// THE CONTRACT. Shared types for the rules engine, the UI and the deck system.
// Owned by the orchestrator: change only by agreement (see ROADMAP.md §5 and src/README.md).
//
// Design rules:
// - DuelState is a plain, JSON-serialisable object (saveable, cloneable, replayable). No functions,
//   no class instances, no Maps/Sets.
// - The engine never mutates the state passed in: applyAction returns a new state.
// - All randomness inside a duel comes from DuelState.rngState, so a duel replays exactly.

export type Element = 'ember' | 'tide' | 'gale' | 'stone' | 'frost' | 'storm';
export type Keyword =
  | 'swift' | 'soar' | 'ward' | 'regen' | 'pierce' | 'reflect' | 'hunger' | 'echo' | 'seed' | 'hoard'
  // species signatures (one per species)
  | 'shieldwall' | 'volley' | 'warband' | 'pack' | 'current';
/** Creature species (ROADMAP §2.4b). Units without one are unaligned and fit any deck. */
export type Species = 'dwarf' | 'elf' | 'orc' | 'beast' | 'tidefolk' | 'ogre' | 'spirit' | 'verdant' | 'drake';
/** Specialised schools (ROADMAP §2.5). A mage has at most one; its school cards use the school's resource. */
export type School = 'summoning' | 'shadow' | 'holy' | 'chrono' | 'artifice';
export type CardType = 'unit' | 'spell';
export type Rarity = 'core' | 'extra' | 'rare' | 'token';   // tokens are only made by effects, never in decks
export type CardId = string;

/** 'p' is the player (bottom), 'e' the rival (top). */
export type SideId = 'p' | 'e';

/** What a card asks the player to pick when played. */
export type TargetKind =
  | 'slot'        // a unit: one of your empty slots
  | 'enemyUnit'   // an enemy unit
  | 'frozenUnit'  // a frozen enemy unit
  | 'ownUnit'     // one of your units
  | 'any'         // an enemy unit or the enemy mage
  | 'move'        // one of your units, then an empty slot of yours to move it to
  | 'none';       // no target

/** Static card data. Behaviour (summon/cast effects) lives in the engine, keyed by id. */
export interface CardDef {
  id: CardId;
  el: Element;
  name: string;
  cost: number;
  type: CardType;
  target: TargetKind;
  kw: Keyword[];
  atk?: number;            // units only
  hp?: number;             // units only
  /** Rules text. "{dmg}" is replaced with scale.base + the caster's element power. */
  text: string;
  scale?: { base: number };
  rarity: Rarity;
  species?: Species;       // units only
  /** School card: costs charge (Summoning, Holy) or life (Shadow) instead of mana; `el` is only its colour and wheel side. */
  school?: School;
  /** Campaign-only: where it is unlocked. Not in the ladder collection or in catalog rivals' decks. */
  campaign?: string;
  /** Artifice: enters as a blueprint that completes after this many of its owner's turn starts. */
  build?: number;
}

export interface Unit {
  uid: number;             // unique within a duel, stable while the unit lives (for animation keys)
  id: CardId;
  el: Element;
  atk: number;
  hp: number;
  maxHp: number;
  kw: Keyword[];
  sick: boolean;           // summoned this turn: can't strike unless Swift
  frozen: number;          // > 0: skips its next strike
  slow?: number;           // > 0: its next strike deals this much less (then clears)
  poison?: number;         // > 0: takes this much damage at the start of its owner's turn (Tide; stacks, max 5)
  scorch?: number;         // > 0: takes this much at the start of its owner's turn, then it rises by 1 (Ember; max 5)
  aim?: number;            // Volley: the enemy slot it strikes (kept until changed; falls back to straight across)
  shield?: boolean;        // Holy: the next damage to it is prevented entirely
  build?: number;          // Artifice: > 0 while a blueprint (can't strike); counts down at its owner's turn start
}

export type Target =
  | { kind: 'slot'; side: SideId; slot: number }
  | { kind: 'mage'; side: SideId }
  | { kind: 'move'; side: SideId; from: number; slot: number };

export interface SideState {
  life: number;
  maxLife: number;
  mana: number;            // spendable this turn
  maxMana: number;         // refilled to this each turn; +1 per turn automatically, +1 per Attune; capped
  deck: CardId[];          // top of deck = last element
  hand: CardId[];
  slots: (Unit | null)[];  // length = rules.slots, index 0 = leftmost
  attune: Record<Element, number>;  // cards attuned per element (permanent; feeds element power)
  attunedThisTurn: boolean;
  fatigue: number;         // last fatigue damage taken (grows by 1 per empty draw)
  firstUnitPlayed: boolean;  // for modifiers like "first unit each turn gains Swift"
  overload: number;          // mana the next own turn starts without (Storm), then clears
  discount: number;          // cost discount from effects, this turn only (capped by rules.maxDiscount)
  drawn: CardId[];           // cards whose draw effect already triggered this turn (once per turn per card id)
  school?: School;           // the mage's school (from the setup, else from the deck's school cards)
  charge: number;            // Summoning / Holy charge (0..10)
  fallen: CardId[];          // units that died on this side, oldest first (last 10), for Resurrection
}

/** Tunable rule numbers. Defaults live in engine/config.ts; a DuelSetup may override some. */
export interface RuleConfig {
  slots: number;               // 6
  startingLife: number;        // 40
  manaCap: number;             // 15
  manaGrowthPerTurn: number;   // 1
  handMax: number;             // 8
  startHandFirst: number;      // cards for the side that moves first
  startHandSecond: number;
  drawsPerTurn: number;        // 1
  attunesPerTurn: number;      // 1
  attuneImmediateMana: number; // mana gained at once when attuning (on top of +1 max mana)
  elementBeatBonus: number;    // +damage when striking a unit of the element you beat
  costFloor: number;           // 1: discounts never take a card below this (cards already cheaper keep their cost)
  maxDiscount: number;         // 2: total discount from all sources in one turn
}

/** Rival quirks (the legacy "traits"), as data the engine applies. All optional. */
export interface SideModifiers {
  startingMaxMana?: number;                       // eager: starts a mana ahead
  startingUnits?: { slot: number; card: CardId }[]; // patient, sure-footed (start ready, not sick)
  extraStartingCards?: number;                    // foresight
  startingAttune?: Partial<Record<Element, number>>; // volatile
  lifePerTurn?: number;                           // serene: heal at the start of each own turn
  extraDrawsPerTurn?: number;                     // ancient
  firstUnitEachTurnSwift?: boolean;               // showboat
  unitBonusHp?: number;                           // stubborn
}

export interface AiProfile {
  /** 0..1. Below 1 the AI sometimes takes its second-best move. */
  skill: number;
  /** Personality weights for the position score. */
  weights: { face: number; life: number; board: number; hand: number };
}

export interface DuelistSetup {
  name: string;
  deck: CardId[];              // the full deck list (engine shuffles it with the duel rng)
  life?: number;               // default rules.startingLife
  modifiers?: SideModifiers;
  school?: School;             // default: the school of the deck's school cards, if any
}

/** Slot terrain (campaign only). It marks a lane: both sides' slots at that index. */
export type Terrain = 'ley' | 'ruins' | 'bog';

/** A boss spell, announced a turn ahead (telegraphed) and cast at the start of the boss's next turn. */
export type BossSpell = 'tidalCrash' | 'undertow' | 'stillPrayer' | 'emberRain' | 'devour' | 'squall' | 'drown' | 'entangle' | 'overgrow' | 'stormbreath' | 'rally';
export interface Telegraph { spell: BossSpell; lane: number | null }
export interface BossState {
  id: string;
  phase: number;              // 0-based index into the boss's phases
  intent: Telegraph | null;   // the announced spell, if any
  cast: number;               // spells announced so far (picks the next one from the phase's rotation)
}

/** A puzzle's goal. winThisTurn: the duel is lost the moment the player's turn ends with the rival alive. */
export interface Objective { kind: 'winThisTurn' }

/** Everything needed to start a duel. Ladder, tournament and (later) the overworld build these. */
export interface DuelSetup {
  seed: number;
  player: DuelistSetup;
  rival: DuelistSetup & { id: string; short: string; ai: AiProfile; boss?: string };
  rules?: Partial<RuleConfig>;
  /** One entry per slot index (null = plain). */
  terrain?: (Terrain | null)[];
  /** Two people on one device: the rival side is a person too (its own opening-hand choice, no AI). */
  hotseat?: boolean;
  /** Free-form tag for the caller (e.g. 'ladder', 'tournament'); the engine ignores it. */
  context?: string;
}

export type DuelPhase = 'mulligan' | 'main' | 'over';

export interface DuelState {
  v: 2;
  rules: RuleConfig;
  rngState: number;
  phase: DuelPhase;
  turn: SideId;
  round: number;               // increases when the player's turn starts
  nextUid: number;
  p: SideState;
  e: SideState;
  names: Record<SideId, string>;        // display names ('You', rival short name)
  rivalId: string;
  ai: AiProfile;
  modifiers: Record<SideId, SideModifiers>;
  mulligan: Record<SideId, boolean>;    // true once that side has kept or redrawn
  winner: SideId | 'draw' | null;
  log: string[];                         // last ~40 lines, newest last
  context?: string;
  terrain?: (Terrain | null)[];          // per lane; never changes during a duel
  boss?: BossState;                      // the rival is a boss
  objective?: Objective;                 // a puzzle duel
  hotseat?: boolean;                     // both sides are people; names.p is the first player's name
}

export type Action =
  | { type: 'mulligan'; redraw: boolean }                     // phase 'mulligan' only, player side
  | { type: 'play'; handIndex: number; target: Target | null }
  | { type: 'attune'; handIndex: number }
  | { type: 'aim'; slot: number; target: number }               // point an own Volley unit at an enemy slot (free)
  | { type: 'hasten'; slot: number }                             // Artifice: pay HASTEN_COST mana to build an own blueprint 1 turn faster
  | { type: 'endTurn' };

/** One visible thing that happened, for animation, sound and log. */
export type DuelEvent =
  | { type: 'turnStart'; side: SideId; round: number }
  | { type: 'complete'; side: SideId; slot: number; cardId: CardId }   // an Artifice blueprint finished
  | { type: 'draw'; side: SideId; cardId: CardId }
  | { type: 'burn'; side: SideId; cardId: CardId }          // drawn into a full hand
  | { type: 'fatigue'; side: SideId; amount: number }
  | { type: 'mulligan'; side: SideId; redraw: boolean }
  | { type: 'play'; side: SideId; cardId: CardId }
  | { type: 'attune'; side: SideId; cardId: CardId; element: Element }
  | { type: 'summon'; side: SideId; slot: number; uid: number }
  | { type: 'attack'; side: SideId; slot: number; target: { side: SideId; slot: number } | { side: SideId; mage: true } }
  | { type: 'damage'; side: SideId; slot: number; amount: number }
  | { type: 'damageMage'; side: SideId; amount: number }
  | { type: 'heal'; side: SideId; slot: number; amount: number }
  | { type: 'healMage'; side: SideId; amount: number }
  | { type: 'die'; side: SideId; slot: number; cardId: CardId }
  | { type: 'freeze'; side: SideId; slot: number }
  | { type: 'thaw'; side: SideId; slot: number }
  | { type: 'withdraw'; side: SideId; slot: number; cardId: CardId }
  | { type: 'move'; side: SideId; from: number; slot: number }
  | { type: 'status'; side: SideId; slot: number; status: 'poison' | 'scorch' | 'cleanse'; amount: number }
  | { type: 'attuneChange'; side: SideId; element: Element; amount: number }   // +1 Stone ramp, -1 Ember trade
  | { type: 'charge'; side: SideId; amount: number }                         // Summoning / Holy charge gained (+) or spent (-)
  | { type: 'shield'; side: SideId; slot: number; up: boolean }
  | { type: 'telegraph'; side: SideId; intent: Telegraph }                  // a boss announces next turn's spell
  | { type: 'bossSpell'; side: SideId; intent: Telegraph }                  // ...and casts it
  | { type: 'bossPhase'; side: SideId; phase: number }
  | { type: 'duelEnd'; winner: SideId | 'draw' };

/** The state right after each event, so the UI can animate step by step. */
export interface DuelStep { event: DuelEvent; state: DuelState }

export interface ActionResult {
  state: DuelState;          // final state (same as the last step's state, or the input if no steps)
  steps: DuelStep[];
}

export interface DuelResult {
  winner: 'player' | 'rival' | 'draw';
  rounds: number;
  playerLife: number;
  rivalLife: number;
  rivalId: string;
}
