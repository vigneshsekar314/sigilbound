# Sigilbound — roadmap & mechanics draft

Goal: an original slot-based mage duel with the same tense, tactical feel as the classic Astral-style games, grown into a ~80-hour single-player campaign. This file is the working draft. `DESIGN.md` describes what is in the game today.

Status tags: **[decided]**, **[proposed]** (needs your call), **[open]** (question to answer).

---

## 1. Design pillars
1. **Every turn has a real dilemma.** There should always be two good plays and no single obvious best one.
2. **Position matters as much as cards.** With 6 slots, where you play is a decision, not a formality.
3. **Build-up vs pressure.** Investing in mana growth, board or cards must always compete with dealing damage now.
4. **Readable depth.** Rules are simple and the depth comes from how they combine. The AI's intentions should be readable from the board.
5. **Controlled randomness.** Luck shapes a duel but never decides it alone.

---

## 2. Core rules draft

### 2.1 Board — 6 slots **[decided]**
- Each side has 6 slots facing each other. Units strike the slot straight across, and hit the mage if that slot is empty.
- **[proposed] Slot geometry matters:**
  - *Neighbours*: auras and splash effects use the slots on either side (the edge slots have only one neighbour).
  - *Strike patterns* that break the straight-across rule: Cleave (across + the slots beside it), Lance (hits the mage even through a blocker, for half damage), Volley (hits a random enemy unit), Diagonal (hits the slot across-left or across-right).
  - *Slot terrain* (campaign only): a battle can mark some slots, e.g. a Ley Line (+1 element growth while you hold it), Ruins (a unit there gains Ward), Bog (units there cannot move).
  - *Movement*: a few cards and keywords push, pull or swap units between slots.

### 2.2 Mana — one shared pool **[decided]**
- **One mana pool** pays for every card, whatever its element. Separate pools per element were dropped: the stranding and splitting rules made some elements unplayable.
- **Growth model (c):**
  - The pool's maximum grows **+1 automatically** every turn (as today).
  - **Attune**: once per turn, sacrifice a card from your hand for **+1 permanent income** and +1 power in its element. This replaces today's Channel, which gave only a one-turn boost.
- **Fallback to (b)**, where income grows only by sacrificing (Astral Power style): switch if playtests show Attune has no real merit. Rough test: if AI and player attune on fewer than ~1 in 5 turns, or always, the choice isn't interesting.
- **Element power** (kept from today; this is how an element rewards focus):
  - An element's power = your units of that element on the board + cards of that element you've attuned.
  - Cards of that element scale with it, or need a minimum ("Needs Ember power 3").
  - The mana is shared, but a focused deck still hits harder.
- **Discounts:** some cards and elements reduce costs (e.g. "your Gale spells cost 1 less").
  - **No card can cost less than 1.**
  - Discounts stack to at most −2.
- **Mana cap: 15** [decided].
- **Starting life: 40** [decided]. Both numbers get re-checked during element balancing.

### 2.3 Cards in hand — deck and draw **[decided]**
- **Starting hand:** random. You can **redraw it once** before turn 1.
- **Draw:** 1 card at the start of each of your turns.
- **Hand limit:** 8 cards. A card drawn into a full hand is burned.
- **Empty deck:** rising fatigue damage.
- **Card-flow effects:**
  - Draws from abilities (summon, activated, each turn) are fine.
  - Effects that **duplicate a card** (draw or create a copy of the same card) are **rare** in the collection.
  - **Each draw effect triggers at most once per turn per card**, to prevent loops.

### 2.3b Deck building **[decided]**
- **Size:** 20–40 cards.
  - Small decks are consistent; large decks give breadth (more different answers, each rarer).
  - **No reward for bigger decks [decided].** The player should discover for themselves that smaller decks are more predictable.
  - With 40 life, long control duels can run a 20-card deck into fatigue, which is the natural reason a bigger deck might sometimes be worth it.
- **Copies:** up to 3 of each card.
- **Point budget with a mild element multiplier**, now the main thing holding back wide decks:
  - The deck must fit a point budget (e.g. 100, rising as your mage levels).
  - Card points are multiplied by how many elements the deck uses: **×1.0** for 1 element, **×1.15** for 2, **×1.35** for 3. To be tuned.
- **Combining elements is encouraged.** Multi-element decks give unique styles (e.g. Ember + Gale = hit-and-run), and the multiplier only stops them being always correct.
- **At most 3 elements in one deck** [decided].
- **[proposed, deferred to campaign rewards] Purity cards:** a few top cards per element, single-element decks only.

