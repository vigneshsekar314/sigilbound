// Elements: names, the element cycle and keywords. Pure data, no DOM.
'use strict';

const LANES = 5, HAND_MAX = 8, MANA_MAX = 10;
const ELS = ['ember', 'tide', 'gale', 'stone'];
const EL_NAME = { ember: 'Ember', tide: 'Tide', gale: 'Gale', stone: 'Stone' };
const BEATS = { tide: 'ember', ember: 'gale', gale: 'stone', stone: 'tide' };
const EL_STYLE = {
  ember: 'Burn: direct damage, board wipes, raw power.',
  tide: 'Control: freeze, withdraw, card draw.',
  gale: 'Tempo: Swift, Soar, repositioning.',
  stone: 'Defense: Ward walls, Regen, growth.',
};
const KW = {
  swift: ['Swift', 'Strikes at the end of the turn it is summoned.'],
  soar: ['Soar', 'Flies over blockers and Ward to hit the mage. Only a Soar unit across can block it.'],
  ward: ['Ward', 'Also guards the empty lanes beside it: enemy strikes there hit this instead.'],
  regen: ['Regen', 'Heals 2 at the start of your turn.'],
  pierce: ['Pierce', 'Damage beyond a blocker\'s life carries through to the mage.'],
};
