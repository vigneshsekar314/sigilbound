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

- [x] Each element has enough available cards for a legal mono-element deck and demonstrates its distinct play style in a duel. A fresh player still has a legal starter deck.
- [x] All six elements work in the builder and duel. Storm outcomes replay exactly for a fixed seed and action sequence.
- [x] Existing saved decks retain known card IDs and show any new validation errors. Playtest notes cover duel length, Attune use, deck diversity, and balance changes.

### Cycle 4 decisions (implemented)

- **Frost and Storm** exist end to end: element type, icons and theme tokens (`--frost` from cyan, `--storm` from magenta), builder filters, deck validation, duel UI, AI and CLI. Frost: Freeze, Slow (next strike deals 2 less), Shatter (targets frozen units only, the `frozenUnit` target kind). Storm: seeded random bolts and chain lightning, Overload (the next own turn starts with less mana, then clears). All randomness uses the duel rng, so a seed and action list replay exactly. Frost's Slow cuts a strike instead of raising enemy costs, and Storm's Overload is a mana debt instead of a double-cost version. Both differ from the roadmap sketch and are kept.
- **Wheel.** Tide > Ember > Gale > Stone > Frost > Storm > Tide. The only change to an existing matchup is that Stone no longer beats Tide. It beats Frost instead.
- **Ember.** Reckless: Blood Pyre (6 damage, your mage takes 3) joins Kindle. Burn over time: *Scorch* (a unit status) burns at the start of its owner's turn, 1 more each turn, max 5. Another Scorch adds 1. Cards: Scorch, Cinderbrand, Smoldering Wyrm. Anti-ramp: **Ashfall** (2 mana) is the attunement trade. It needs the caster to have at least 1 attunement. Each side loses 1 attunement from its most-attuned element (ties go to the first in element order) and 1 max mana. Mana already in the pool this turn stays, and a side with no attunement loses nothing. Ashfall also deals 2 damage to an enemy unit or the mage. Lost attunement lowers that element's power at once.
- **Tide.** Freeze and multi-slot effects are gone. Chill became Brine Sting (Poison 1 + 1 damage). Tidecaller and Kelp Lurker poison the unit across. Still Waters poisons every enemy unit 1, cleanses your units and heals 4. Geyser hits one unit, with a Flow or Ebb rider. Card IDs are unchanged. *Poison* stacks to 5 and ticks at the start of its owner's turn until cleansed, by Coral Sentinel or Still Waters. *Reflect* (new keyword, Mirrorscale and Reflecting Pool): enemy damage to the unit bounces back by half, rounded up, to the striking or triggering unit, or to the enemy mage if it was a spell or the unit is gone. Reflected damage has no source, so it never bounces twice. *Ebb and flow*: odd rounds are Flow, even rounds are Ebb, the same for both sides. The duel header and CLI show the phase. Cards: Ebbtide Shaman, Moonpull, Geyser.
- **Gale.** Hand control: Windscry draws the costliest of your top 3 cards and puts the rest on the bottom. Second Wind shuffles your hand away and draws one more card than you had. Both use the once-per-turn draw cap. Retreat and replay: Recall returns your unit to hand and refunds 1 mana, and summon effects trigger again on replay, with draws still capped. Repositioning: Downdraft pushes an enemy unit to an empty neighbouring slot, trying the right first. It deals 2, or 4 if the unit can't move. Gust is unchanged.
- **Stone.** Walls: Rampart gives Ward and +3 life. Ramp: Ley Shaper and Deep Roots give +1 Stone attunement and +1 max mana (capped), but no mana that turn. Growth: Living Rock gains +1/+1 at the start of each of your turns.
- **Turn order at start of turn:** mana refill, Scorch then poison, Regen, life modifiers, start-of-turn unit effects, draw. Status damage has no source, so it is not reflected.
- **Rival decks.** All cards are now rival-eligible. A two-element rival takes core ×2 and extra ×1, trimmed to 38 by dropping the second copy of its priciest core cards, plus its rare ×2. Abbess Morrow now plays Tide + Frost, and Vesper plays Storm + Tide (Volatile: 1 Storm and 1 Tide power). The Hollow Archon wields all six elements with one of every core card plus Oblivion ×2. Rival IDs and rares are unchanged, so ladder progress and rewards carry over.
- **Purity cards are deferred.** They need a new deck-validation rule and fit best as campaign rewards (Cycle 6).
- **Tuning.** Gale and Frost units gained a little life: Wisp 1/2, Hawk Rider 2/3, Storm Roc 4/5, Rime Sprite 2/2, Glacier Guard 2/6, Snow Wolf 3/3, Ice Wraith 3/5. Downdraft does 2 damage, or 4 if blocked. The AI now values poison, Scorch, Slow, Reflect and the opponent's attunement and max mana, so it uses Ashfall.
- **Playtest (AI vs AI, starter-budget default decks, 50 seeds; player win rate, average rounds, Attunes per turn player/rival):**

  | Deck | vs Pip | vs Grudge | vs Morrow | vs Vesper |
  |---|---|---|---|---|
  | Ember | 90% · 8.0 · .29/.33 | 18% · 11.5 · .20/.22 | 36% · 16.4 · .14/.18 | 22% · 13.4 · .17/.21 |
  | Tide | 92% · 8.3 · .35/.36 | 40% · 13.2 · .24/.24 | 40% · 16.4 · .22/.21 | 40% · 14.4 · .24/.24 |
  | Gale | 48% · 8.5 · .34/.30 | 4% · 7.8 · .38/.29 | 8% · 10.7 · .31/.27 | 4% · 9.9 · .33/.29 |
  | Stone | 86% · 8.6 · .22/.31 | 34% · 12.0 · .17/.21 | 66% · 15.5 · .14/.19 | 48% · 13.3 · .16/.20 |
  | Frost | 52% · 10.4 · .17/.24 | 2% · 10.7 · .18/.24 | 6% · 15.3 · .13/.18 | 6% · 12.8 · .18/.22 |
  | Storm | 70% · 8.1 · .21/.32 | 4% · 10.3 · .17/.23 | 24% · 14.9 · .13/.18 | 2% · 13.7 · .14/.20 |
  | Ember + Tide | 74% · 8.7 | 8% · 11.9 | 16% · 21.0 | 4% · 16.4 |
  | Gale + Storm | 72% · 8.2 | 6% · 8.5 | 10% · 12.7 | 2% · 10.7 |
  | Stone + Frost | 70% · 9.4 | 6% · 10.3 | 24% · 18.2 | 16% · 13.1 |

  Duels now average 8–17 rounds, up from 7–12, and against the later rivals they mostly sit in the 10–16 target. Rivals are meant to beat a starter deck, since they have traits, rares and better AI. **Flags:** Gale and Frost are still clearly weakest. Gale loses quickly to every mid-ladder rival, and the greedy one-ply AI undervalues Recall, Windscry and Freeze. Attunes per turn drop to 0.10–0.14 in long, control-heavy duels, below the roughly 20% line, so the sacrifice-only growth question is still open. Life stays at 40, the mana cap at 15 and the point multipliers are unchanged. No human playtest has been run yet.