### 2.4 Elements — play styles **[decided; small changes later are fine]**

**Chosen styles**
| Element | Main styles | Minor style |
|---|---|---|
| Ember | E1 Reckless destruction, E2 Burn over time | E4 Anti-ramp (attunement trade) |
| Gale | G1 Hand control, G2 Retreat and replay | G3 Repositioning |
| Tide | T2 Attrition (poison), Mirror (reflect damage back to its source) | Ebb and flow (cards that change effect on alternate turns) |
| Stone | S1 Walls, S4 Ramp | S2 Growth |
| Frost (new) | Freeze, Shatter (bonus damage or destroy against frozen units) | Slow (enemy cards cost +1 next turn) |
| Storm (new) | Chain damage (jumps between slots), Randomness (random targets, random effects) | Overload (pay double for a stronger version) |

- Tide gives up Freeze to Frost, and gives up multi-slot spread so it doesn't overlap Storm's chain damage.
- Verdant is not an element. It becomes a creature species (§2.4b).
- Natural rivalry: Stone builds attunement up (S4) and Ember tears it down (E4).

**Attunement trade card design [decided]**
- Costs **2 mana**. Normal copy limit.
- Effect: both players lose 1 attunement, **and** the card does something else (e.g. deal 2 damage to a unit), so it isn't a pure loss of a card.
- You must have at least 1 attunement to cast it.
- Tune after playtesting.

---
Candidate list (kept for reference):
An element is a **style of play**, not just a matchup edge. The element wheel (+1 damage against the element you beat) stays as a minor bonus.

How to pick:
- Each element gets **2 main styles + 1 minor style**.
- No two elements share a main style.
- Element styles must not take over a school's job. For example, sacrifice belongs to Shadow, shields to Holy, tokens to Summoning.

**Ember (fire)**
| # | Style | Example mechanics |
|---|---|---|
| E1 | Reckless destruction | Big damage paid with your own life, units or attunement |
| E2 | Burn over time | *Scorch*: a burning unit takes damage every turn, and the damage rises |
| E3 | Kamikaze tempo | Swift units that explode or die after striking |
| E4 | Anti-ramp | *Attunement trade*: you and the enemy each lose 1 attunement |
| E5 | Escalation | Spells that grow each time you cast another Ember card this duel |

**Gale (wind)**
| # | Style | Example mechanics |
|---|---|---|
| G1 | Hand control | Extra draws, swap hand ↔ deck, look at the top cards and choose the next draw |
| G2 | Retreat and replay | Withdraw your own units to replay them; summon effects capped once per turn |
| G3 | Repositioning | Move or swap your units between slots; push enemy units to another slot |
| G4 | Evasion | Soar; dodge the first hit; units that can't be targeted until they strike |
| G5 | Haste | Swift, extra strikes, double strike |

**Tide (water)**
| # | Style | Example mechanics |
|---|---|---|
| T1 | Spread | Hits across several slots (waves, splash) |
| T2 | Attrition | *Poison* stacks that deal damage every turn until cleansed |
| T3 | Lockdown | Freeze, stop a unit striking, lock an enemy card in hand |
| T4 | Flow and healing | Heal mage and units, remove poison and burns |
| T5 | Erosion | Permanently lower enemy attack or max life |

**Stone (earth)**
| # | Style | Example mechanics |
|---|---|---|
| S1 | Walls | Ward, Provoke (enemies must strike it) |
| S2 | Growth | Units gain stats every turn they survive |
| S3 | Endurance | Regen, armour (reduce each hit by N) |
| S4 | Ramp | Extra attunement and income: the long-game style Ember's E4 counters |
| S5 | Retaliation | Thorns: damage back to whoever strikes it |

**Candidates for elements 5 and 6 (pick 2)**
| Element | Style | Overlap risk |
|---|---|---|
| Verdant (nature) | Small units in numbers; buffs to the units beside them | Summoning school (tokens) |
| Storm (lightning) | Randomness, damage that jumps between slots, Overload | Tide T1 if Tide takes Spread |
| Frost | Freeze, then *shatter* frozen units | Tide T3 if Tide keeps Freeze |
| Metal | Armour, constructs, equipping cards onto units | Artifice school |
| Aether (void) | Copy, transform, swap stats, mana tricks | None; hardest to balance |
| Light | Reveal hidden cards, purge effects, blind | Holy school |

**Attunement** must be visible on the board for both players.

### 2.4b Creature species **[decided]**
Units also have a **species**, separate from their element. Each species has its own combos and advantages.

