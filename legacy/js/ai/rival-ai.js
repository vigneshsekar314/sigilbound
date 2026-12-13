// Rival AI: board evaluation and one-move lookahead, flavoured by personality.
'use strict';

// ---------- the rivals' minds: greedy one-card lookahead, flavoured by personality ----------
const lifeVal = h => h + Math.max(0, 12 - h) * 0.7;
const unitVal = u => 0.6 + u.atk * 1.1 + u.hp * 0.55 + (u.kw.includes('soar') ? u.atk * 0.5 : 0) + (u.kw.includes('ward') ? 1.2 : 0)
  + (u.kw.includes('regen') ? 1 : 0) + (u.kw.includes('pierce') ? 0.6 : 0) - (u.frozen ? u.atk * 0.5 : 0);
const boardVal = side => side.lanes.reduce((a, u) => a + (u ? unitVal(u) : 0), 0);
function scoreState(c, me, w) {
  const a = c[me], b = c[foe(me)];
  if (b.hp <= 0) return 1e4;
  if (a.hp <= 0) return -1e4;
  return w.life * lifeVal(a.hp) - w.face * lifeVal(b.hp) + w.board * (boardVal(a) - boardVal(b))
    + w.hand * (a.hand.length - b.hand.length * 0.6) + 0.3 * Object.values(a.attune).reduce((x, y) => x + y, 0);
}
// Score a position as it will stand after my strikes and then the reply strikes.
function evaluate(g, me, w) {
  SIM++;
  try {
    const c = clone(g);
    for (let i = 0; i < LANES; i++) attackLane(c, me, i);
    if (c[foe(me)].hp <= 0) return 1e4;
    for (const u of c[foe(me)].lanes) if (u) u.sick = false;
    for (let i = 0; i < LANES; i++) attackLane(c, foe(me), i);
    return scoreState(c, me, w);
  } finally { SIM--; }
}
function aiMoves(g, depth = 0) {
  const w = NPCS[g.npc].w, base = evaluate(g, 'e', w), moves = [];
  g.e.hand.forEach((id, i) => {
    const d = CARDS[id];
    if (d.cost > g.e.mana || (depth && d.ramp)) return;
    for (const t of targetsFor(g, 'e', id)) {
      let c;
      SIM++;
      try { c = clone(g); play(c, 'e', i, t); } finally { SIM--; }
      let sc = evaluate(c, 'e', w);
      if (d.ramp && !depth) sc = aiMoves(c, 1)[0]?.sc ?? -1e9;
      moves.push({ i, t, sc });
    }
  });
  return moves.filter(m => m.sc > base + 0.25).sort((a, b) => b.sc - a.sc);
}
