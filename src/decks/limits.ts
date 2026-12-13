// Deck-building limits (ROADMAP §2.3b). Re-exported from ./index; kept in their own module so the
// other deck files can import them without an import cycle through index.ts.
export const DECK_MIN = 20;
export const DECK_MAX = 40;
export const MAX_COPIES = 3;
export const MAX_ELEMENTS = 3;
export const DECK_SLOTS = 8;
/** Longest deck name the builder accepts. */
export const NAME_MAX = 24;