**Framework [decided]**
- Each species spans **2–3 elements**, so building around a species pulls you into a particular element combination.
- **Species bonuses:** adjacency and count are the **main** kinds; triggers are secondary flavour.
  - *Adjacency*: bonus when beside a unit of the same species. Uses the 6 slots and makes positioning matter.
  - *Count*: bonus per unit of that species on your board. **Always capped** (e.g. up to +3) so stacking one species never runs away.
  - *Trigger*: something happens when one of that species is summoned, dies or strikes.
- **Unaligned units:** elementals and similar units have no species, so you can play them in any deck.
- **One signature keyword per species**, so a species is easy to read on the board.
- **Campaign tie-in:** species double as factions, with regions, rivals and story built around them.
- **Counters:** a few cards punish heavy species stacking, e.g. "deal 1 damage to each unit that shares a species with another".

**Species list [decided]**
| Species | Elements | Signature | Style |
|---|---|---|---|
| Dwarfs | Stone + Ember | *Shieldwall*: +1 armour for each dwarf beside it | Slow, tough, attunement-rich. Dwarfs gain power when you Attune |
| Elves | Gale + Tide | *Volley*: deals damage to a chosen enemy unit instead of straight across | Precision, card flow; stronger with more cards in hand |
| Ogres | Ember + Frost | *Hunger*: grows +1/+1 whenever any unit dies | Few, huge, expensive; ogres in hand cost 1 less for each ogre that died |
| Orcs | Ember + Storm | *Warband*: +1 attack for each other orc striking this turn (cap +3) | Aggressive swarm; stronger when your mage is hurt |
| Verdant (sylvan, plants) | Stone + Tide | *Seed*: on death, plants a 1/1 sapling in its slot | Growth, Regen, sticky boards |
| Tidefolk (merfolk) | Tide + Frost + Storm | *Current*: changes effect on alternate turns (ebb and flow) | Tempo, tricky, poison |
| Spirits | Gale + Storm | *Echo*: returns to hand the first time it dies | Cheap, flighty, retreat-and-replay |
| Drakes | Ember + Gale + Storm | *Hoard*: costs 1 less for each other drake in hand | Few, powerful finishers, Soar |
| Beasts (replaces the Beast school) | Gale + Stone + Frost | *Pack*: +1 attack when beside another beast | Midrange, positional |

Element coverage: each element appears in 3–4 species.

**Launch set: 5 species.** The rest unlock as the player explores the campaign.
- **Launch set [decided]:** Dwarfs, Elves, Orcs, Beasts, Tidefolk. This covers every element exactly twice and mixes bonus kinds (adjacency: Dwarfs, Beasts; count: Orcs, Elves; trigger flavour: Tidefolk).
- **Unlocked later:** Ogres, Verdant, Spirits, Drakes.
- **Elves' Volley is the only species ability that breaks the straight-across rule.** Lanes stay the core of the board.

### 2.5 Specialised schools — each has its own rule **[decided]**
A mage picks **one** school. School cards don't just use shared mana. Each school has **its own charge meter or its own casting rule**, so each school plays differently.

| School | Resource / casting rule | Theme |
|---|---|---|
| Summoning | **Charge** +1 whenever any unit enters play. School cards cost charge only. | Conjured tokens, copying units |
| Shadow | **Pay life instead of mana.** No charge meter. | Curses, sacrifice, life-drain, raising the dead |
| Holy | **Charge** +1 for each point you heal or each hit you prevent; cards cost charge. (A free, conditional version was dropped: free cards can chain into one huge turn.) | Shields, resurrection |
| Chrono | **Banked mana**: unspent mana at the end of the turn becomes charge (up to 6; built in Cycle 9). | Delayed spells, rewind a unit, a very costly extra turn |
| Artifice | **Build over turns**: cards enter as blueprints and complete after N turns. Spending mana speeds them up (2 mana a turn; built in Cycle 9). | Constructs that upgrade, trinkets with charges |

**First set [decided]: Summoning, Shadow, Holy.** Chrono and Artifice unlock later in the campaign.

### 2.6 Unit design vocabulary **[proposed]**
Each unit is built from a small set of trigger types:
- **Summon:** when played.
- **Each turn:** at the start or end of your turn.
- **Aura:** while it lives (neighbours, all allies, spell power, cost reduction).
- **Death:** when it dies.
- **Reaction:** when hit, when an enemy casts a spell, when a neighbour dies.
- **Activated:** pay mana to use, once per turn.

