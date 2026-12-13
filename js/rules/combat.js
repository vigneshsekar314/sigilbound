// Turns and combat: summoning, casting, channeling, lane strikes, start of turn.
'use strict';

// ---------- turns, combat ----------
function makeUnit(g, s, id) {
  const d = CARDS[id], bonus = s === 'e' && traitOf(g) === 'stubborn' ? 1 : 0;
  return { id, el: d.el, atk: d.atk, hp: d.hp + bonus, maxHp: d.hp + bonus, kw: [...d.kw], sick: true, frozen: 0 };
}

function targetsFor(g, s, id) {
  const d = CARDS[id], me = g[s], o = foe(s), op = g[o], out = [];
  if (d.target === 'lane') me.lanes.forEach((u, l) => { if (!u) out.push({ s, lane: l }); });
  else if (d.target === 'enemyUnit') op.lanes.forEach((u, l) => { if (u) out.push({ s: o, lane: l }); });
  else if (d.target === 'ownUnit') me.lanes.forEach((u, l) => { if (u) out.push({ s, lane: l }); });
  else if (d.target === 'any') { op.lanes.forEach((u, l) => { if (u) out.push({ s: o, lane: l }); }); out.push({ s: o, mage: true }); }
  else if (d.target === 'move') me.lanes.forEach((u, f) => { if (u) me.lanes.forEach((v, l) => { if (!v) out.push({ s, from: f, lane: l }); }); });
  else out.push(null);
  return out;
}

function play(g, s, i, t) {
  const id = g[s].hand[i], d = CARDS[id];
  g[s].mana -= d.cost;
  g[s].hand.splice(i, 1);
  emit('play', { s, id });
  if (d.type === 'unit') {
    const u = makeUnit(g, s, id);
    if (s === 'e' && traitOf(g) === 'showboat' && !g.e.showboat) { u.sick = false; g.e.showboat = true; }
    g[s].lanes[t.lane] = u;
    emit('summon', { s, lane: t.lane });
    logLine(g, `${who(g, s)} summon${s === 'p' ? '' : 's'} ${d.name}.`);
    d.summon?.(g, s, t.lane);
  } else {
    logLine(g, `${who(g, s)} cast${s === 'p' ? '' : 's'} ${d.name}.`);
    d.cast(g, s, t);
  }
}

function channel(g, s, i) {
  const id = g[s].hand.splice(i, 1)[0];
  g[s].mana += 1;
  g[s].attune[CARDS[id].el]++;
  g[s].channeled = true;
  emit('channel', { s, id });
  logLine(g, `${who(g, s)} channel${s === 'p' ? '' : 's'} ${CARDS[id].name}: +1 mana, +1 ${EL_NAME[CARDS[id].el]} power.`);
}

const canStrike = u => u && !u.frozen && (!u.sick || u.kw.includes('swift')) && u.atk > 0;

// One unit strikes straight across. force (Tailwind) ignores resting but not frost.
function attackLane(g, s, i, force = false) {
  const me = g[s], o = foe(s), op = g[o], u = me.lanes[i];
  if (!u) return false;
  if (u.frozen) { if (!force) { u.frozen = 0; emit('thaw', { s, lane: i }); } return false; }
  if (!force && u.sick && !u.kw.includes('swift')) return false;
  if (u.atk <= 0) return false;
  let tl = -1;
  const across = op.lanes[i];
  if (u.kw.includes('soar')) { if (across && across.kw.includes('soar')) tl = i; }
  else if (across) tl = i;
  else for (const j of [i - 1, i + 1]) if (j >= 0 && j < LANES && op.lanes[j]?.kw.includes('ward')) { tl = j; break; }
  emit('attack', { s, lane: i });
  if (tl >= 0) {
    const target = op.lanes[tl];
    const dmg = u.atk + (BEATS[u.el] === target.el ? 1 : 0);
    const excess = damageUnit(g, o, tl, dmg);
    if (excess > 0 && u.kw.includes('pierce')) damageMage(g, o, excess);
  } else {
    damageMage(g, o, u.atk);
    logLine(g, `${CARDS[u.id].name} hits ${s === 'p' ? NPCS[g.npc].short : 'you'} for ${u.atk}.`);
  }
  return true;
}

function startTurn(g, s) {
  const side = g[s], npc = NPCS[g.npc];
  g.turn = s;
  side.maxMana = Math.min(MANA_MAX, side.maxMana + 1);
  side.mana = side.maxMana;
  side.channeled = false;
  side.showboat = false;
  for (const [l, u] of side.lanes.entries()) if (u && u.kw.includes('regen') && u.hp < u.maxHp) {
    const n = Math.min(2, u.maxHp - u.hp); u.hp += n; emit('heal', { s, lane: l, n });
  }
  if (s === 'e' && traitOf(g) === 'serene') heal(g, 'e', 1);
  drawCards(g, s, s === 'e' && traitOf(g) === 'ancient' ? 2 : 1);
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const baseCards = el => Object.values(CARDS).filter(c => c.el === el && !c.sig).map(c => c.id);
function deckFor(els, sigs, copies) {
  const ids = [];
  for (const el of els) for (const id of baseCards(el)) for (let k = 0; k < (CARDS[id].extra ? 1 : copies); k++) ids.push(id);
  for (const sig of sigs) if (els.includes(CARDS[sig].el)) ids.push(sig, sig);
  return shuffle(ids);
}