- **Existing saves.** Card IDs are stable and saved decks load unchanged. Reworked cards (Chill → Brine Sting, Tidecaller, Kelp Lurker, Still Waters, Geyser, Coral Sentinel) keep their ID and cost. Kindle's 4-point price can still push a tightly packed saved deck over budget, and the builder reports that as a validation error.

## Cycle 5 · Launch Species and Schools

Roadmap items #22 and #11. Depends on the six elements and their supporting card effects. [Species and schools](ROADMAP.md#24b-creature-species-decided)

- Add Dwarfs (Shieldwall), Elves (Volley), Orcs (Warband), Beasts (Pack), and Tidefolk (Current) with their documented element combinations. Keep unaligned units valid, cap count-based bonuses, and include cards that counter species stacking.
- Specify Elf Volley’s target-selection timing and fallback when no enemy unit is available. Use the chosen enemy target from the launch species spec. The random-target variant appears in the earlier strike-pattern proposal.
- Add one school choice per mage. Summoning gains a charge when any unit enters play. Shadow spends life. Holy gains charge for each point healed or hit prevented. Define who receives charge and when, whether a lethal Shadow payment is legal, and how school cards fit into deck construction and the point budget.
- Show school costs, charge, and species bonuses in the builder and duel where relevant. Give the AI enough information to evaluate the new costs, effects, and targets.

**Acceptance criteria**

- [x] A representative duel exercises each species signature. Adjacency bonuses update after movement or removal, count bonuses respect their cap, and Volley has a legal resolution for each board state.
- [x] Each first-set school can build a valid deck and play its cards. Its resource gains and spending are visible and enforced. Summoning and Holy effects terminate even when they generate charge during resolution.

### Cycle 5 decisions: species (implemented)

- **Data.** `CardDef.species` marks a unit's species. Each species' signature is a keyword on its cards (Shieldwall, Volley, Warband, Pack, Current), so it reads like any other keyword. Unaligned units have no species and stay valid in any deck. There are 22 species cards, all `extra` rarity: Dwarfs (4, Stone/Ember), Elves (4, Gale/Tide), Orcs (4, Ember/Storm), Beasts (5, Gale/Stone/Frost), Tidefolk (4, Tide/Frost/Storm). They enter the starter collection and rival decks like other extras.
- **Board bonuses are computed, never stored** (`engine/species.ts`), so they update the moment a unit moves, dies or arrives. The duel board shows effective attack (marked `*`) and armour.
  - *Shieldwall*: +1 armour per Dwarf beside it. Armour cuts each hit from a strike or a card effect. Poison, Scorch and Reflect ignore it.
  - *Pack*: +1 attack while beside another Beast.
  - *Warband*: +1 attack per other Orc striking in the same strike phase, capped at +3. The Orcs that will strike (not frozen, not sick unless Swift or forced by Tailwind, attack above 0) are counted once when the phase starts.
  - *Count bonuses are capped*: Warband +3, Sylvan Marksman +2 (one per 2 cards in hand), Mistweaver draws at most 2.
- **Volley timing and fallback.** A Volley unit has an *aim*, an enemy slot. During your main phase you may set it at any time with the free `aim` action, as often as you like. In the UI you click your Volley unit and then an enemy unit. At strike time, if an enemy unit stands at the aim, the Volley strikes it regardless of Soar and Ward. Otherwise it strikes straight across like any unit: the unit across, an adjacent Ward, or the mage. The aim persists, so a unit that later moves into that slot gets hit. Every board state therefore has a legal resolution, and with no enemy units there is nothing to aim at. The AI sets aims at the end of its turn, choosing the best position after strikes.
- **Dwarfs gain power when you Attune** through a new `attune` unit trigger (Runesmith). **Orcs are stronger when hurt** (Bloodrage Brute). **Tidefolk** use Flow and Ebb.
- **Stacking counters:** Fracture (Storm) deals 2 to each enemy unit that shares a species with another enemy unit. Infighting (Ember) deals 3 to each enemy unit beside a unit of its own species.
- **Rival decks** now also trim their priciest extras to stay at 40 cards. Every core card is kept.
- **Playtest (AI vs AI, 32-card species decks vs a Dwarf deck, 40 seeds):** Elves 83%, Orcs 53%, Dwarf mirror 60%, Beasts 55%, Tidefolk 65%. All average 12–13 rounds and every duel finished. Elves look strongest, helped by the AI's exact aiming. Watch them in human play.

### Cycle 5 decisions: schools (implemented)

- **One school per mage.** Until mage creation arrives (Cycle 6), the mage's school is the school of the deck's school cards. A deck may hold one school's cards at most, and the builder shows the school and reports a mixed deck as a validation error. `DuelistSetup.school` can override it (the campaign will set it from the mage). School cards are `extra` rarity. They count toward deck size and points (cost + 1) but not toward the element count or multiplier. Their `el` only sets their colour and their side of the wheel. Attuning a school card gives +1 max mana and mana now, but no element attunement. School units and tokens don't add element power.
- **Costs.** School cards cost their school's resource instead of mana, and discounts never apply to them. A mage can't play another school's cards.
  - **Summoning:** charge, max 10. +1 whenever any unit enters play on either side, whether summoned from hand or conjured as a token or copy. Starting units don't count.
  - **Shadow:** life. **A lethal payment is illegal:** you must stay at 1 life or more.
  - **Holy:** charge, max 10. +1 for every point of healing you cast on your own mage or units, overhealing included. +1 for every point of damage prevented on your units by a shield or Shieldwall. Plus a base **+1 at the start of each of your turns.** That base gain was added after playtesting: without it, Holy averaged 1.5 charge and won 20% against an even deck.
