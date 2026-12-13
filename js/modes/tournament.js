// Tournament mode: round-robin schedule, simulated matches, standings.
'use strict';

// ---------- tournament: a round robin of you and five random rivals ----------
// Six players, five rounds. Each round you duel one rival while the other four rivals play each other
// (decided by a weighted coin: skill, life and elements). Win 3 points, draw 1. Most points is champion.
const T_RIVALS = 5, T_ROUNDS = T_RIVALS;
let mode = saved.get('mode', 'duel') === 'tour' ? 'tour' : 'duel';
let tourWins = saved.get('tourWins', 0) | 0;
let abandonArm = false;
const validTour = t => (t && Array.isArray(t.ids) && t.ids.length === T_RIVALS && t.ids.every(i => NPCS[i]) && Array.isArray(t.rows) && t.rows.length === T_RIVALS + 1
  && Array.isArray(t.sched) && t.sched.length === T_ROUNDS && Number.isInteger(t.round) ? t : null);
let tour = validTour(saved.get('tour', null));
// Players are numbered 0 (you) to 5; ids[k-1] is the NPC index of player k.
function newTour() {
  const archonOk = !!progress.beaten[NPCS.length - 1];
  const pool = shuffle(NPCS.map((n, i) => i).filter(i => i < NPCS.length - 1 || archonOk));
  const ids = pool.slice(0, T_RIVALS), others = shuffle([1, 2, 3, 4, 5]), sched = [];
  // Circle method: you stay put, the rest rotate, so everyone meets everyone exactly once.
  for (let r = 0; r < T_ROUNDS; r++) {
    const ring = [0, ...others.slice(r), ...others.slice(0, r)];
    sched.push([[ring[0], ring[5]], [ring[1], ring[4]], [ring[2], ring[3]]]);
  }
  tour = { ids, sched, round: 0, results: [], done: false,
    rows: Array.from({ length: T_RIVALS + 1 }, () => ({ pts: 0, w: 0, d: 0, l: 0, life: 0 })) };
  saved.set('tour', tour);
  abandonArm = false;
}
const tName = k => (k === 0 ? 'You' : NPCS[tour.ids[k - 1]].short);
const tNpc = k => NPCS[tour.ids[k - 1]];
function tourOppPlayer() { const m = tour.sched[tour.round][0]; return m[0] === 0 ? m[1] : m[0]; }
const tourOpp = () => tour.ids[tourOppPlayer() - 1];
function standings() {
  return tour.rows.map((r, k) => ({ k, ...r })).sort((a, b) => b.pts - a.pts || b.w - a.w || b.life - a.life || a.k - b.k);
}
function record(a, b, res, lifeA, lifeB) {        // res: 1 a wins, 0 draw, -1 b wins
  const ra = tour.rows[a], rb = tour.rows[b];
  if (res > 0) { ra.pts += 3; ra.w++; rb.l++; } else if (res < 0) { rb.pts += 3; rb.w++; ra.l++; } else { ra.pts++; rb.pts++; ra.d++; rb.d++; }
  ra.life += lifeA - lifeB; rb.life += lifeB - lifeA;
}
function simMatch(a, b) {
  const na = tNpc(a), nb = tNpc(b);
  const edge = (x, y) => x.els.reduce((t, e) => t + y.els.filter(f => BEATS[e] === f).length, 0) / Math.max(1, x.els.length);
  const str = (x, y) => x.skill * 8 + edge(x, y) * 0.9;   // no traits or life bonuses in tournaments
  const pa = 1 / (1 + Math.exp(-(str(na, nb) - str(nb, na)) * 0.9));
  const roll = random();
  const res = roll < 0.07 ? 0 : random() < pa ? 1 : -1;
  const left = 2 + Math.floor(random() * 16);
  return { a, b, res, la: res > 0 ? left : 0, lb: res < 0 ? left : 0 };
}
// Called when your duel of the current round ends.
function tourRecord(result, life) {
  const opp = tourOppPlayer(), res = result === 'win' ? 1 : result === 'lose' ? -1 : 0;
  const mine = { a: 0, b: opp, res, la: Math.max(0, life), lb: res < 0 ? Math.max(1, g.e.hp) : 0 };
  const games = [mine, ...tour.sched[tour.round].slice(1).map(([a, b]) => simMatch(a, b))];
  for (const m of games) record(m.a, m.b, m.res, m.la, m.lb);
  tour.results.push(games);
  tour.round++;
  if (tour.round >= T_ROUNDS) {
    tour.done = true;
    if (standings()[0].k === 0) { tourWins++; saved.set('tourWins', tourWins); }
  }
  saved.set('tour', tour);
}
function standingsHTML(nextOpp = -1) {
  const top = standings()[0].pts;
  return `<table class="stand"><tr><th>#</th><th class="nm">PLAYER</th><th>W</th><th>D</th><th>L</th><th>+/−</th><th>PTS</th></tr>`
    + standings().map((r, i) => `<tr class="${r.k === 0 ? 'me' : ''} ${r.pts === top && top > 0 ? 'lead' : ''} ${r.k === nextOpp ? 'next' : ''}"><td>${i + 1}</td>
      <td class="nm">${r.k === 0 ? '<div class="portrait you">U</div>' : portrait(tNpc(r.k))}${tName(r.k)}</td>
      <td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.life > 0 ? '+' : ''}${r.life}</td><td><b>${r.pts}</b></td></tr>`).join('') + '</table>';
}
function resultsHTML(games) {
  return games.map(m => {
    if (m.res === 0) return `${tName(m.a)} drew with ${tName(m.b)}`;
    const [w, l] = m.res > 0 ? [m.a, m.b] : [m.b, m.a];
    return `<b class="${w === 0 ? 'w' : ''}">${tName(w)}</b> beat ${l === 0 ? '<b class="l">You</b>' : tName(l)}`;
  }).join(' · ');
}
function championHTML() {
  const s = standings(), c = s[0];
  return `<p class="champ">${c.k === 0 ? '<b>You are the champion!</b>' : `Champion: <b>${NPCS[tour.ids[c.k - 1]].name}</b>`} · ${c.pts} pts</p>`;
}
