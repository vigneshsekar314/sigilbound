// Elements and keywords: names, the element cycle, play-style blurbs, keyword reminder text.
import type { Element, Keyword } from '../engine/types';

export const ELEMENTS: Element[] = ['ember', 'tide', 'gale', 'stone'];

export const ELEMENT_NAME: Record<Element, string> = { ember: 'Ember', tide: 'Tide', gale: 'Gale', stone: 'Stone' };

/** a beats BEATS[a]: striking a unit of that element deals +rules.elementBeatBonus. */
export const BEATS: Record<Element, Element> = { tide: 'ember', ember: 'gale', gale: 'stone', stone: 'tide' };

export const ELEMENT_STYLE: Record<Element, string> = {
  ember: 'Burn: direct damage, board wipes, raw power.',
  tide: 'Control: freeze, withdraw, card draw.',
  gale: 'Tempo: Swift, Soar, repositioning.',
  stone: 'Defense: Ward walls, Regen, growth.',
};

export const KEYWORDS: Record<Keyword, { name: string; text: string }> = {
  swift: { name: 'Swift', text: 'Strikes at the end of the turn it is summoned.' },
  soar: { name: 'Soar', text: 'Flies over blockers and Ward to hit the mage. Only a Soar unit across can block it.' },
  ward: { name: 'Ward', text: 'Also guards the empty slots beside it: enemy strikes there hit this instead.' },
  regen: { name: 'Regen', text: 'Heals 2 at the start of your turn.' },
  pierce: { name: 'Pierce', text: "Damage beyond a blocker's life carries through to the mage." },
};
