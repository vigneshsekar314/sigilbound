// Frame hooks the loop calls: reset, update, draw, screenInput.
'use strict';

function reset() {
  queue = []; over = false; striking = false; selected = null; pendingFrom = null; channelMode = false; aiSteps = 0;
  toggleRules(false);
  builderOpen = false; $('builder').classList.remove('show');
  if (resume && savedDuel) g = clone(savedDuel);
  else {
    if (sel.els.length !== 2) sel.els = ['tide', 'ember'];
    if (!unlocked(sel.opp)) sel.opp = 0;
    if (mode === 'tour' && tour && !tour.done) { g = newDuel(tourOpp(), sel.els, tour.round + 1); }
    else g = newDuel(sel.opp, sel.els);
  }
  resume = false;
  score = 0;
  cursor = 'hand0';
  $('bubble').classList.remove('show');
  if (g.turn === 'e') schedule(0.8, aiStep);
  render();
}

function update(dt) {
  if (!g) return;
  if (!g.greeted) { g.greeted = true; say('greet'); }
  if (queue.length) { qTimer += dt; if (qTimer >= queue[0].delay) { qTimer = 0; queue.shift().fn(); } }
  if (wasPressed('help')) toggleRules(!rulesOpen);
  if (rulesOpen) { if (wasPressed('action') || wasPressed('cancel')) toggleRules(false); return; }
  if (wasPressed('cancel')) cancelSel();
  if (wasPressed('left')) moveCursor(-1, 0);
  if (wasPressed('right')) moveCursor(1, 0);
  if (wasPressed('up')) moveCursor(0, -1);
  if (wasPressed('down')) moveCursor(0, 1);
  if (wasPressed('action')) { if (!kb) { kb = true; render(); } else activate(cursor); }
  if (wasPressed('endturn')) activate('end');
  if (wasPressed('channel')) activate('channel');
  for (let k = 1; k <= 8; k++) if (wasPressed('h' + k)) activate('hand' + (k - 1));
}

function draw(dt) {
  clock += dt;
  if (state !== 'help') lastNonHelp = state;
  $('game').classList.toggle('hidden', !g || (state === 'help' ? lastNonHelp : state) === 'title');
  if (bubbleT > 0 && state !== 'paused') { bubbleT -= dt; if (bubbleT <= 0) $('bubble').classList.remove('show'); }
  if (msgT >= 90 && selected === null && !channelMode) msgT = 0;
  if (msgT > 0 && msgT < 90) msgT -= dt;
  if (msgT <= 0 && $('msg').textContent) $('msg').textContent = '';
  const p = motes.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i) + moteSpeed[i] * dt * 0.8;
    if (y > 26) y = -26;
    p.setY(i, y);
    p.setX(i, p.getX(i) + Math.sin(clock * 0.3 + i) * dt * 0.3);
  }
  p.needsUpdate = true;
  if (burstLife > 0) {
    burstLife = Math.max(0, burstLife - dt * 0.9);
    const b = burstPts.geometry.attributes.position;
    for (let i = 0; i < b.count; i++) b.setXYZ(i, b.getX(i) + burstVel[i * 3] * dt, b.getY(i) + burstVel[i * 3 + 1] * dt, b.getZ(i) + burstVel[i * 3 + 2] * dt);
    b.needsUpdate = true;
    burstPts.material.opacity = burstLife * (PALETTE.mode === 'light' ? 0.6 : 0.9);
  }
}

function screenInput(code) {
  if (state === 'title') {
    if (code === 'KeyT') { setMode(mode === 'tour' ? 'duel' : 'tour'); return true; }
    if (code === 'KeyN' && mode === 'tour') { if (tour && !tour.done) abandonTour(); else startDuel(); return true; }
    if (code === 'Space' || code === 'Enter') { startDuel(); return true; }
    if (mode === 'tour' && ['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS', 'KeyC'].includes(code)) return true;
    if (code === 'ArrowUp' || code === 'KeyW') { selectRival(sel.opp - 1); return true; }
    if (code === 'ArrowDown' || code === 'KeyS') { selectRival(sel.opp + 1); return true; }
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
    if (n >= 0) { toggleEl(ELS[n]); return true; }
    if (code === 'KeyC' && savedDuel) { resume = true; startRound(); return true; }
    if (code === 'KeyD') { toggleBuilder(true); return true; }
    if ((code === 'Space' || code === 'Enter') && !canDuel()) return true;
    return false;
  }
  if (code === 'Space' || code === 'Enter') { toLadder(); return true; }
  if (code === 'KeyR') { if (!(g && g.tour)) startRound(); return true; }
  return false;
}