Keywords: keep Swift, Soar, Ward, Regen and Pierce, and add Cleave, Lance, Lifesteal, Shield (blocks the first hit), Stealth (cannot be targeted until it strikes), Provoke (adjacent enemy strikes must target it) and Echo (returns to hand once on death).

### 2.7 Pacing and excitement levers **[proposed]**
- **Big spells at the top end**: 12–15 cost cards that change the game, so saving mana pays off visibly.
- **Comebacks**: when a mage falls below 10 life, their school pool gains +1 per turn. It's a small boost, not enough to flip a duel.
- **Telegraphed threats**: bosses show their next big spell a turn ahead, so you get a planning puzzle instead of a surprise.
- **Duel length target**: 10–16 turns, 8–15 minutes (longer now with 40 life and a mana cap of 15).

---

## 3. Campaign structure (~80 hours) **[proposed]**
Hours budget (rough):

| Part | Content | Hours |
|---|---|---|
| Main campaign | 6 regions (one per element), each with ~10 duels, 1 mini-boss and 1 boss | ~35 |
| School trials | 6 short arcs that unlock and teach each school | ~8 |
| Side content | Puzzle duels ("win this turn"), bounty rivals, optional duels with special rules | ~15 |
| Tournaments / league | Seasonal ladder with ranks and rewards | ~10 |
| Endgame | Archon tower (climb with modifiers), New Game+ with harder AI and modifiers | ~12 |

Progression systems:
- **Mage creation and levels**: a portrait, affinities (+growth or + starting mana in chosen elements), and a level-up choice from 3 offered perks.
- **Spell learning**: gold earned from duels and a shop for each region; rare cards are won from bosses; scrolls are found on the map.
- **Relics**: passive items, and you equip 2 (e.g. "Your first Ember spell each duel costs 2 less").
- **Map**: a 2D explorable world (see §3b), replacing the earlier idea of a node map.
- **Difficulty**: AI skill and lookahead per tier, plus optional handicaps for extra rewards.

---

## 3b. Long-term vision: a 2D exploration RPG **[decided direction, later phase]**
The campaign becomes a top-down 2D RPG in the spirit of classic handheld monster-collecting RPGs. It will have its own original world, art and story. Duels are its battles.

- **Overworld**: tile-based towns, routes and dungeons, explored on foot. Each region leans on one element.
- **NPCs**: townsfolk with dialogue and hints; rival mages who challenge you on sight, the way trainers do; gym-like masters who guard each region.
- **Shops**: buy cards, packs and relics with gold won in duels. Each town's shop stocks its region's elements and species.
- **Quests**: fetch, defeat-a-rival and puzzle-duel quests that reward rare cards, gold and story.
- **Areas that open up**: new regions unlock through story progress or abilities (e.g. a Frost charm to cross a frozen lake).
- **Progression**: mage level, a growing card collection, the deck-point budget and new species and schools are all earned by exploring.

**What this means for the code now:**
- **The duel must be callable as a self-contained screen.** Input: a duel setup (both decks, life, rival AI, rule modifiers, terrain). Output: a result (win or lose, turns, rewards). Today's ladder and tournament will become two callers of it, and the overworld a third.
- **Card content stays data-driven** (`js/data/`), so shops and quests can reference cards by id.
- The overworld gets its own folder later (`js/world/`), with no changes to the rules.

**Order:** core mechanics first (§4 iteration blocks 1–4). The overworld, story and quests come after the duel is fun on its own.

## 4. Backlog
Refine one at a time, then implement in iterations. ✅ done · 🔨 in progress · 📝 refining · ⬜ not started.

