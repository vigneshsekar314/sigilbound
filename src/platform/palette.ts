// The theme palette. Game Vibes hands the desktop theme over in #palette=; without it (a plain
// browser) the fallback below is used. Every colour in the game comes from these CSS variables
// (--background, --foreground, --accent, --muted, --red, ... ) — never hard-code colours.
import { launchParam } from './params';

export interface Palette {
  mode: 'dark' | 'light';
  background: string; foreground: string; accent: string; muted: string;
  red: string; green: string; yellow: string; blue: string; magenta: string; cyan: string; orange: string;
}

const FALLBACK: Palette = {
  mode: 'dark',
  background: '#1a1b26', foreground: '#a9b1d6', accent: '#7aa2f7', muted: '#414868',
  red: '#f7768e', green: '#9ece6a', yellow: '#e0af68', blue: '#7aa2f7', magenta: '#ad8ee6', cyan: '#449dab', orange: '#eb927b',
};

function readPalette(): Palette {
  let given: Record<string, unknown> = {};
  try { given = JSON.parse(launchParam('palette') ?? '{}') as Record<string, unknown>; } catch { /* junk: use fallback */ }
  const palette: Palette = { ...FALLBACK };
  for (const key of Object.keys(FALLBACK) as (keyof Palette)[]) {
    const value = given[key];
    if (key === 'mode') { if (value === 'light' || value === 'dark') palette.mode = value; }
    else if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) palette[key] = value;
  }
  return palette;
}

export const PALETTE: Palette = readPalette();

/** Writes the palette to CSS variables on <html>. Call once at startup. */
export function applyPalette(root: HTMLElement = document.documentElement): void {
  for (const [key, value] of Object.entries(PALETTE)) root.style.setProperty(`--${key}`, value);
  root.dataset.mode = PALETTE.mode;
}
