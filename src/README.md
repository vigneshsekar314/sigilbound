# Source layout and ownership

`npm run dev` for live development (Vite dev server). `npm run build` type-checks, builds one
self-contained HTML file into `dist/`, and copies it to the repo root as `index.html`. That file plays
from disk in any browser, from any static host, and in Game Vibes. `npm test` runs Vitest.
Use `npm run cli -- --help` for terminal duels and headless engine checks. [CLI guide](cli/README.md)

| Path | What | Who may change it |
|---|---|---|
| `src/platform/` | Host integration: palette (theme), storage, seeded rng, sound, leave | Orchestrator only |
| `src/engine/types.ts`, `config.ts` | **The contract**: duel state, actions, events, setup, result, rule numbers | Orchestrator only (agents may propose changes in their report) |
| `src/engine/index.ts` | Engine public API: signatures are contract; the rules agent implements the bodies | Rules agent (bodies only) |
| `src/engine/*` (other files) | Rules implementation, effects, AI | Rules agent |
| `src/data/` | Cards (static data), rivals, elements/keywords | Rules agent (content; keep the shapes) |
| `src/decks/index.ts` | Deck system public API: signatures are contract | Deck agent (bodies only) |
| `src/decks/*` (other files) | Deck rules, points, validation, storage, migration | Deck agent |
| `src/ui/deckbuilder/` | Deck builder and saved-deck slots screens (`DeckBuilderProps` is contract) | Deck agent |
| `src/app/`, `src/modes/`, `src/ui/` (rest), `src/styles/` | App shell, screens, duel UI, tournament, progress saves | UI agent |
| `src/ui/shared/` | `CardFace`, element icons | UI agent (keep props stable) |
| `src/campaign/` | Campaign rules: mage, levels, perks, rewards, shop, relics, saves (pure, no DOM) | Rules agent |
| `src/world/` | Overworld rules and region maps: movement, sight, NPCs, gate, quest (pure, no DOM) | Rules agent |
| `src/cli/` | Terminal play, deterministic replays, scenario checks and batch AI matches using the engine API | CLI tooling |

Rules of the road:
- `src/engine/` and `src/decks/` import nothing from React or the DOM.
- All randomness inside a duel comes from the state's `rngState`; elsewhere from `platform/rng`.
- Colours come only from CSS variables (`--background`, `--foreground`, `--accent`, `--ember`, ...).
- `legacy/` is the previous vanilla-JS game, kept as a behaviour reference until the port is done.