- **Termination.** Charge is capped at 10. Heals from your own Holy card give no charge while it resolves, so Radiance can't refill itself. Summoning cards always cost more charge than the units they conjure give back (Call the Swarm costs 4 and makes 2 units; Mirror Image costs 3 and makes 1). No effect conjures in response to a unit entering.
- **Cards (5 per school):** Summoning: Spirit Wolf, Mirror Image, Call the Swarm (Wispling tokens), Bound Elemental, Summoner's Focus. Shadow: Shadow Bolt, Wither, Raise Dead (Risen token), Blood Pact, Life Leech. Holy: Mending Light, Aegis (a shield that blocks the next hit), Radiance, Guardian Angel, Resurrection (the last unit that fell on your side). Tokens use the new `token` rarity and never appear in collections or decks.
- **Rivals:** Abbess Morrow is Holy, Vesper is Summoning and the Hollow Archon is Shadow. Each adds one of every card of its school.
- **UI and AI.** Cards show charge (✦) or life (♥) costs, the mage panel shows the school and its charge, shielded units are marked, and the selection explains why a card can't be paid for. The AI checks every resource before playing and scores charge and shields.
- **Playtest (AI vs AI, 36-card Tide/Stone decks vs a Dwarf deck, 50 seeds; the last 10 cards are a school's set or plain extras):** plain 56%, Summoning 48%, Shadow 50%, Holy 42% (it was 20% before the base charge and lower Holy costs). All decks average 12–14 rounds. Against the starter deck, Morrow wins 70%, Vesper 87% and the Archon 100%.

## Cycle 6 · Mage Progression and Rewards

Roadmap items #9, #10, and #17. Start after the launch card systems are playable. [Campaign progression](ROADMAP.md#3-campaign-structure-80-hours-proposed)

- Define the first progression slice for the proposed campaign systems. Cover mage creation, portrait and affinity choices, experience and levels, three offered perks at level-up, and deck budgets tied to progression. Decide how the existing ladder budget bonus relates to campaign levels.
- Track learned cards and gold. Define rewards for duels, bosses, and scrolls, and implement the shared grants and purchase rules the later region shops will use. Choose starter ownership, prices, and unlock requirements for the first campaign region.
- Add a relic inventory and two equipped slots. Convert perks, affinities, and relics into explicit duel modifiers. Keep ownership and rewards in the campaign caller so other modes can choose their own progression rules.

**Acceptance criteria**

- [x] One playable flow creates a mage, awards a duel reward and a level, applies a chosen perk, unlocks a card usable in the builder, and equips relics that affect a later duel.
- [x] Saved progress restores levels, learned cards, gold, and loadout. A resumed or repeated result cannot double-grant a one-time reward, and a failed purchase leaves gold and ownership unchanged.

### Cycle 6 decisions (implemented)

- **Where it lives.** The rules are in `src/campaign/` (pure, no DOM): `data.ts` holds perks, relics, portraits, encounters and the shop, `mage.ts` the mage, levels, perks and duel setup, `rewards.ts` grants, duel results, shop and equipping, and `store.ts` saving and repair. A **Campaign** button on the ladder opens the hub, a stand-in for the overworld until Cycle 7. The ladder and tournament keep their own rules. Ownership and rewards stay in the campaign caller, and the duel only receives a `DuelSetup`.
- **Mage creation:** a name, one of six sigil portraits, an affinity element and an optional school (Summoning, Shadow or Holy; it can't be changed later). **Starter ownership:** every core card of the affinity element, plus the first two cards of the school, and 50 gold. The starting deck is built from those cards. The affinity also gives 1 starting attunement in that element in every campaign duel.
- **XP and levels:** the next level needs 40 + 20 × (level − 1) XP, up to level 20. A win pays 30 + 10 × tier XP and 15 + 10 × tier gold, and a repeat win pays half. A loss pays 10 XP and 3 gold, a draw 15 XP and 5 gold. A first tier-1 win (40 XP) is exactly one level. **Each level offers 3 perks** not yet taken, in an order fixed by the mage's seed and level, and the player picks one. Offers queue if several levels arrive at once, and duels are blocked until the pick is made. There are 8 perks: Vigor (+4 life), Quick Study, Mana Spring, Tough Hide, Meditation, Attuned Soul, Deep Pockets (+15 deck points) and Bounty Hunter (+50% gold).
- **Deck budget:** 120 + 10 per level above 1, plus perks. The ladder's +12 per beaten rival stays ladder-only, since each mode owns its progression rules.
- **Rewards.** `grant(mage, reward, key)` is the one grant rule. A key already in `claimed` changes nothing, and cards already learned and relics already owned are skipped. A duel result is keyed by its encounter and seed, so a resumed or repeated report pays once. The encounter's first-win reward is keyed `first:<id>` and teaches its scroll cards (the rival's rare and an extra card); bosses add a relic. Region 1, the Kindling Vale, has four sequential encounters (Pip, Marrow, Sable, then Abbess Morrow as the boss).
- **Shop and purchase rules:** core cards cost 20 + 5 × cost, extras 30 + 8 × cost and school cards 40 + 8 × cost. Rares and tokens are never sold. The Vale market sells every core card, a list of extras, the mage's own school cards and three relics, two of them gated by clearing an encounter. `buy` returns the mage unchanged with a reason on any failure: not sold here, not available yet, already learned or owned, another school's card, or not enough gold.
- **Relics:** an inventory and **two equip slots**. Equipping a relic in the other slot moves it, and unowned relics can't be equipped. There are 6 relics: Ring of Vigor, Swift Boots, Sage's Lens, Heartstone, Golem Core and Ember Charm.
- **Explicit duel modifiers.** Perks, the affinity and equipped relics are each a `Bonus`: starting life, plus `SideModifiers` merged into the duel setup (numbers add, flags combine with or, starting attunement sums, starting units keep the first claim on a slot). Deck points and gold percent are campaign-only bonuses.
- **Saving:** the mage, including its own eight deck slots, is saved under `campaign`. Unknown cards, perks and relics are dropped on load, and a missing deck is rebuilt. Duels start fresh after a reload, as on the ladder.

## Cycle 7 · First Playable Region

Roadmap items #12 and #23–#26. Depends on the progression slice. [Overworld direction](ROADMAP.md#3b-long-term-vision-a-2d-exploration-rpg-decided-direction-later-phase)

- Add a Phaser overworld in the existing app with a town, route, and dungeon slice. Implement tile movement, collision, interactable NPCs, sight-triggered rival challenges, and a region progression gate.
- Add a town shop that uses the existing purchase rules. Implement a quest and a short story sequence that connect exploration, encounters, and card or gold rewards.
- Pass encounters into the shared duel screen and return to the world with the correct location and quest state. Define what happens after a loss, a draw, or a reload during a transition.

**Acceptance criteria**

- [x] A player can explore the first region, speak with NPCs, buy a card, complete a quest, fight a regional rival, and open a gated area.
- [x] Reloading restores the correct location and quest state. A completed encounter applies its result once. The combined app still builds as a self-contained HTML file.

### Cycle 7 decisions (implemented)

- **Split.** The overworld rules are pure (`src/world/maps.ts` for data, `src/world/world.ts` for rules) and run over a JSON `WorldState` saved inside the mage. Phaser 3 (`src/ui/world/PhaserView.tsx`) only draws: tiles from shapes (no image assets), NPC glyphs, the mage, a tweened step and a following camera. React (`OverworldScreen`) owns input, dialogue, the shop and the quest line. That keeps every rule testable in node and lets the App tests mock the canvas.
- **Region 1, the Kindling Vale:**
  - **Emberford**, the town: Elder Hesk (quest giver), Tamsin the trader, two villagers and the sigil stone.
  - **The Ember Road**, the route: Pip and Marrow guard it with sight lines across the only path, and Sable stands before the ridge gate.
  - **The Still Grotto**, the dungeon slice: Abbess Morrow, the boss, guards the shard chest.
  - Encounters are still the Cycle 6 `ENCOUNTERS`, so the hub and the world share progress and rewards.
- **Movement:** one tile per key press (arrows/WASD, or the on-screen pad). Walls, trees, water, houses, the stone, NPCs, a closed gate and an unopened chest block movement, and a blocked step still turns the mage. Stepping onto an exit tile changes map. Space, Enter or E talks to what the mage faces and advances dialogue; Escape closes the shop.
- **Sight challenges:** after each step, an undefeated rival with `sight` looks straight ahead in its facing direction. Walls, trees, water, the gate and other NPCs stop its gaze. If it sees the mage, it challenges, and the dialogue's "Duel!" button starts the duel. A cleared rival talks and offers a rematch (half pay). Sable and Morrow step aside once beaten.
- **Region gate:** the ridge gate (`=`) opens when `vale-sable` is cleared. The gate is shown open on the map and becomes walkable.
- **Quest: the Dimmed Sigil.** Flags are `intro`, `quest:accepted`, `shard` and `quest:done`. The elder gives the quest and hints at it; the chest behind Morrow gives the shard; handing the shard in pays 80 gold, Crag Sentry, Undertow and the Ember Charm through the keyed grant `quest:dimmed-sigil` (once only). The sigil stone glows afterwards. The story is a three-line intro on first entry plus the elder's lines.
- **Shop:** Tamsin opens the same market panel and purchase rules as Cycle 6. It was moved out of the hub, because buying happens in town now.
- **Duels from the world.** The world position is saved before the duel starts, and the duel returns to the world.
  - **Win:** the mage stays where it stood.
  - **Loss or draw:** the mage wakes in Emberford (by the elder), keeps the loss/draw pay and sees "You wake in Emberford".
  - **Results:** each result is still keyed by encounter and seed, so it applies once.
  - **Reload mid-duel:** the mage is back at the challenge spot with no result. The rival challenges again on the next step, because sight is checked when the mage moves, not on load.
  - **Blocked duels:** a challenge while a perk is pending or the deck is invalid shows a refusal line instead of a duel.
- **Single file:** Phaser is bundled into `index.html`, which grows to about 1.6 MB (436 kB gzipped). It's still one self-contained file. If size matters later, a custom Phaser build (only Graphics, Text, Tweens and Camera) is the lever.

## Cycle 8 · Bosses, Terrain, and Puzzle Duels

Roadmap items #18–#20. Build and validate these encounters in the first region before using them across the campaign.

- Add boss phases and evaluate the proposed turn-ahead spell telegraphs. Define phase thresholds, what each warning reveals, and how the player can respond.
- Select the first proposed slot terrain rules and pass them through the campaign duel setup. Define terrain behavior on entry, exit, forced movement, and start or end of turn where applicable.
- Add curated, seeded puzzle duels with explicit starting states, objectives, and reset. Implement at least one win-this-turn puzzle. Settle the proposed comeback bonus and 12–15 mana spells separately through playtesting before including them.

**Acceptance criteria**

- [x] A first-region boss reaches its defined phases and resolves any selected telegraphed attack as advertised. A terrain encounter clearly shows and applies its slot rules.
- [x] A puzzle resets to the same setup, has a verified solution, and checks success and failure against its stated objective.

### Cycle 8 decisions (implemented)

- **Slot terrain** (`src/engine/terrain.ts`). It marks a **lane**, so it applies to both sides' slots at that index. It comes from `DuelSetup.terrain` (one entry per slot), is stored on the duel state, never changes, and is only used in the campaign.
  - **Ley Line:** at the start of your turn, each of your units standing on one gives +1 attunement in its own element. That is element growth only (no max mana, unlike Stone ramp), so it feeds element power without speeding up the mana curve.
  - **Ruins:** a unit standing here has Ward while it stays. It gains Ward on entering and loses it on leaving, because Ward is computed live, not added to the unit. Friend or foe.
  - **Bog:** a unit here can't be moved, by its owner (Gust has no move target from a Bog) or by force (Downdraft and other pushes fail, so Downdraft deals its "can't move" damage). Units may enter a Bog. Returning to hand (Recall, Riptide) is not moving.
  - Start or end of turn only matters for Ley Lines (start of the owner's turn, after statuses). Entry, exit and forced movement only matter for Ruins (gained and lost live) and Bog (no leaving).
  - **First use:** Old Marrow's cairn (`vale-marrow`) is lanes `[–, Ley, Ruins, Ruins, Bog, –]`. Lanes show the terrain name, a texture, an aria label and a tooltip with the rule, and units in Ruins list "Ward (Ruins)".
- **Bosses** (`src/engine/boss.ts`). A boss script is named by `DuelSetup.rival.boss`, and the state keeps `{ id, phase, intent, cast }`.
  - **Telegraphs:** at the end of the boss's turn it announces one spell from its phase's rotation. The announcement is a `telegraph` event, a log line, a banner ("⚠ Next turn: …") and a red outline on the threatened lane. It reveals **everything**: the spell, the exact number and the lane. A spell with no valid target is skipped. The spell is cast at the start of the boss's next turn, after statuses and before its draw, on whatever stands in the lane by then.
  - **Answers:** move or withdraw the threatened unit, shield it, swap a cheap unit into the lane, fill an empty lane, or race.
  - **Phases:** a phase is entered once, when the boss's life first reaches its threshold. This is checked after every action, at `checkEnd`. A phase can change the rotation and the cadence.
  - **Abbess Morrow** (`vale-morrow`):
    - Phase 1 (from 28 life): **Tidal Crash** (3 damage to whatever unit stands in the player's strongest unit's lane), announced every other turn.
    - Phase 2 (at half life): it announces every turn, rotating **Undertow** (4 damage to you if the named empty lane is still empty), **Still Prayer** (heals 3) and Tidal Crash.
  - The AI now counts an announced spell when it scores a position, so AI players dodge too.
  - **Boss life:** the campaign boss trades life for its script. `EncounterDef.rivalLife` is 28, against the ladder Morrow's 40. In AI playtests the starter-deck mage beat ladder Morrow 12/60 (20%) and the boss at 28 life 11/60 (18%). With 40 life the script cut that to 2/60, and the first draft (5/6/5 damage, every turn, healing each turn) to 0/40.
- **Puzzle duels** (`src/engine/puzzle.ts`, `src/data/puzzles.ts`, a Puzzles button on the ladder).
  - **Definition:** a `PuzzleDef` gives an explicit starting state: both sides' life, mana, hands, decks, units (with optional atk/hp, ready or frozen) and terrain. There is no shuffle and no mulligan, and the puzzle starts in round 1 on the player's turn.
  - **Reset:** the state is rebuilt from the definition on every start and on **Try again**, so a reset is exact. The tests check `createPuzzle(def)` equals itself.
  - **Objective `winThisTurn`:** the duel ends lost the moment the player's turn ends with the rival alive. It never reaches the rival's turn. End-of-turn strikes count, so "win this turn" includes your units' strikes.
  - **Verification:** every puzzle stores a known solution. The tests play that solution (solved), end the turn at once (failed) and run a depth-first solver over the player's legal actions to prove it can be solved. A wrong line (Gusting into a warded lane) is tested to fail.
  - **The three puzzles:** Through the Gap (Ward guards neighbouring empty lanes), Cold Arithmetic (freeze, then Icicle) and Bogged Down (Bog plus Ruins).
  - **Progress:** solved puzzles are saved, and they never touch ladder or campaign progress. A failed attempt shows the hint and a Try again button.
- **Deferred, as the spec asked:** the comeback bonus and 12–15 mana spells are not included. They need their own playtests, so they stay open for a later cycle.

## Cycle 9 · Campaign Expansion and Endgame

Depends on the playable region and encounter tools. The six-region, roughly 80-hour campaign is a planning target. [Campaign content plan](ROADMAP.md#3-campaign-structure-80-hours-proposed)

- Expand to regions two through six with their own stories, faction encounters, quests, shops, regional bosses, and unlocks. Plan content volume from the measured pacing of the first region.
- Introduce Ogres, Verdant, Spirits, and Drakes through campaign unlocks. Add Chrono’s banked mana and Artifice’s blueprints with school trials. Reconcile the proposed six trial arcs with the five named schools before assigning the arcs.
- Scope the proposed bounties, optional encounters, seasonal league, Archon tower, and New Game+. Define eligibility, progress carried forward, and rank or reward rules before building each mode. Specify AI skill and lookahead by difficulty tier and decide whether optional handicaps earn extra rewards.

**Acceptance criteria**

- [ ] A campaign playthrough reaches every released region and final encounter, earns the later species and schools, and resumes correctly across region transitions.
- [ ] Each selected side or endgame mode has a reachable entry point, an end condition, and verified progression or reward handling. Record measured campaign length against the playtime target.

### Cycle 9 progress: region 2 slice (implemented) and scope decisions

**Built in this slice**

- **Region transition:** Emberford's south gate opens once the Dimmed Sigil is done and leads to region 2, **the Rimeforge Hollows** (Ember and Frost):
  - **Kettleby**, the town: Smith Hagan gives the quest, Brannt runs the smithy shop, Wenna gives hints.
  - **The Ashen Pass**, the route: Mok and Grudge watch every crossing, and Ysolde holds the forge gate.
  - **The Rimeforge**, the dungeon: the Forgemother guards the forge-ember chest.
- **Plumbing:** gates, chests, quests, shops and respawns are now data (`MapDef.gate`, `chest`, `QUESTS`, `NpcDef.shop`, `RESPAWNS`). A loss wakes the mage in the region's own town, and saves resume on any region's map. Old saves keep working: the Dimmed Sigil keeps its flag names and reward key.
- **Encounters:** they now belong to regions (`REGIONS`), and the hub lists them by region. The Hollows open after the vale boss.
  - Mok, the Ogre: his first win **unlocks the Ogres**, teaching the Ogre Chieftain and Ogre Glutton.
  - Grudge, on slag-field terrain: Ruins and Bogs.
  - Ysolde, Rimeheart Golem rare: her first win also teaches the Rime Ogre.
  - **The Forgemother** (boss, tier 3, 30 life):
    - Phase 1: **Ember Rain** (1 damage to each of your units) every other turn.
    - Phase 2: **Devour** (destroys the named unit if it has ≤ 3 life and heals her by its attack) alternating with Ember Rain every turn.
- **Campaign rivals:** `CAMPAIGN_RIVALS` are never on the ladder. `RivalDef.extraCards` lets them field campaign-only cards.
- **Ogres**, the first late species:
  - **Hunger:** every living Ogre on either side grows +1/+1 whenever another unit dies.
  - **Discount:** an Ogre in hand costs 1 less for each of your own fallen Ogres (max 3).
  - **Cards:** Ogre Glutton, Rime Ogre, Ogre Chieftain (rare), Feast (destroy your unit, draw 2), plus the rares Rimeheart Golem and Forgeheart.
  - **Campaign-only:** cards carry `CardDef.campaign`, which keeps them out of the ladder collection and out of catalog rivals' decks. The library shows where they are found, and the bestiary lists Ogres.
- **Quest: the Cold Forge.** It pays 120 gold, Permafrost Titan and Smoldering Wyrm (once only), and lights Kettleby's hearthstone.
- **Shop:** Kettleby's smithy sells Ember and Frost extras, the Ogres once Mok is beaten, and the Ogre Tooth relic after Grudge.
- **Tuning** (AI vs AI, starter decks, 40 seeds each):
  - Region 2 regulars: 10/40 each.
  - The Forgemother as first drafted (Swift trait, six Ogres): 1/40 even without her script.
  - After removing Swift and thinning to three Ogres: 11/40 without the script at 44 life, and 8/40 with the script at 30 life (shipped).

**Measured pacing and the content plan**

- **What was measured:** AI duels run 10–14 rounds. A starter-deck mage wins 15–35% of first attempts against region rivals.
- **Estimate:** at an estimated 6–10 minutes per human duel and 2–3 attempts per encounter, a region's critical path (4 encounters, 1 quest) takes about **1–1.5 hours**. Both regions together are roughly 3 hours, plus puzzles and rematches.
- **Gap to the target:** the 80-hour target (35 hours of main campaign) needs about 6 hours per region. Each later region therefore needs about **10–12 duels** (the roadmap's ~10, plus a mini-boss and a boss), two quests and optional duels, not 4 encounters. Regions 3–6 should be built at that size.
- **Not measured yet:** human duel time. Measuring it is the first task of the next pass.

**Scope decisions for the rest of Cycle 9** (to build next)

- **Regions 3–6:**
  - Region 3: Tide and Gale, the Elf and Spirit faction. It unlocks **Spirits** (Echo: returns to hand the first time it dies) and holds the **Chrono trial**.
  - Region 4: Stone and Tide, Verdant. It unlocks **Verdant** (Seed: on death, plants a 1/1 sapling) and holds the **Artifice trial**.
  - Region 5: Gale and Storm, the Drake eyries. It unlocks **Drakes** (Hoard: costs 1 less per other Drake in hand).
  - Region 6: all elements, the Archon's domain, with the final encounter.
  - Each region follows the region 2 template: town, route, dungeon, regulars, mini-boss, boss, one main quest and one side quest.
- **Trial arcs:** the six proposed arcs map onto the five schools as one trial per school, plus a sixth, school-less **Archon trial** that opens the endgame.
  - The Chrono and Artifice trials unlock those schools.
  - Because a mage's school is fixed at creation, passing any school's trial allows a **one-time school change** at that trial (paid in gold). The other three trials are optional and pay a school relic.
  - **Chrono:** unspent mana at the end of your turn becomes charge (up to 5).
  - **Artifice:** blueprints that complete after N turns, faster for extra mana.
- **Bounties:**
  - **Eligibility:** from region 2 onward. A rival you have already beaten reappears with a modifier.
  - **End condition:** one duel.
  - **Rewards:** gold ×1.5 and a bounty mark (5 marks buy a relic). It refreshes every 3 campaign duels. A loss costs nothing.
- **Optional encounters:** off-path rivals with special rules (terrain, puzzle-like objectives). They pay a scroll on their first win and never block progress.
- **Seasonal league:**
  - **Eligibility:** after region 2.
  - **Format:** a 7-round Swiss league against catalog and campaign rivals, using the tournament rules (level life, no traits).
  - **Ranks:** Bronze, Silver, Gold or Archon by points. A season ends after 7 rounds.
  - **Rewards:** gold by rank, and a cosmetic sigil for Gold and above. It never grants cards that are only found elsewhere.
- **Archon tower:**
  - **Eligibility:** after the region 6 boss.
  - **Format:** 10 floors, each a duel with an added modifier (terrain, a boss script or a rival trait stack). A loss ends the climb.
  - **Progress carried:** the best floor reached.
  - **Rewards:** a relic at floors 5 and 10, gold per floor.
- **New Game+:**
  - **Eligibility:** after the final encounter.
  - **Carried forward:** learned cards, relics and level. Reset: world flags, cleared encounters and gold.
  - **Changes:** rivals use the next AI tier and gain +10 life. First-win rewards become gold.
- **AI difficulty tiers:**
  - **Apprentice:** skill 0.8, no lookahead.
  - **Adept:** skill 0.9.
  - **Master:** skill 1.0, plus one ply of lookahead on its best 3 plays.
  - **Archon:** Master plus a rival trait stack.
  - Campaign regions 1–2 are Apprentice/Adept, 3–4 Adept/Master, 5–6 Master, and NG+ moves up one tier.
- **Optional handicaps:** start at −5 life, no relics, or no Attune. Each adds +25% gold (at most +50%) and never more XP or cards, so they reward challenge without gating content.

**Acceptance status:** not yet. Regions 3–6, the later species and schools, and the side and endgame modes are still to build. This slice proves the region template, campaign-only unlocks, region transition and resume.

### Cycle 9 progress: region 3, the Mistral Shoals (implemented)

- **Region transition:** Kettleby's south coast road (`=` gate, flag `forge:done`) leads to **the Mistral Shoals** (Tide, Gale and Storm). Its maps:
  - **Saltmere**, the town: Keeper Orla gives the quest, Fenn the chandler runs the shop, Old Gull gives hints.
  - **The Gray Strand**, the route: Lisle and Nerissa watch every crossing, and Corra holds the mist gate. It uses the Ashen Pass layout, so the sight test covers it the same way.
  - **The Drowned Choir**, the dungeon: the Cantor guards the bell chest.
- **Encounters** (all tier 3):
  - Lisle Fogwhistle: her first win **unlocks the Spirits**.
  - Nerissa: the ladder corsair, on tidal terrain (Bogs at the edges, Ley lines inside).
  - Corra Saltglass: Mistveil rare.
  - **The Drowned Cantor** (boss, tier 4, 28 life, Ruins in lanes 2 and 5):
    - Phase 1: **Squall** (the player's strongest unit goes back to hand) every other turn.
    - Phase 2: **Drown** (1 damage to the player for each empty slot, max 4) alternating with Squall every turn.
    - Squall empties lanes and Drown punishes empty lanes, so the answer is to keep the board full and cheap.
- **Spirits:**
  - **Echo:** the first time a Spirit dies, its Echo card returns to its owner's hand. The Echo is the same card without Echo, so it dies for good.
  - **How Echo cards work:** they are generated from the catalog (`<id>_echo`, token rarity, never deckable) and share the original's effects through `effectOf`.
  - **Cards:** Drifting Wisp, Storm Shade, Mourning Gale, Banshee Squall, Seance (return your last fallen unit to hand), Mistveil (rare) and Tidewraith (rare). All are campaign-only.
- **The Silent Bell quest:** pays 150 gold, Fracture and Deepcurrent Oracle (once only), and lights Saltmere's sigil stone. Each region now has its quest and stone looked up in `REGION_QUEST` and `STONE_NAME`.
- **Shop:** Saltmere sells Tide, Gale and Storm extras, the Spirits once Lisle is beaten (Mourning Gale after Nerissa), and the Ghost Lantern relic (+1 max mana). The boss drops the Tidebell (1 Tide attunement and an extra card).
- **Tuning** (AI vs AI, starter decks, 40 seeds):
  - Regulars: Lisle 15/40, Nerissa 9/40, Corra 12/40.
  - The Cantor without her script at 44 life: 2/40. With the script: 5/40 at 32 life, 7/40 at 28 life (shipped, in line with Morrow and the Forgemother).
- **Still small:** the region is sized like region 2 (4 encounters, 1 quest), not the 10–12 duels the pacing plan calls for. Mini-bosses, side quests and optional duels per region are still to build.

### Cycle 9 progress: the Chrono school and its trial (implemented)

- **Chrono** (the fourth school):
  - **Resource:** mana left unspent at the end of the mage's turn becomes charge, capped at **6** (`CHRONO_MAX`), lower than the other schools' 10 because the charge is free. Chrono cards cost charge.
  - **Cards:**
    - Rewind (1): restores a unit to full life and clears Poison, Scorch, Freeze and Slow.
    - Borrowed Time (2): +2 mana this turn.
    - Glimpse Ahead (2): draw 2.
    - Stasis (3): Freeze and Slow an enemy unit.
    - Moment Unbound (5): your units strike now, even those summoned this turn.
  - **The trade-off:** Chrono rewards ending turns with mana unspent, which competes with tempo.
- **The trial:** Tessaly Hourglass, an optional rival standing in Saltmere (region 3).
  - **Opens:** with the region; it never blocks the main path.
  - **Her deck:** a Chrono mage herself. In AI playtests she casts about 1.7 Chrono cards a duel and fills her charge to 6.
  - **First win:** teaches Rewind, Borrowed Time and Glimpse Ahead. Saltmere then sells Stasis and Moment Unbound, to Chrono mages only.
  - **Difficulty:** a starter-deck mage wins 14/40 in AI playtests.
- **Changing school:** after passing a school's trial (`SCHOOL_TRIALS`), the mage may change to that school **once**, for **150 gold**.
  - The hub offers it with a two-click confirm, since it can't be undone.
  - The old school's cards leave every deck. They stay learned but can't be bought or used until another change, and a further change isn't allowed.
  - Mage creation still offers only Summoning, Shadow and Holy. Chrono and Artifice are earned.
- **Still to come:** the Artifice trial (region 4), and trials for the three launch schools (optional, paying a school relic).

### Cycle 9 progress: region 4, the Greenmarrow (implemented)

- **Region transition:** Saltmere's causeway (`=` gate, flag `bell:done`) leads to **the Greenmarrow** (Stone and Tide). Its maps:
  - **Mossford**, the town: Grovekeeper Ivo gives the quest, Hollis the herbalist runs the shop, Pell gives hints.
  - **The Thornway**, the route: same layout as the Ashen Pass, so the sight tests carry over.
  - **The Heartgrove**, the dungeon: the Rootking guards the heartseed chest.
- **Encounters** (all tier 4):
  - Bramble Oakhand: her first win **unlocks the Verdant**.
  - Brannoc: the ladder shepherd, on clearing terrain.
  - Sela Brookstone: gatekeeper, Heartwood rare.
  - **The Rootking** (boss, tier 5, 28 life, Bogs in the outer lanes):
    - Phase 1: **Entangle** (Freeze and Slow the player's strongest unit) every other turn.
    - Phase 2: **Overgrow** (Seedlings in each of his empty slots) alternating with Entangle every turn.
- **Verdant:**
  - **Seed:** a dying Verdant unit leaves a 1/1 Seedling in its slot. Seedlings leave nothing, so a lane is cleared by killing twice.
  - **Cards:** Thornling, Mossback, Bloomcaller (Seedlings +1/+1), Elder Oak, Overgrowth (two Seedlings), Heartwood (rare: plants Seedlings beside it) and Verdant Crown (rare: Seedlings +2/+2, draw). All are campaign-only.
- **The Withered Heart quest:** pays 180 gold, Elder Treant and Deepcurrent Oracle. Hand-in foreshadows the hollow in the north (region 6).
- **Shop and relics:** Mossford sells Stone and Tide extras, the Verdant after Bramble and Brannoc, and the Moss Charm (+5 life). The boss drops the Root Charm (a Seedling in your rightmost slot, plus 1 Stone attunement).
- **Tuning** (AI vs AI, starter decks, 40 seeds):
  - Bramble 11/40, Brannoc 12/40.
  - Sela at first: 4/40 with a ready Crag Sentry. She now starts with a Pebble Golem at 40 life and AI skill 0.92: 9/40.
  - The Rootking without his script: 14/40 at 46 life. With the script: 6/40 at 30 life, 8/40 at 28 life (shipped).
- **Still to come for region 4:** the Artifice trial (decided to sit in Mossford).

### Cycle 9 progress: the Artifice school and its trial (implemented)

- **Artifice** (the fifth school):
  - **Cost:** Artifice cards cost **mana**, unlike the other schools.
  - **Blueprints:** Artifice units enter as blueprints (`CardDef.build`, `Unit.build`). A blueprint takes hits and blocks, Ward included, but **can't strike** until complete.
  - **Building:** a blueprint counts down 1 at each of its owner's turn starts. At 0 it completes, and its Complete effect runs.
  - **Hasten** (`{ type: 'hasten', slot }`): pay **2 mana** to build an own blueprint one turn faster. Repeatable while mana lasts, so mana does speed construction, as the roadmap says. In the duel, click your blueprint to hasten it.
  - **School rule:** only the matching school can play a school card, including Artifice's mana-cost cards.
- **Cards:**
  - Clockwork Sentry (2): 3/4, Blueprint 2.
  - Spark Engine (3): 2/5, Blueprint 2. Complete: 3 damage to the enemy mage.
  - Iron Colossus (5): 7/9 Ward, Blueprint 3.
  - Tinker's Kit (1): every blueprint 1 turn closer, draw.
  - Arc Turret (4): 4/4, Blueprint 2. Complete: 2 damage to each enemy unit.
  - **Balance:** they are above curve for their mana because they are delayed and can be removed before they complete.
- **AI:** spends leftover mana hastening the blueprint closest to completion. In AI playtests Orrin plays about 2.4 Artifice cards, hastens about 2.2 times and completes about 1.6 blueprints per duel.
- **The trial:** Orrin Gearwright, an optional rival in Mossford (region 4).
  - **First win:** teaches Clockwork Sentry, Spark Engine and Iron Colossus, and opens the one-time school change (150 gold).
  - **Shop:** Mossford then sells Tinker's Kit and Arc Turret to Artifice mages.
  - **Difficulty:** a starter-deck mage wins 17/40 in AI playtests.
- **All five schools now exist.** Trials for Summoning, Shadow and Holy (optional, paying a school relic) are still to come.

### Cycle 9 progress: region 5, the Stormcrown Eyries (implemented)

- **Region transition:** Mossford's mountain trail (`=` gate, flag `heart:done`) leads to **the Stormcrown Eyries** (Gale and Storm). Its maps:
  - **Highaerie**, the town: Skywarden Ardra gives the quest, Tobin the roostmaster runs the shop, Mira gives hints.
  - **The Thunderstep**, the route: a new cliff layout. The sight tests plus a rock check show the only crossings are the watched ones.
  - **The Stormcrown Eyrie**, the dungeon: Vharra guards the thunderstone chest.
- **Encounters** (all tier 5):
  - Kestrel Windhook: her first win **unlocks the Drakes**.
  - Vesper: the ladder alchemist, on ledge terrain.
  - Zephra Stormglass: Skycrown rare.
  - **Vharra the Tempest** (boss, tier 6, 34 life):
    - Phase 1: **Stormbreath** (2 damage to each of your units across the three-lane span holding the most of them) every other turn.
    - Phase 2: **Rally** (+1 attack to each of her units, for good) alternating with Stormbreath every turn.
- **Drakes:**
  - **Hoard:** 1 less mana for each other Drake in hand (max 2).
  - **Cards:** Gale Whelp, Thunder Drake (Summon: 2 to the unit across), Skyfire Drake (Swift), Elder Wyrm, Clutch (two Whelps to hand), Stormheart Drake (rare: other Drakes +1/+1) and Skycrown (rare: Soar units +1/+1, draw). All have Soar except Clutch and Skycrown, and all are campaign-only.
  - **All nine species now exist.** The bestiary has no "undiscovered" entries any more and counts real cards only (no Echo copies or Seedlings).
- **The Silent Thunder quest:** pays 220 gold, Thunderlord and Gale Harrier. Hand-in points north to the Hollow (region 6).
- **Shop and relics:** Highaerie sells Gale and Storm extras, the Drakes after Kestrel and Vesper, and the Wind Chime (2 extra starting cards). The boss drops the Storm Feather (1 Gale and 1 Storm attunement).
- **Tuning** (AI vs AI, starter decks, 40 seeds):
  - **First draft too easy:** Kestrel 29/40, Zephra 27/40, Vharra 19/40 even with her script. Gale and Storm decks have been the weakest since Cycle 4.
  - **Changes:** Kestrel now has 46 life, +1 life on her units and AI skill 1. Zephra and Vharra gained +1 max mana and +1 life on their units, and Zephra 46 life.
  - **Result:** Kestrel 17/40, Vesper 13/40, Zephra 14/40, Vharra 9/40 at 34 life (shipped).

### Cycle 9 progress: region 6, the Hollow and the finale (implemented)

- **Region transition:** Highaerie's north road (`=` gate, flag `thunder:done`) leads to **the Hollow** (all six elements). Its maps:
  - **Lastlight**, the camp: Elder Hesk returns from Emberford to give the last quest, Dara the quartermaster runs the shop, Rook gives hints.
  - **The Hollow Ascent:** the Thunderstep's layout, so the same sight coverage.
  - **The Archon's Sanctum:** the Archon guards the sigil core.
- **The three Hollow Knights** (tier 6, 44 life each), each armed with something the Archon stole from a saved region:
  - The Knight of Cinders: Ember/Frost Ogres, on slag terrain.
  - The Knight of Drowned Bells: Tide/Storm Spirits, on tidal terrain.
  - The Knight of Thorns: Stone/Gale, Verdant and Drakes, +1 life on its units. It guards the sanctum door.
- **The Hollow Archon** (final encounter, `EncounterDef.final`, 38 life). The ladder Archon is reused, but the new `EncounterDef.rivalModifiers` override drops its extra draw for the campaign fight. The extra draw made it unwinnable alongside a boss script: 0/40.
  - **Phases:** three. Each echoes the earlier bosses' spells and runs faster as it weakens:
    - Phase 1: Tidal Crash and Ember Rain every other turn.
    - Phase 2, at ≤ 66%: Squall, Devour and Ember Rain every turn.
    - Phase 3, at ≤ 33%: Drown, Rally, Stormbreath and Entangle every turn.
  - **First win:** pays Oblivion and the **Archon's Seal** (+1 max mana and +3 life).
- **The Last Sigil quest:** take the sigil core from the sanctum back to Hesk. The hand-in is the ending: every sigil lit, the Hollow sealed. Afterwards the hub shows "The Hollow is sealed" and the mage keeps playing (rematches, trials, shops). "Explore the vale" is now "Explore the realm".
- **Shop and relics:** Lastlight sells the best of every element, the late-species staples after the first seal, and the Hollow Lens (+1 draw a turn, 400 gold).
- **Tuning** (AI vs AI, starter decks with no levels, perks or relics, 40 seeds):
  - Cinders 7/40, Bells 5/40, Thorns 11/40, the Archon 9/40.
  - The first draft (+1 max mana and +1 life on the knights, Archon with its extra draw) gave 1–9/40 and 0/40.
  - A real mage arrives with perks, relics and a built-up collection, so human odds should be better than these numbers.

**The main campaign is now playable end to end:**

- **Content:** six regions; 24 main encounters plus 2 optional trials; six bosses (the last with three phases); six main quests; six shops.
- **Collection:** all nine species and all five schools.

**Still open for Cycle 9:**

- **Region size:** regions are smaller than the pacing plan's 10–12 duels each.
- **Not built yet:** bounties, optional encounters, the seasonal league, the Archon tower, New Game+, AI difficulty tiers, handicaps, and trials for the three launch schools.
- **Not measured:** human playtime and win rates.

## Cycle 10 · Reference, Match History, and Hotseat

Roadmap items #13–#15. This cycle can run independently of region production once its data dependencies are ready.

- Build a searchable card library and bestiary. Define when entries become seen and what is shown for cards or species that are seen but still locked.
- Record duel results and derived match stats in a versioned history. Decide which modes contribute records and which fields the history shows.
- Add local two-player hotseat using the duel engine. Support both players’ opening-hand choices and legal actions, and hide the outgoing player’s hand during turn handoff.

### Cycle 10 decisions (implemented)

- **Card library** (Library button):
  - **Seen:** a card becomes **seen** when it is owned, or when it shows itself in any duel. That means in your own hand, on either board, or played, attuned, killed or withdrawn by either side. The rival's draws stay hidden, and a hotseat hand counts only once its curtain is lifted. Seen ids are saved under `seen`.
  - **Owned:** the ladder collection plus the campaign mage's learned cards, worked out live, never stored.
  - **Locked entries:** a seen-but-locked card shows its full face, greyed, with "Locked" and how to get it (the ladder rival whose first win teaches a rare, a school, or the campaign market). An unseen card shows only element, type and cost, its text can't be searched, and tokens appear only once seen.
  - **Filters:** search (name, rules text, keyword, species, school), element, type (unit or spell) and status (owned, seen-locked, unseen). Sorted by element, then cost, then name.
  - **Bestiary tab:** the five species with how many of their cards you've seen, and each species' style once you've met one. Ogres, Verdant, Spirits and Drakes are listed as undiscovered until Cycle 9.
- **Match history** (History button). Stored as `history` `{ v: 1, records }`, newest first, capped at 200, with junk entries dropped on load.
  - **Who records:** ladder, tournament (the player's own games), campaign and hotseat. Puzzles keep their solved list instead.
  - **Record fields:** time, mode, the two names, rival id, result, rounds and both lives.
  - **Derived stats:** played, won, drawn, lost, win %, average rounds, current streak, and per-opponent W/D/L.
  - **What the screen shows:** a mode filter, the totals, the by-opponent table and the latest 30 duels.
- **Hotseat** (Hotseat button):
  - **Setup:** two names (they must differ) and two decks from your saved decks, validated with your ladder collection and budget.
  - **Engine:** `DuelSetup.hotseat` skips the rival's automatic opening hand, so both players choose (first player, then second) before turn 1. `mulliganSide` says who decides. Log lines use both players' names ("Bo redraws").
  - **Second player's view:** the screen shows the duel mirrored (`mirrorState`, `mirrorAction` and `mirrorEvent` swap the sides), so every existing control works from either chair.
  - **Handoff:** a curtain (`I'm <name>: show my hand`) appears before the first opening hand and at every change of chair. The outgoing player watches their own turn resolve, then the hand disappears before the device changes hands.
  - **Results:** shown on the hotseat screen and written to history only. Ladder, tournament and campaign progress are untouched, as tested.
- Roadmap #27 (the duel as a self-contained screen) is done in practice. Ladder, tournament, campaign, overworld, puzzles and hotseat all call the same `DuelScreen` with a setup (or a ready state) and get a result back.

**Acceptance criteria**

- [x] The library distinguishes owned from seen-but-locked entries and can find cards by the agreed filters. Match history displays accurate results after reload.
- [x] Two players can finish a hotseat duel on one device. Each sees only their own hand during their turn, and the match leaves ladder and campaign progression untouched.
