// Card definitions, grouped by element.
'use strict';

// ---------- the cards ----------
const CARDS = {};
function card(id, el, name, cost, type, o = {}) {
  CARDS[id] = { id, el, name, cost, type, target: type === 'unit' ? 'lane' : 'none', kw: [], text: '', ...o };
}
// Ember — burn
card('e1', 'ember', 'Cinder Imp', 1, 'unit', { atk: 2, hp: 1 });
card('e2', 'ember', 'Spark', 1, 'spell', { target: 'any', text: 'Deal 2 damage to an enemy unit or the enemy mage.', cast: (g, s, t) => hit(g, t, 2) });
card('e3', 'ember', 'Flame Hound', 3, 'unit', { atk: 3, hp: 2, kw: ['swift'] });
card('e4', 'ember', 'Fireball', 4, 'spell', { target: 'any', text: p => `Deal ${3 + p} damage to an enemy unit or the enemy mage. (3 + Ember power)`, cast: (g, s, t) => hit(g, t, 3 + pw(g, s, 'ember')) });
card('e5', 'ember', 'Ash Drake', 5, 'unit', { atk: 4, hp: 4, text: 'Summon: deal 1 damage to every enemy unit.', summon: (g, s) => allUnits(g, foe(s)).forEach(l => damageUnit(g, foe(s), l, 1)) });
card('e6', 'ember', 'Inferno', 5, 'spell', { text: 'Deal 3 damage to EVERY unit, yours included.', cast: g => { for (const side of ['p', 'e']) allUnits(g, side).forEach(l => damageUnit(g, side, l, 3)); } });
card('e7', 'ember', 'Pyre Titan', 7, 'unit', { atk: 6, hp: 6, kw: ['pierce'] });
card('x_kindle', 'ember', 'Kindle', 0, 'spell', { sig: true, ramp: true, text: 'Gain 2 mana this turn. Your mage takes 2 damage.', cast: (g, s) => { g[s].mana += 2; damageMage(g, s, 2); } });
card('x_brute', 'ember', 'Magma Brute', 5, 'unit', { sig: true, atk: 5, hp: 5, text: 'Summon: deal 3 damage to the unit across.', summon: (g, s, l) => damageUnit(g, foe(s), l, 3) });
card('e8', 'ember', 'Ember Acolyte', 2, 'unit', { extra: true, atk: 2, hp: 3, text: 'Summon: deal 1 damage to the enemy mage.', summon: (g, s) => damageMage(g, foe(s), 1) });
card('e9', 'ember', 'Flare Lance', 2, 'spell', { extra: true, target: 'any', text: 'Deal 3 damage to an enemy unit or the enemy mage.', cast: (g, s, t) => hit(g, t, 3) });
card('e10', 'ember', 'Blaze Warden', 4, 'unit', { extra: true, atk: 4, hp: 4, kw: ['pierce'] });
card('e11', 'ember', 'Volcano Wyrm', 6, 'unit', { extra: true, atk: 6, hp: 5, text: 'Summon: deal 2 damage to the enemy mage.', summon: (g, s) => damageMage(g, foe(s), 2) });
// Tide — control
card('t1', 'tide', 'Brook Sprite', 2, 'unit', { atk: 1, hp: 3, text: 'Summon: draw a card.', summon: (g, s) => drawCards(g, s, 1) });
card('t2', 'tide', 'Chill', 1, 'spell', { target: 'enemyUnit', text: 'Deal 1 damage to an enemy unit and Freeze it: it skips its next strike.', cast: (g, s, t) => { freeze(g, t.s, t.lane); damageUnit(g, t.s, t.lane, 1); } });
card('t3', 'tide', 'Riptide', 2, 'spell', { target: 'enemyUnit', text: 'Withdraw an enemy unit: return it to its owner\'s hand.', cast: (g, s, t) => withdraw(g, t.s, t.lane) });
card('t4', 'tide', 'Mirror Pool', 3, 'spell', { text: 'Draw 2 cards.', cast: (g, s) => drawCards(g, s, 2) });
card('t5', 'tide', 'Tidecaller', 4, 'unit', { atk: 3, hp: 4, text: 'Summon: Freeze the unit across.', summon: (g, s, l) => freeze(g, foe(s), l) });
card('t6', 'tide', 'Leviathan', 6, 'unit', { atk: 5, hp: 8 });
card('t7', 'tide', 'Maelstrom', 6, 'spell', { text: 'Withdraw EVERY unit to its owner\'s hand (lost if that hand is full).', cast: g => { for (const side of ['p', 'e']) allUnits(g, side).forEach(l => withdraw(g, side, l)); } });
card('x_stillwaters', 'tide', 'Still Waters', 4, 'spell', { sig: true, text: 'Freeze every enemy unit and heal your mage 4.', cast: (g, s) => { allUnits(g, foe(s)).forEach(l => freeze(g, foe(s), l)); heal(g, s, 4); } });
card('t8', 'tide', 'Kelp Lurker', 2, 'unit', { extra: true, atk: 1, hp: 3, text: 'Summon: Freeze the unit across.', summon: (g, s, l) => freeze(g, foe(s), l) });
card('t9', 'tide', 'Undertow', 4, 'spell', { extra: true, target: 'enemyUnit', text: 'Deal 2 damage to an enemy unit. Draw a card.', cast: (g, s, t) => { damageUnit(g, t.s, t.lane, 2); drawCards(g, s, 1); } });
card('t10', 'tide', 'Coral Sentinel', 3, 'unit', { extra: true, atk: 2, hp: 4, text: 'Summon: heal your mage 2.', summon: (g, s) => heal(g, s, 2) });
card('t11', 'tide', 'Deep Oracle', 5, 'unit', { extra: true, atk: 3, hp: 5, text: 'Summon: draw a card.', summon: (g, s) => drawCards(g, s, 1) });
card('x_geyser', 'tide', 'Geyser', 3, 'spell', { sig: true, target: 'enemyUnit', text: 'Deal 3 damage to an enemy unit and Freeze the units beside it.', cast: (g, s, t) => { for (const l of [t.lane - 1, t.lane + 1]) if (l >= 0 && l < LANES) freeze(g, t.s, l); damageUnit(g, t.s, t.lane, 3); } });
// Gale — tempo
card('g1', 'gale', 'Wisp', 1, 'unit', { atk: 1, hp: 1, kw: ['soar'] });
card('g2', 'gale', 'Gust', 1, 'spell', { target: 'move', text: 'Move one of your units to an empty lane. It can strike this turn. Draw a card.', cast: (g, s, t) => { const u = g[s].lanes[t.from]; g[s].lanes[t.from] = null; g[s].lanes[t.lane] = u; u.sick = false; emit('summon', { s, lane: t.lane }); drawCards(g, s, 1); } });
card('g3', 'gale', 'Hawk Rider', 3, 'unit', { atk: 2, hp: 2, kw: ['swift', 'soar'] });
card('g4', 'gale', 'Thunderclap', 3, 'spell', { target: 'enemyUnit', text: 'Deal 2 damage to an enemy unit and to the units beside it.', cast: (g, s, t) => { for (const l of [t.lane - 1, t.lane, t.lane + 1]) if (l >= 0 && l < LANES) damageUnit(g, t.s, l, 2); } });
card('g5', 'gale', 'Tailwind', 4, 'spell', { text: 'All your units strike right now, even ones just summoned.', cast: (g, s) => { for (let i = 0; i < LANES; i++) attackLane(g, s, i, true); } });
card('g6', 'gale', 'Storm Roc', 5, 'unit', { atk: 4, hp: 4, kw: ['soar'] });
card('g7', 'gale', 'Tempest Djinn', 7, 'unit', { atk: 5, hp: 5, kw: ['soar', 'swift'] });
card('x_skyblade', 'gale', 'Skyblade', 3, 'unit', { sig: true, atk: 3, hp: 1, kw: ['soar', 'swift'] });
card('x_oblivion', 'gale', 'Oblivion', 5, 'spell', { sig: true, target: 'enemyUnit', text: 'Destroy an enemy unit.', cast: (g, s, t) => kill(g, t.s, t.lane) });
card('g8', 'gale', 'Zephyr Scout', 2, 'unit', { extra: true, atk: 3, hp: 1, kw: ['swift'] });
card('g9', 'gale', 'Updraft', 1, 'spell', { extra: true, target: 'ownUnit', text: 'Give one of your units +1 attack and Soar.', cast: (g, s, t) => { const u = g[s].lanes[t.lane]; u.atk += 1; if (!u.kw.includes('soar')) u.kw.push('soar'); emit('summon', { s, lane: t.lane }); } });
card('g10', 'gale', 'Cyclone', 4, 'spell', { extra: true, text: 'Deal 1 damage to every enemy unit. Draw a card.', cast: (g, s) => { allUnits(g, foe(s)).forEach(l => damageUnit(g, foe(s), l, 1)); drawCards(g, s, 1); } });
card('g11', 'gale', 'Gale Harrier', 4, 'unit', { extra: true, atk: 3, hp: 4, kw: ['soar'] });
card('x_squall', 'gale', 'Squall Kite', 2, 'unit', { sig: true, atk: 2, hp: 2, kw: ['soar'], text: 'Summon: draw a card.', summon: (g, s) => drawCards(g, s, 1) });
// Stone — defense
card('s1', 'stone', 'Pebble Golem', 1, 'unit', { atk: 1, hp: 3 });
card('s2', 'stone', 'Harden', 1, 'spell', { target: 'ownUnit', text: 'Give one of your units +1 attack and +3 life.', cast: (g, s, t) => { const u = g[s].lanes[t.lane]; u.atk += 1; u.hp += 3; u.maxHp += 3; emit('heal', { s, lane: t.lane, n: 3 }); } });
card('s3', 'stone', 'Bulwark', 2, 'unit', { atk: 0, hp: 6, kw: ['ward'] });
card('s4', 'stone', 'Mossback', 3, 'unit', { atk: 2, hp: 5, kw: ['regen'] });
card('s5', 'stone', 'Rockslide', 3, 'spell', { target: 'enemyUnit', text: p => `Deal ${2 + p} damage to an enemy unit. (2 + Stone power)`, cast: (g, s, t) => damageUnit(g, t.s, t.lane, 2 + pw(g, s, 'stone')) });
card('s6', 'stone', 'Quake', 5, 'spell', { text: 'Deal 2 damage to every enemy unit. Your units gain +2 life.', cast: (g, s) => { allUnits(g, foe(s)).forEach(l => damageUnit(g, foe(s), l, 2)); for (const l of allUnits(g, s)) { const u = g[s].lanes[l]; u.hp += 2; u.maxHp += 2; emit('heal', { s, lane: l, n: 2 }); } } });
card('s7', 'stone', 'Mountain Giant', 7, 'unit', { atk: 5, hp: 9, kw: ['ward'] });
card('x_shell', 'stone', 'Ancient Shell', 4, 'unit', { sig: true, atk: 1, hp: 7, kw: ['ward', 'regen'] });
card('s8', 'stone', 'Sapling', 2, 'unit', { extra: true, atk: 2, hp: 4, kw: ['regen'] });
card('s9', 'stone', 'Stoneskin', 3, 'spell', { extra: true, text: 'Your units gain +1 attack and +1 life.', cast: (g, s) => { for (const l of allUnits(g, s)) { const u = g[s].lanes[l]; u.atk += 1; u.hp += 1; u.maxHp += 1; emit('heal', { s, lane: l, n: 1 }); } } });
card('s10', 'stone', 'Crag Sentry', 4, 'unit', { extra: true, atk: 3, hp: 6, kw: ['ward'] });
card('s11', 'stone', 'Elder Treant', 6, 'unit', { extra: true, atk: 4, hp: 7, kw: ['regen'] });
card('x_cliff', 'stone', 'Cliffwarden', 5, 'unit', { sig: true, atk: 4, hp: 6, kw: ['ward'] });