| # | Item | Notes | Status |
|---|---|---|---|
| 1 | Shared mana pool, growth model (c), element power, discount floor | §2.2 — decided | 📝 |
| 2 | Attune: permanent +1 income and power, attunement visible on the board | §2.2 — decided | 📝 |
| 3 | Deck rules: redraw starting hand, draw 1, 20–40 cards, 3 copies, mild multiplier, draw-effect cap | §2.3 and §2.3b — decided | 📝 |
| 4 | Aura units | §2.6 | ⬜ |
| 5 | Each-turn effects | §2.6 | ⬜ |
| 6 | Death and reaction triggers | §2.6 | ⬜ |
| 7 | Activated abilities | §2.6 | ⬜ |
| 8 | 6 slots and strike patterns | §2.1 | ⬜ |
| 9 | Mage creation and leveling | §3 — first slice done (Cycle 6) | 🔨 |
| 10 | Spell learning / shop / rewards | §3 — grant and purchase rules done (Cycle 6) | 🔨 |
| 11 | Specialised schools | §2.5 — Summoning, Shadow, Holy (Cycle 5); Chrono and Artifice via their trials (Cycle 9) | 🔨 |
| 12 | 2D overworld: tile maps, movement, regions | §3b — Phaser region 1 (Cycle 7) | 🔨 |
| 13 | Hotseat 2-player | Two players on one screen (Cycle 10) | ✅ |
| 14 | Card library / bestiary | All cards seen, including locked ones (Cycle 10) | ✅ |
| 15 | Duel stats and match history | Cycle 10 | ✅ |
| 16 | Elements 5 and 6 (Frost, Storm) | §2.4; merged into #21 | ✅ |
| 23 | NPCs and dialogue; rivals who challenge you on sight | §3b — done for region 1 (Cycle 7) | 🔨 |
| 24 | Shops and card purchases (gold economy) | §3b — town trader (Cycles 6–7) | 🔨 |
| 25 | Quests | §3b — first quest, the Dimmed Sigil (Cycle 7) | 🔨 |
| 26 | Story and region progression | §3b — region 1 (Cycle 7); all 6 regions and the finale, playable end to end (Cycle 9) | 🔨 |
| 27 | Duel as a self-contained screen (setup in, result out) | §3b — used by 6 modes | ✅ |
| 22 | Creature species: 5 at launch, more unlocked through the campaign | §2.4b — launch 5 (Cycle 5); all 4 late species (Ogres, Spirits, Verdant, Drakes) in regions 2–5 (Cycle 9) | 🔨 |
| 21 | Rework the 4 existing elements to their chosen styles; add Frost and Storm | §2.4 — done in Cycle 4; Gale and Frost tuning open | ✅ |
| 17 | Relics | §3 — inventory, 2 slots, 6 relics (Cycle 6) | 🔨 |
| 18 | Puzzle duels | §3 — 3 puzzles, win-this-turn objective, solver-verified (Cycle 8) | 🔨 |
| 19 | Slot terrain | §2.1 — Ley Line, Ruins, Bog (Cycle 8) | 🔨 |
| 20 | Telegraphed boss spells and boss phases | §2.7 — Morrow boss script (Cycle 8) | 🔨 |

**Suggested iteration order:**
1. **Foundation**: #8 6 slots, #1 shared mana, #3 deck rules, #2 Attune, #27 duel setup and result, #21 element play styles. This reworks the core loop.
2. **Card depth**: #4, #5, #6, #7 trigger types and new keywords, then re-tune the existing cards.
3. **Breadth**: #22 the 5 launch species, #11 the first schools (Summoning, Shadow, Holy).
4. **Meta**: #9 mage, #10 learning, #17 relics.
5. **World (long-term)**: #12 overworld, #23 NPCs, #24 shops, #25 quests, #26 story, then #20 bosses, #18 puzzles, #19 terrain.
6. **Extras**: #14, #15, #13, the remaining schools, then regions 2–6.

---

## 5. Tech stack and code structure **[decided]**
**Stack:** TypeScript + Vite + React (+ `motion` for animation), tested with Vitest. Later the 2D overworld uses Phaser inside the same app. A Godot port is a far-future option, not planned.

**Playable anywhere:** `npm run build` produces one self-contained HTML file (all JS and CSS inlined) and copies it to the repo-root `index.html`. It plays from disk in any browser, from any static host, and in Game Vibes, which passes the theme in `#palette=`. A plain browser uses the default palette. `npm run dev` is for development.

**Layout and ownership:** see `src/README.md`. In short:
- `src/platform/`: host integration (palette, storage, seeded rng, sound, leave).
- `src/engine/`: pure rules and AI, no DOM. `types.ts` is the shared contract.
- `src/data/`: cards, rivals and elements as static data. Card behaviour is in `src/engine/effects.ts`.
- `src/decks/`: deck rules, points and storage.
- `src/app/`, `src/ui/`, `src/modes/`: the React app, screens and modes. `src/ui/deckbuilder/` is the deck builder.
- `legacy/`: the old vanilla-JS game, kept as a reference until the port is verified, then removed.

**Conventions:**
- The duel is a self-contained screen: `DuelSetup` in, `DuelResult` out. The ladder, the tournament and later the overworld are its callers.
- Duel state is plain JSON. The engine never mutates its input and returns per-event snapshots for animation. All duel randomness comes from the state's seed, so duels replay exactly.
- A new responsibility gets a new focused file.

## 6. Open questions
None right now. New questions get added as backlog items are refined.
