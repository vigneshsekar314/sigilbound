# Sigilbound — design plan

## What makes Astral Masters / Hearthstone-style duels great
- **Mage vs mage, life to zero.** One clear goal; all depth comes from the cards.
- **Resource tension.** Astral Masters makes you *sacrifice cards* to grow Astral Power (your mana income). Hearthstone ramps mana automatically so every turn is a "best use of N mana" puzzle.
- **Three card roles that counter each other:** quick damage spells (race), creatures that block (stall), and removal / withdraw / wipes (reset). Each beats one approach and loses to another.
- **Board geometry** (Astral lineage, later Spectromancer): creatures in fixed slots facing each other, so *where* you play matters as much as *what*.
- **Opponents with identity.** A deck that matches a personality teaches you how to beat it.
- Reviews praise depth and AI opponents, and criticise dated visuals. So: keep the rules deep and the UI simple.

## How Sigilbound does it differently
| System | Rule | Why it stretches your brain |
|---|---|---|
| **Lanes** | 5 facing lanes. On End turn your ready units strike straight across (unit, or mage if empty). No retaliation. | Placement puzzles: block their biggest threat, or open a lane to the face? |
| **Element cycle** | Tide > Ember > Gale > Stone > Tide; striking a unit you beat deals +1. | Matchups. Pick your 2 deck elements against the rival's. |
| **Power** | Element power = your units of that element + cards of it you've channeled. Fireball / Rockslide scale with it. | Combos: build a board, then cast the big spell. |
| **Channel** (our take on card sacrifice) | Once a turn, sacrifice a card for +1 mana now **and** +1 permanent power in its element. | Tempo now vs. card advantage vs. long-term power. |
| **Keywords** | Swift, Soar (flies over blockers), Ward (guards adjacent empty lanes), Regen, Pierce. | Each keyword breaks a lane rule, so you keep re-reading the board. |
| **Freeze / Withdraw / Wipe** | Chill, Riptide, Maelstrom, Inferno, Quake. | Over-committing to the board gets punished. |

### Elements
- **Ember**: burn. Spark, Fireball, Inferno (hits everyone), Pyre Titan (Pierce).
- **Tide**: control. Chill (freeze), Riptide (withdraw), Mirror Pool (draw), Maelstrom (withdraw all).
- **Gale**: tempo. Soar flyers, Swift, Gust (reposition + strike now), Tailwind (extra strike), Thunderclap.
- **Stone**: defense. Bulwark / Mountain Giant (Ward), Mossback (Regen), Harden, Rockslide, Quake.

## Rivals (single-player ladder)
Each rival has a deck, a passive trait, an AI with its own priorities (aggression, caution, board, cards), and lines of dialogue.
1. **Pip the Kindler** (Ember/Gale): eager apprentice. Starts a mana ahead with only 22 life, plays recklessly and goes face.
2. **Old Marrow** (Stone/Tide): patient hermit. Starts with a Bulwark and values defense.
3. **Sable Quickwind** (Gale/Ember): smug duelist. Her first unit each turn gets Swift.
4. **Abbess Morrow** (Tide/Stone): serene control. Heals each turn and hoards cards.
5. **Grudge Ironroot** (Stone/Ember): gruff smith. Her units get +1 life, and she plays for board.
6. **The Hollow Archon** (all four): final boss. 40 life, draws 2 cards a turn, plays near-perfectly.

Beating a rival unlocks the next one and adds their rare card (Kindle, Ancient Shell, Skyblade, Still Waters, Magma Brute, Oblivion) to your decks of that element.

## The challenge curve
- Early rivals make mistakes (skill below 1 means they sometimes pick their second-best move).
- Later rivals have stronger traits, better decks and fewer mistakes, so you have to counter-pick elements and plan lanes.
- The AI looks one move ahead: it simulates each card and target, then both sides' strikes, and scores the position by its personality.

## Your deck
The Build deck screen (D on the rivals screen) edits one deck per element pair: 20–40 cards from those two elements plus the rares you've earned, up to 2 copies each. With no edits, the deck is 2 of everything (the old default).

## Game modes
- **Duel a rival**: the ladder above. Pick an unlocked rival and duel them.
- **Tournament** (T on the rivals screen): a round robin of you and 5 random rivals (the Archon joins once you've beaten them). 5 rounds, everyone plays everyone once (circle method). Win 3, draw 1; ties go to wins, then life margin. The other rivals' games are simulated from skill, life and element edge. Between rounds you see the standings and the next opponent, and can change elements and rebuild your deck. At the end the champion is crowned. Tournament duels are level: rivals have no traits and all start at 30 life (so the Archon draws one card a turn). They don't unlock rivals.

## Ideas for later
See ROADMAP.md for the full mechanics draft and backlog.
more keywords (Lifesteal, Taunt-like Provoke), a daily seeded "puzzle duel", and a rival who channels.

Sources: [Astral Masters (MobyGames)](https://www.mobygames.com/game/145409/astral-masters/), [PS2/Game Vortex review](https://ps2.psillustrated.com/gamevortex/soft_rev.php/2706), [Astral Heroes review](https://mmohuts.com/review/astral-heroes)
