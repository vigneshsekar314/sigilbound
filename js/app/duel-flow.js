// Duel flow: the action queue, persisting, turn end and strikes, finishing a duel, AI turns.
'use strict';

function schedule(delay, fn) { if (!queue.length) qTimer = 0; queue.push({ delay, fn }); }
const busy = () => queue.length > 0;
let striking = false;
function persist() { if (!FIXED_SEED && g && !over && !striking) saved.set('state', g); }

function act(fn) {
  fx = [];
  fn();
  render();
  flushFx();
  persist();
  checkEnd();
  if (over) $('turn').textContent = '';
}

function checkEnd() {
  if (over || !g) return;
  if (g.p.hp > 0 && g.e.hp > 0) return;
  over = true;
  queue = [];
  const result = g.p.hp <= 0 && g.e.hp <= 0 ? 'draw' : g.e.hp <= 0 ? 'win' : 'lose';
  schedule(1.1, () => finishDuel(result));
}

function finishDuel(result) {
  const npc = NPCS[g.npc];
  if (!FIXED_SEED) saved.remove('state');
  savedDuel = null;
  let detail;
  if (g.tour && tour && !tour.done && tour.round + 1 === g.tour) return finishTourDuel(result, npc);
  if (result === 'win') {
    const first = !progress.beaten[g.npc];
    progress.beaten[g.npc] = true;
    saved.set('progress', progress);
    score = 100 * (g.npc + 1) + Math.max(0, g.p.hp) * 5 + Math.max(0, 25 - g.round) * 4;
    const sig = CARDS[npc.sig];
    detail = `${npc.short}: "${npc.lines.lose}"\nWon in ${g.round} round${g.round === 1 ? '' : 's'} with ${g.p.hp} life · Score ${score}`
      + (first ? `\nNew rare card for your ${EL_NAME[sig.el]} decks: ${sig.name}` : '')
      + (g.npc === 5 ? '\nThe Hollow Archon is sealed. You are the master of the four elements.' : '');
    if (g.npc < NPCS.length - 1 && first) sel.opp = g.npc + 1;
    saved.set('sel', sel);
    [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => sound(f, 0.35, 'triangle', f, 0.1), k * 110));
  } else {
    score = 0;
    detail = `${npc.short}: "${npc.lines.win}"\nTry elements that beat ${npc.els.map(e => EL_NAME[e]).join(' and ')}.`;
    sound(330, 0.5, 'sawtooth', 110, 0.08);
  }
  $('over-table').innerHTML = ''; $('to-ladder').innerHTML = 'Rivals &middot; Space'; $('rematch').hidden = false;
  endRound(result === 'win', { title: result === 'win' ? 'VICTORY' : result === 'draw' ? 'DRAW' : 'DEFEAT', detail });
}

function finishTourDuel(result, npc) {
  tourRecord(result, g.p.hp);
  score = result === 'win' ? 100 * (g.npc + 1) + Math.max(0, g.p.hp) * 5 + Math.max(0, 25 - g.round) * 4 : 0;
  const place = standings().findIndex(r => r.k === 0) + 1, pts = tour.rows[0].pts;
  const line = result === 'win' ? `${npc.short}: "${npc.lines.lose}"` : result === 'lose' ? `${npc.short}: "${npc.lines.win}"` : 'Both mages fall at once.';
  let title = result === 'win' ? 'VICTORY' : result === 'draw' ? 'DRAW' : 'DEFEAT';
  let detail = `${line}\nRound ${tour.round} of ${T_ROUNDS} · ${result === 'win' ? '+3' : result === 'draw' ? '+1' : '+0'} points · You: ${pts} pts, place ${place} of ${T_RIVALS + 1}`
    + `\nOther results: ${resultsHTML(tour.results.at(-1).slice(1)).replace(/<[^>]+>/g, '')}`;
  if (tour.done) {
    const champ = standings()[0];
    title = champ.k === 0 ? 'CHAMPION' : 'TOURNAMENT OVER';
    detail = `${line}\n${champ.k === 0 ? `You win the tournament with ${champ.pts} points!` : `${tNpc(champ.k).name} wins the tournament with ${champ.pts} points. You finish ${place}${['st', 'nd', 'rd'][place - 1] || 'th'}.`}`;
  }
  $('over-table').innerHTML = (tour.done ? championHTML() : '') + standingsHTML(tour.done ? -1 : tourOppPlayer());
  $('to-ladder').innerHTML = tour.done ? 'Back &middot; Space' : 'Next round &middot; Space';
  $('rematch').hidden = true;
  if (result === 'win' || (tour.done && standings()[0].k === 0)) [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => sound(f, 0.35, 'triangle', f, 0.1), k * 110));
  else sound(330, 0.5, 'sawtooth', 110, 0.08);
  endRound(result === 'win', { title, detail });
}

function endTurn(s) {
  if (over) return;
  selected = null; pendingFrom = null; channelMode = false;
  striking = true;
  if (s === 'p') render();
  schedule(0.25, () => strikeFrom(s, 0));
}
function strikeFrom(s, i) {
  if (over) return;
  const side = g[s];
  let j = i;
  for (; j < LANES; j++) {
    const u = side.lanes[j];
    if (!u) continue;
    if (u.frozen) { act(() => attackLane(g, s, j)); continue; }   // thaws, skipping its strike
    if (canStrike(u)) break;
  }
  if (j >= LANES) return schedule(0.3, () => finishTurn(s));
  act(() => attackLane(g, s, j));
  schedule(0.45, () => strikeFrom(s, j + 1));
}
function finishTurn(s) {
  if (over) return;
  striking = false;
  act(() => {
    for (const u of g[s].lanes) if (u) u.sick = false;
    if (s === 'e') g.round++;
    startTurn(g, foe(s));
  });
  if (over) return;
  if (foe(s) === 'e') { aiSteps = 0; schedule(0.8, aiStep); }
  else { sound(523, 0.08, 'triangle', 523, 0.08); setTimeout(() => sound(784, 0.12, 'triangle', 784, 0.08), 90); cursor = 'hand0'; render(); }
}
function aiStep() {
  if (over || !g || g.turn !== 'e') return;
  const moves = aiSteps++ < 12 ? aiMoves(g) : [];
  if (!moves.length) return endTurn('e');
  let m = moves[0];
  if (moves.length > 1 && random() > NPCS[g.npc].skill) m = moves[1];
  const d = CARDS[g.e.hand[m.i]];
  act(() => play(g, 'e', m.i, m.t));
  if (d.cost >= 5) maybeSay('big');
  schedule(1.15, aiStep);
}
