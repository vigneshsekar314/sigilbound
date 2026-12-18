// Elements and keywords: names, the element cycle, play-style blurbs, keyword reminder text.
import type { Element, Keyword } from '../engine/types';

export const ELEMENTS: Element[] = ['ember', 'tide', 'gale', 'stone', 'frost', 'storm'];

export const ELEMENT_NAME: Record<Element, string> = { ember: 'Ember', tide: 'Tide', gale: 'Gale', stone: 'Stone', frost: 'Frost', storm: 'Storm' };

/**
 * The six-element wheel. a beats BEATS[a]: striking a unit of that element deals +rules.elementBeatBonus.
 * Tide > Ember > Gale > Stone > Frost > Storm > Tide. (Stone used to beat Tide; Frost and Storm now sit between.)
 */
export const BEATS: Record<Element, Element> = {
  tide: 'ember', ember: 'gale', gale: 'stone', stone: 'frost', frost: 'storm', storm: 'tide',
};

export const ELEMENT_STYLE: Record<Element, string> = {
  ember: 'Burn: direct damage, board wipes, raw power.',
  tide: 'Control: freeze, withdraw, card draw.',
  gale: 'Tempo: Swift, Soar, repositioning.',
  stone: 'Defense: Ward walls, Regen, growth.',
  frost: 'Lockdown: Freeze, Slow, then Shatter frozen units.',
  storm: 'Chaos: seeded chain damage and random bolts, paid for with Overload.',
};

export const KEYWORDS: Record<Keyword, { name: string; text: string }> = {
  swift: { name: 'Swift', text: 'Strikes at the end of the turn it is summoned.' },
  soar: { name: 'Soar', text: 'Flies over blockers and Ward to hit the mage. Only a Soar unit across can block it.' },
  ward: { name: 'Ward', text: 'Also guards the empty slots beside it: enemy strikes there hit this instead.' },
  regen: { name: 'Regen', text: 'Heals 2 at the start of your turn.' },
  pierce: { name: 'Pierce', text: "Damage beyond a blocker's life carries through to the mage." },
};
