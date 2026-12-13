# Sigilbound CLI

From the repo root, install the project dependencies and use the same Node version as the Vite app. The CLI loads the TypeScript engine directly on each invocation. It uses the engine’s setup, action, event, and result types, so rule and card changes in the game are picked up automatically.

```sh
npm run cli -- play --seed 7 --rival pip --record /tmp/sigilbound-duel.json
npm run cli -- replay /tmp/sigilbound-duel.json --trace
npm run cli -- scenario src/cli/examples/ward.json
npm run --silent cli -- simulate --seed 7 --count 100 --elements ember,tide --rival marrow --json
npm run --silent cli -- catalog --json
```

- **Play** lists numbered legal actions. Enter a number to act, or `q` to quit. The rival uses the game’s AI. A recording includes both sides’ actions, even if you quit early.
- **Replay** applies the recorded actions in order. An illegal action reports its position, the turn, and the current legal actions. JSON output includes the final engine state and legal actions. Add `--trace` for every engine event and its state snapshot.
- **Scenario** uses the same recording format and checks its `expect` object. Give it the smallest setup that reproduces the issue, then assert the values that matter. The Ward example uses two starting units to check where a lane attack lands.
- **Simulate** uses the selected AI profile on both sides. It reports outcomes for consecutive seeds, win rates over completed matches, average completed rounds, Attunes per turn, and any unfinished seeds. Add `--count 1 --record FILE` to save the actions for a particular match.

Pass `--setup FILE` to `play` or `simulate` for custom decks, starting units, or rule overrides. The file is a standalone [`DuelSetup`](../engine/types.ts). You can set `--seed` to override its seed. For short scenarios, use small decks and existing setup modifiers. Custom setups go straight to the duel engine and can use decks outside ladder deck-building limits.

## Recordings and assertions

A recording is a JSON object with `setup` containing a `DuelSetup`, and `actions` containing engine [`Action`](../engine/types.ts) objects. Array indexes and lane indexes are zero-based. A replay can stop at any point, including before the mulligan. To read a recording from stdin, use `replay -` or `scenario -`.

For scenarios, add an `expect` object whose keys are JSON Pointers into the replay report. For example, `"/state/e/slots/2/hp": 4` checks the rival unit in the third lane. Use `/result` for the outcome and `/trace` for per-action events. Values compare exactly, and missing values fail the assertion. The scenario runner always collects the trace for assertions. Pass `--trace` to include it in the output.

Use `npm run --silent cli -- … --json` for machine-readable output without npm’s banner. An exit status of `0` means success, `1` means a failed assertion or an unfinished run at the action limit, and `2` means an input or engine error. Recording paths must be new files.
