# Sigilbound cycle specs

[DESIGN.md](DESIGN.md) records the legacy game. [ROADMAP.md](ROADMAP.md) defines the new rules and campaign direction. These specs break the remaining work into playable milestones. Resolve each listed design decision before implementing the affected mechanic. Use the roadmap item numbers to track completion against its [backlog](ROADMAP.md#4-backlog).

## Starting point before Cycle 1

- The TypeScript engine and AI already supported six lanes, 40 default life, shared mana growth, Attune, a one-time redraw, hand overflow, and fatigue. The engine accepted a `DuelSetup` and produced a `DuelResult`. [Engine API](src/engine/index.ts)
- Deck validation, points, starter and rival decks, eight named slots, and legacy deck migration were already in place. The React entry point was a card gallery. [Deck API](src/decks/index.ts)
- The current catalog has four elements and nine rivals. Use stable catalog IDs for decks and progress when carrying content forward. [Elements](src/data/elements.ts) · [Rivals](src/data/rivals.ts)

Across cycles, keep the rules independent of React and the DOM, duel state JSON-serializable, and randomness inside each duel seeded. Run the relevant Vitest suites and type check when implementing each cycle. Verify the single-file build when changing the entry point, host integration, or asset loading. [Source conventions](src/README.md)

## Cycle 1 · Playable Duel and Ladder

Roadmap items #1, #2, #3, #8, and #27 at the player-facing integration level.

- Replace the gallery with rival selection, deck selection, the existing deck builder, the duel screen, and a result screen. Use the current rival catalog for ladder order, decks, traits, dialogue, and rare rewards.
- Validate the active deck before starting a match. Show validation errors and give the player a path back to an editable deck. Load and save the eight-slot deck store through the existing API.
- Implement the duel screen around `DuelSetup` and `DuelResult`. Show six facing slots, mage life, mana, hand and deck counts, and both sides’ per-element Attunement and power. Support keep or redraw, card and target selection, Attune, and End Turn with pointer and keyboard controls.
- Use engine events and snapshots for combat feedback and AI turns. Keep the rival’s hand hidden and prevent input during AI turns and pending resolution. Apply ladder unlocks and rare rewards in the ladder caller after a win.
- Map legacy ladder progress to stable rival IDs. Decide how to handle incompatible in-progress legacy duels before releasing the port.

**Acceptance criteria**

- [x] A fresh player can choose a legal deck, complete a duel from opening hand to result, and return to the ladder. The result flow handles a win, loss, and draw.
- [x] The first win unlocks the next rival and makes the earned rare visible in the builder. Reloading preserves progress and deck edits. Replaying a victory does not duplicate its reward.
- [x] The same setup and actions produce the same duel result. The built entry point supports the duel flow from disk and uses the host palette when launched with `#palette=`.

Open [index.html](index.html) in a browser, or use `npm run dev` during development. Choose a saved deck and start a duel against Pip. Run `npm test` for the automated suite and `npm run build` to regenerate the standalone HTML.

Legacy ladder clears and saved decks carry over. Legacy mid-duel saves stay in their original format. Duels in the React build start fresh after a reload.

## Cycle 2 · Tournament and Port Verification

Depends on the reusable duel screen from Cycle 1. Preserve the documented round-robin format. [Legacy mode](DESIGN.md#game-modes)

- Schedule five rounds for the player and five distinct rivals, with every pair meeting once. Include the Hollow Archon in the eligible pool after the player beats them in the ladder.
- Call the shared duel screen with 30 starting life per side and rival traits disabled. Simulate the other two matches each round and score wins as three points, draws as one, and losses as zero. Rank by points, wins, then life margin.
- Show the next opponent, standings, round results, and champion. Allow deck changes between rounds and persist the run between completed rounds. Decide how older tournament saves carry forward before retiring the legacy build.
- Verify the ladder, deck builder, tournament, and save behavior from the self-contained HTML build in a plain browser and Game Vibes. Retire the legacy game after the port passes those checks.

**Acceptance criteria**

- [x] A complete run records 15 distinct matches. Reloading between rounds resumes the same bracket without scoring a round twice.
- [x] Tournament duels leave ladder unlocks and rare rewards untouched. Changing decks between rounds affects the next duel while preserving past results.
- [ ] The single-file release passes both playthroughs and the agreed legacy save checks before removal of the old entry point.

## Cycle 3 · Card Effects and Rule Completion

Roadmap items #1, #2, #3, #4–#8. Add the rules needed by the element and species sets.

- Implement the ordinary mana cost floor of one and a maximum total discount of two. Use the same effective cost for legality, payment, AI, and display. Reprice zero-cost cards such as Kindle and verify the affected deck budgets.
- Specify and enforce the once-per-turn limit on each card’s draw effect. Define how copies, withdrawal and replay, and units re-entering play affect that limit.
- Scope the proposed card effects for this pass. Cover summon, start and end of turn, aura, death, reaction, and once-per-turn activation where needed by the next sets. Specify resolution order, how simultaneous deaths are handled, and what happens to effects whose targets disappear.
- Keep the five existing keywords and straight-across strikes as the baseline. Decide which proposed keywords and strike patterns enter this cycle. Cover edge-lane adjacency, movement, targeting, and preview behavior for the effects selected.
- Resolve whether the mana cap also limits spendable mana gained immediately. Measure Attune use in human and seeded AI playtests. Flag rates below roughly 20% or near 100% for a decision on whether to test growth through sacrifice alone. [Core rules draft](ROADMAP.md#22-mana--one-shared-pool-decided)

**Acceptance criteria**

- [x] Displayed cost, available actions, and mana payment agree for discounted cards. Existing decks can be loaded and revised after repricing.
- [x] Representative cards exercise each implemented effect. Chained effects resolve deterministically, draw effects respect the cap in replay cases, and the AI can use the new legal actions.
- [x] Record the chosen mana-cap interpretation, Attune playtest results, and any deferred effects or keywords.

### Cycle 3 decisions (implemented)

- **Cost.** `effectiveCost(state, side, id)` = base − discount, never below the floor of 1 (a card already under the floor keeps its cost). Total discount per turn is capped at 2 and wears off at the start of the owner's next turn. Legality, payment, the AI and the card face all use it. Kindle was the only 0-cost card: it now costs 1 (4 deck points, was 3), still gaining 2 mana.
- **Mana cap.** The 15-mana cap also limits *spendable* mana: Attune's immediate mana, Kindle and Mana Geode cannot lift mana above it.
- **Draw limit.** A card's draw effect triggers once per turn per side, per card id. Copies share the limit; withdrawing and replaying a unit, or a unit re-entering play, does not reset it. It resets at the start of that side's turn. Normal turn draws and fatigue are unaffected.
- **Effect triggers added:** Death, start of turn, end of turn (plus the existing Summon and Cast). Start effects run left to right after Regen and before the draw; end effects run after all strikes. Death effects queue in the order units died (spells hit your side first, left to right) and run after the current effect finishes; deaths caused by Death effects join the back of the queue. Targets are picked when an effect runs, so a vanished target is skipped. Nothing resolves once a mage has fallen. Withdrawn units do not trigger Death.
- **New cards (extra rarity, player-only for now):** Ashen Husk, Powder Keg (Death), Brine Acolyte (end of turn), Mana Geode (start of turn, ramp), Quickening (discount). Rival decks keep their legacy lists until Cycle 4.
- **Deferred:** auras, reactions, once-per-turn activations, new keywords and strike patterns (edge adjacency, movement, preview). The five keywords and straight-across strikes stay the baseline.
- **Attune playtest (AI vs AI, starter deck, seeds 1–60):** Attunes per turn: Pip 0.30/0.35, Marrow 0.22/0.28, Sable 0.32/0.39, Grudge 0.21/0.26, Archon 0.28/0.70 (player/rival). Nothing is under 20% or near 100%, though Marrow and Grudge are close to the floor; no human playtest has been run, so the sacrifice-only growth test stays open.

## Cycle 4 · Six Element Card Sets

Roadmap item #21, including #16. Depends on the effect and cost rules from Cycle 3. [Element styles](ROADMAP.md#24-elements--play-styles-decided-small-changes-later-are-fine)

- Rework Ember around reckless damage, Scorch, and anti-ramp. Add the two-mana Attunement trade, which requires the caster to have Attunement and removes one from each side while providing a second effect. Specify how the affected element is chosen, what happens when the rival has zero, and how the loss affects mana and power.
- Rework Gale around hand control, retreat and replay, and repositioning. Give Tide poison, reflection, and alternating-turn effects. Remove Tide’s freeze and multi-slot spread as Frost and Storm take on those roles.
- Give Stone walls, ramp, and growth. Add Frost with Freeze, Shatter, and Slow. Add Storm with chain damage, seeded random effects, and Overload.
- Define the six-element matchup wheel and carry the new elements through card text, filtering, deck validation, theme tokens, rival decks, and AI. Decide the initial card roster and whether the proposed mono-element Purity cards belong in it.
- Playtest mono-element and mixed decks. Recheck the 40-life baseline, 15-mana cap, and point multipliers. Use 10–16 turns and 8–15 minutes as provisional targets and record any tuning changes.

**Acceptance criteria**

- [ ] Each element has enough available cards for a legal mono-element deck and demonstrates its distinct play style in a duel. A fresh player still has a legal starter deck.
- [x] All six elements work in the builder and duel. Storm outcomes replay exactly for a fixed seed and action sequence.
- [x] Existing saved decks retain known card IDs and show any new validation errors. Playtest notes cover duel length, Attune use, deck diversity, and balance changes.

### Cycle 4 status (partial: Frost and Storm landed, the four-element rework did not)

- **Done.** Frost and Storm exist end to end: element type, icons and theme tokens (`--frost` from cyan, `--storm` from magenta), builder filters, deck validation, duel UI, AI and CLI. Each has 11 cards (7 core, 4 extra), so a mono-element deck is legal for all six elements and the starter deck is unchanged. Frost: Freeze, Slow (next strike deals 2 less), Shatter (targets frozen units only, a new `frozenUnit` target kind). Storm: seeded random bolts and chain lightning, Overload (the next own turn starts with less mana, then clears). All randomness uses the duel rng, so a seed and action list replay exactly.
- **Wheel.** Tide > Ember > Gale > Stone > Frost > Storm > Tide. The only change to an existing matchup: Stone no longer beats Tide; it beats Frost.
- **Not done (deferred):** Ember rework and the two-mana Attunement trade, Gale hand control and retreat-and-replay, Tide poison/reflection/alternating turns and removing its freeze and spread, Stone walls and ramp rework, Purity cards, and rival decks using Frost or Storm. The first criterion stays unchecked: only Frost and Storm have the new distinct styles.
- **Playtest (AI vs AI, mono-element starter decks, 50 seeds, vs Pip / vs Grudge, player win rate):** Ember 78% / 8%, Tide 70% / 2%, Gale 48% / 10%, Stone 60% / 28%, Frost 20% / 0%, Storm 58% / 2%. Average duel length is 7–12 rounds, below the 10–16 target. Attunes per turn stay between 0.18 and 0.39. Frost is clearly under-tuned, and the AI does not value Freeze or Slow in its position score, so some of that gap is the AI. No human playtest yet.
- **Existing saves.** Card IDs are stable; saved decks load unchanged. Kindle's 4-point price (was 3) can push a tightly packed saved deck over budget, which the builder reports as a validation error.

## Cycle 5 · Launch Species and Schools

Roadmap items #22 and #11. Depends on the six elements and their supporting card effects. [Species and schools](ROADMAP.md#24b-creature-species-decided)

- Add Dwarfs (Shieldwall), Elves (Volley), Orcs (Warband), Beasts (Pack), and Tidefolk (Current) with their documented element combinations. Keep unaligned units valid, cap count-based bonuses, and include cards that counter species stacking.
- Specify Elf Volley’s target-selection timing and fallback when no enemy unit is available. Use the chosen enemy target from the launch species spec. The random-target variant appears in the earlier strike-pattern proposal.
- Add one school choice per mage. Summoning gains a charge when any unit enters play. Shadow spends life. Holy gains charge for each point healed or hit prevented. Define who receives charge and when, whether a lethal Shadow payment is legal, and how school cards fit into deck construction and the point budget.
- Show school costs, charge, and species bonuses in the builder and duel where relevant. Give the AI enough information to evaluate the new costs, effects, and targets.

**Acceptance criteria**

- [ ] A representative duel exercises each species signature. Adjacency bonuses update after movement or removal, count bonuses respect their cap, and Volley has a legal resolution for each board state.
- [ ] Each first-set school can build a valid deck and play its cards. Its resource gains and spending are visible and enforced. Summoning and Holy effects terminate even when they generate charge during resolution.

## Cycle 6 · Mage Progression and Rewards

Roadmap items #9, #10, and #17. Start after the launch card systems are playable. [Campaign progression](ROADMAP.md#3-campaign-structure-80-hours-proposed)

- Define the first progression slice for the proposed campaign systems. Cover mage creation, portrait and affinity choices, experience and levels, three offered perks at level-up, and deck budgets tied to progression. Decide how the existing ladder budget bonus relates to campaign levels.
- Track learned cards and gold. Define rewards for duels, bosses, and scrolls, and implement the shared grants and purchase rules the later region shops will use. Choose starter ownership, prices, and unlock requirements for the first campaign region.
- Add a relic inventory and two equipped slots. Convert perks, affinities, and relics into explicit duel modifiers. Keep ownership and rewards in the campaign caller so other modes can choose their own progression rules.

**Acceptance criteria**

- [ ] One playable flow creates a mage, awards a duel reward and a level, applies a chosen perk, unlocks a card usable in the builder, and equips relics that affect a later duel.
- [ ] Saved progress restores levels, learned cards, gold, and loadout. A resumed or repeated result cannot double-grant a one-time reward, and a failed purchase leaves gold and ownership unchanged.

## Cycle 7 · First Playable Region

Roadmap items #12 and #23–#26. Depends on the progression slice. [Overworld direction](ROADMAP.md#3b-long-term-vision-a-2d-exploration-rpg-decided-direction-later-phase)

- Add a Phaser overworld in the existing app with a town, route, and dungeon slice. Implement tile movement, collision, interactable NPCs, sight-triggered rival challenges, and a region progression gate.
- Add a town shop that uses the existing purchase rules. Implement a quest and a short story sequence that connect exploration, encounters, and card or gold rewards.
- Pass encounters into the shared duel screen and return to the world with the correct location and quest state. Define what happens after a loss, a draw, or a reload during a transition.

**Acceptance criteria**

- [ ] A player can explore the first region, speak with NPCs, buy a card, complete a quest, fight a regional rival, and open a gated area.
- [ ] Reloading restores the correct location and quest state. A completed encounter applies its result once. The combined app still builds as a self-contained HTML file.

## Cycle 8 · Bosses, Terrain, and Puzzle Duels

Roadmap items #18–#20. Build and validate these encounters in the first region before using them across the campaign.

- Add boss phases and evaluate the proposed turn-ahead spell telegraphs. Define phase thresholds, what each warning reveals, and how the player can respond.
- Select the first proposed slot terrain rules and pass them through the campaign duel setup. Define terrain behavior on entry, exit, forced movement, and start or end of turn where applicable.
- Add curated, seeded puzzle duels with explicit starting states, objectives, and reset. Implement at least one win-this-turn puzzle. Settle the proposed comeback bonus and 12–15 mana spells separately through playtesting before including them.

**Acceptance criteria**

- [ ] A first-region boss reaches its defined phases and resolves any selected telegraphed attack as advertised. A terrain encounter clearly shows and applies its slot rules.
- [ ] A puzzle resets to the same setup, has a verified solution, and checks success and failure against its stated objective.

## Cycle 9 · Campaign Expansion and Endgame

Depends on the playable region and encounter tools. The six-region, roughly 80-hour campaign is a planning target. [Campaign content plan](ROADMAP.md#3-campaign-structure-80-hours-proposed)

- Expand to regions two through six with their own stories, faction encounters, quests, shops, regional bosses, and unlocks. Plan content volume from the measured pacing of the first region.
- Introduce Ogres, Verdant, Spirits, and Drakes through campaign unlocks. Add Chrono’s banked mana and Artifice’s blueprints with school trials. Reconcile the proposed six trial arcs with the five named schools before assigning the arcs.
- Scope the proposed bounties, optional encounters, seasonal league, Archon tower, and New Game+. Define eligibility, progress carried forward, and rank or reward rules before building each mode. Specify AI skill and lookahead by difficulty tier and decide whether optional handicaps earn extra rewards.

**Acceptance criteria**

- [ ] A campaign playthrough reaches every released region and final encounter, earns the later species and schools, and resumes correctly across region transitions.
- [ ] Each selected side or endgame mode has a reachable entry point, an end condition, and verified progression or reward handling. Record measured campaign length against the playtime target.

## Cycle 10 · Reference, Match History, and Hotseat

Roadmap items #13–#15. This cycle can run independently of region production once its data dependencies are ready.

- Build a searchable card library and bestiary. Define when entries become seen and what is shown for cards or species that are seen but still locked.
- Record duel results and derived match stats in a versioned history. Decide which modes contribute records and which fields the history shows.
- Add local two-player hotseat using the duel engine. Support both players’ opening-hand choices and legal actions, and hide the outgoing player’s hand during turn handoff.

**Acceptance criteria**

- [ ] The library distinguishes owned from seen-but-locked entries and can find cards by the agreed filters. Match history displays accurate results after reload.
- [ ] Two players can finish a hotseat duel on one device. Each sees only their own hand during their turn, and the match leaves ladder and campaign progression untouched.
