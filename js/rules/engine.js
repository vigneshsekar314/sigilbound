// Rules engine primitives: pure functions on the plain, saveable duel object (damage, heal, freeze, draw).
'use strict';

// ---------- the rules engine: pure functions on a plain, saveable duel object ----------
let SIM = 0, fx = [];
const emit = (type, data = {}) => { if (!SIM) fx.push({ type, ...data }); };
const foe = s => (s === 'p' ? 'e' : 'p');
const clone = o => JSON.parse(JSON.stringify(o));
const allUnits = (g, s) => g[s].lanes.map((u, i) => (u ? i : -1)).filter(i => i >= 0);
const pw = (g, s, el) => g[s].attune[el] + g[s].lanes.filter(u => u && u.el === el).length;
// Tournament duels are level: every rival has 30 life and no trait.
const traitOf = g => (g.tour ? null : NPCS[g.npc].trait);
const who = (g, s) => (s === 'p' ? 'You' : NPCS[g.npc].short);
function logLine(g, text) { if (SIM) return; g.log.push(text); if (g.log.length > 40) g.log.shift(); }

function damageUnit(g, s, l, n) {
  const u = g[s].lanes[l];
  if (!u || n <= 0) return 0;
  const excess = Math.max(0, n - u.hp);
  u.hp -= n;
  emit('dmg', { s, lane: l, n });
  if (u.hp <= 0) kill(g, s, l);
  return excess;
}
function kill(g, s, l) {
  const u = g[s].lanes[l];
  if (!u) return;
  g[s].lanes[l] = null;
  emit('die', { s, lane: l });
  logLine(g, `${who(g, s) === 'You' ? 'Your' : who(g, s) + '\'s'} ${CARDS[u.id].name} falls.`);
}
function damageMage(g, s, n) { if (n > 0) { g[s].hp -= n; emit('dmg', { s, mage: true, n }); } }
function heal(g, s, n) {
  const before = g[s].hp;
  g[s].hp = Math.min(g[s].maxHp, g[s].hp + n);
  if (g[s].hp > before) emit('heal', { s, mage: true, n: g[s].hp - before });
}
function freeze(g, s, l) { const u = g[s].lanes[l]; if (u) { u.frozen = 1; emit('freeze', { s, lane: l }); } }
function withdraw(g, s, l) {
  const u = g[s].lanes[l];
  if (!u) return;
  g[s].lanes[l] = null;
  if (g[s].hand.length < HAND_MAX) g[s].hand.push(u.id);
  emit('withdraw', { s, lane: l });
}
const hit = (g, t, n) => (t.mage ? damageMage(g, t.s, n) : damageUnit(g, t.s, t.lane, n));
function drawCards(g, s, n) {
  for (let k = 0; k < n; k++) {
    const side = g[s];
    if (!side.deck.length) {
      side.fatigue++;
      damageMage(g, s, side.fatigue);
      logLine(g, `${who(g, s)}: deck empty, ${side.fatigue} fatigue damage.`);
      continue;
    }
    const id = side.deck.pop();
    if (side.hand.length >= HAND_MAX) logLine(g, `${who(g, s)}: hand full, ${CARDS[id].name} burns away.`);
    else side.hand.push(id);
  }
}
