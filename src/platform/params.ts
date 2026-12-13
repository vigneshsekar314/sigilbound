// Launch parameters from the URL hash. Game Vibes opens the game as index.html#palette=<theme JSON>;
// #seed=1 replays the same random sequence. Both are optional: a plain browser passes neither.
export function launchParam(name: string): string | null {
  return new URLSearchParams(location.hash.slice(1)).get(name);
}
