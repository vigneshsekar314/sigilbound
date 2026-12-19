// Elements and keywords: names, the element cycle, play-style blurbs, keyword reminder text.
import type { Element, Keyword, Species } from '../engine/types';

export const ELEMENTS: Element[] = ['ember', 'tide', 'gale', 'stone', 'frost', 'storm'];

export const ELEMENT_NAME: Record<Element, string> = { ember: 'Ember', tide: 'Tide', gale: 'Gale', stone: 'Stone', frost: 'Frost', storm: 'Storm' };

/**
 * The six-element wheel. a beats BEATS[a]: striking a unit of that element deals +rules.elementBeatBonus.
 * Tide > Ember > Gale > Stone > Frost > Storm > Tide. (Stone used to beat Tide; Frost and Storm now sit between.)
 */
export const BEATS: Record<Element, Element> = {
  tide: 'ember', ember: 'gale', gale: 'stone', stone: 'frost', frost: 'storm', storm: 'tide',
};

export const SPECIES_NAME: Record<Species, string> = { dwarf: 'Dwarf', elf: 'Elf', orc: 'Orc', beast: 'Beast', tidefolk: 'Tidefolk', ogre: 'Ogre', spirit: 'Spirit', verdant: 'Verdant', drake: 'Drake' };

export const SPECIES_STYLE: Record<Species, string> = {
  dwarf: 'Stone + Ember. Slow and tough: Shieldwall armour, and Dwarfs grow when you Attune.',
  elf: 'Gale + Tide. Precision: Volley picks its target; stronger with a full hand.',
  orc: 'Ember + Storm. Swarm: Warband attack for each Orc striking together; stronger when hurt.',
  beast: 'Gale + Stone + Frost. Midrange: Pack attack beside another Beast.',
  tidefolk: 'Tide + Frost + Storm. Tricky: Current effects that switch between Flow and Ebb.',
  ogre: 'Ember + Frost. Few, huge, expensive: Hunger grows them whenever any unit dies, and each fallen Ogre makes the next cheaper.',
  spirit: 'Gale + Storm. Fragile but stubborn: Echo returns each Spirit to your hand the first time it dies.',
  verdant: 'Stone + Tide. A board that refills itself: Seed leaves a Seedling wherever a Verdant unit falls.',
  drake: 'Gale + Storm. Expensive flyers that come in flights: Hoard makes each cheaper for every other Drake in your hand.',
};

export const ELEMENT_STYLE: Record<Element, string> = {
  ember: 'Reckless burn: big damage paid in life, Scorch that rises each turn, and Ashfall to tear down attunement.',
  tide: 'Attrition: Poison that ticks every turn, Reflect, and ebb-and-flow cards that change on odd and even rounds.',
  gale: 'Tempo: hand control, Recall units to replay them, move your units and push the enemy\'s.',
  stone: 'Walls and ramp: Ward, extra attunement, units that grow each turn.',
  frost: 'Lockdown: Freeze, Slow, then Shatter frozen units.',
  storm: 'Chaos: seeded chain damage and random bolts, paid for with Overload.',
};

export const KEYWORDS: Record<Keyword, { name: string; text: string }> = {
  swift: { name: 'Swift', text: 'Strikes at the end of the turn it is summoned.' },
  soar: { name: 'Soar', text: 'Flies over blockers and Ward to hit the mage. Only a Soar unit across can block it.' },
  ward: { name: 'Ward', text: 'Also guards the empty slots beside it: enemy strikes there hit this instead.' },
  regen: { name: 'Regen', text: 'Heals 2 at the start of your turn.' },
  pierce: { name: 'Pierce', text: "Damage beyond a blocker's life carries through to the mage." },
  shieldwall: { name: 'Shieldwall', text: 'Dwarf: +1 armour for each Dwarf beside it. Armour cuts each hit from a strike or card by that much.' },
  volley: { name: 'Volley', text: 'Elf: strikes the enemy unit it is aimed at, wherever it stands. Click it on your turn to aim. With nothing at its aim it strikes straight across.' },
  warband: { name: 'Warband', text: 'Orc: +1 attack for each other Orc striking this turn (max +3).' },
  pack: { name: 'Pack', text: 'Beast: +1 attack while beside another Beast.' },
  current: { name: 'Current', text: 'Tidefolk: its effect changes between Flow (odd rounds) and Ebb (even rounds).' },
  hunger: { name: 'Hunger', text: 'Ogre: grows +1/+1 whenever any other unit dies, on either side.' },
  echo: { name: 'Echo', text: 'Spirit: the first time it dies, its Echo (the same card, without Echo) returns to your hand.' },
  seed: { name: 'Seed', text: 'Verdant: when it dies, a 1/1 Seedling grows in its slot.' },
  hoard: { name: 'Hoard', text: 'Drake: costs 1 less for each other Drake in your hand (max 2).' },
  reflect: { name: 'Reflect', text: 'Enemy damage to it bounces back by half (rounded up) to the unit or mage that dealt it.' },
};

/** Rules terms that are not keywords, explained wherever card text mentions them. */
export const TERMS: Record<string, string> = {
  Scorch: 'Burns at the start of its owner’s turn, 1 more each time (max 5). Another Scorch adds 1.',
  Poison: 'Deals its stacks at the start of its owner’s turn until cleansed (max 5).',
  Flow: 'Flow on odd rounds, Ebb on even rounds. The duel header shows which.',
  Attunement: 'Permanent +1 max mana and +1 power in that element, from Attune or Stone ramp.',
};
