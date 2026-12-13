// three.js backdrop (drifting elemental motes) and the build/resized frame hooks.
'use strict';

// ---------- three.js backdrop: drifting elemental motes ----------
let motes, moteSpeed, burstPts, burstVel, burstLife = 0;
function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function build() {
  scene.fog = null;
  const light = PALETTE.mode === 'light', tex = dotTexture(), bg = new THREE.Color(PALETTE.background);
  const N = 240, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  moteSpeed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set([(random() - 0.5) * 80, (random() - 0.5) * 50, (random() - 0.5) * 20 - 6], i * 3);
    const c = new THREE.Color(EL_COLOR[ELS[i % 4]]).lerp(bg, light ? 0.3 : 0.15);
    col.set([c.r, c.g, c.b], i * 3);
    moteSpeed[i] = 0.4 + random() * 1.2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  motes = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.1, map: tex, vertexColors: true, transparent: true, opacity: light ? 0.45 : 0.55, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending }));
  scene.add(motes);
  const B = 140, bgeo = new THREE.BufferGeometry();
  bgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B * 3), 3));
  burstVel = new Float32Array(B * 3);
  burstPts = new THREE.Points(bgeo, new THREE.PointsMaterial({ size: 1.4, map: tex, transparent: true, opacity: 0, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending }));
  scene.add(burstPts);

  // The DOM board: one delegated listener for clicks, hover and right-click.
  const ge = $('game');
  ge.addEventListener('click', e => { const s = e.target.closest('[data-slot]'); if (s) { kb = false; activate(s.dataset.slot); } });
  ge.addEventListener('contextmenu', e => { e.preventDefault(); cancelSel(); });
  ge.addEventListener('mouseover', e => { const s = e.target.closest('[data-slot]'); if (s && s.dataset.slot !== hoverSlot) { hoverSlot = s.dataset.slot; if (!kb) showInfo(hoverSlot); } });
  ge.addEventListener('mousemove', () => { if (kb) { kb = false; render(); } });
  $('title').addEventListener('click', e => {
    const r = e.target.closest('[data-rival]'), el = e.target.closest('[data-el]');
    if (r) selectRival(+r.dataset.rival);
    else if (el) toggleEl(el.dataset.el);
    else if (e.target.id === 'duel') startDuel();
    else if (e.target.id === 'mode-duel') setMode('duel');
    else if (e.target.id === 'mode-tour') setMode('tour');
    else if (e.target.id === 'tour-new') abandonTour();
    else if (e.target.id === 'deck-btn') toggleBuilder(true);
    else if (e.target.id === 'cont' && savedDuel) { resume = true; startRound(); }
    else if (e.target.id === 'rules-btn') toggleRules(true);
  });
  $('over').addEventListener('click', e => { if (e.target.id === 'to-ladder') toLadder(); else if (e.target.id === 'rematch' && !(g && g.tour)) startRound(); });
  $('rules').addEventListener('click', () => toggleRules(false));
  $('builder').addEventListener('click', e => {
    const t = e.target.closest('[data-card]'), b = e.target.closest('[data-save],[data-load],[data-del]');
    if (b) { const d = b.dataset; if (d.save) saveSlot(+d.save); else if (d.load) loadSlot(+d.load); else deleteSlot(+d.del); }
    else if (e.target.id === 'b-slots') setSlotView(!slotView);
    else if (t) { bKb = false; if (t.closest('#decklist')) removeCard(t.dataset.card); else addCard(t.dataset.card); }
    else if (e.target.id === 'b-default') { delete decks[pairKey(sel.els)]; saved.set('decks', decks); renderBuilder(); }
    else if (e.target.id === 'b-clear') { decks[pairKey(sel.els)] = {}; saved.set('decks', decks); renderBuilder(); }
    else if (e.target.id === 'b-done' || e.target.id === 'builder') toggleBuilder(false);
  });
  $('slots').addEventListener('keydown', e => {
    if (!(e.target instanceof HTMLInputElement)) return;
    if (e.key === 'Enter') { e.preventDefault(); saveSlot(+e.target.dataset.name); }
    else if (e.key === 'Escape') e.target.blur();
  });
  $('builder').addEventListener('contextmenu', e => { e.preventDefault(); const t = e.target.closest('[data-card]'); if (t) { bKb = false; removeCard(t.dataset.card); } });
  // Clicks on the board are not on the canvas, so wake the sound with a harmless key the frame listens for.
  document.addEventListener('pointerdown', () => pressKey('F24'), true);
  for (const id of ['rules-body', 'help-body']) $(id).innerHTML = RULES_HTML;
  $('wheel').innerHTML = ['tide', 'ember', 'gale', 'stone', 'tide'].map(e => `<span class="chip el-${e}">${ICON[e]}</span>`).join('&gt;') + '<span class="small">&nbsp;+1</span>';
  renderLadder();
}

function resized() {
  camera.position.set(0, 0, 32);
  camera.lookAt(0, 0, 0);
}

function burst(color) {
  const p = burstPts.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, 0, 1, 0);
    const a = random() * Math.PI * 2, z = random() * 2 - 1, r = Math.sqrt(1 - z * z), sp = 8 + random() * 14;
    burstVel.set([Math.cos(a) * r * sp, Math.sin(a) * r * sp * 0.7, z * sp * 0.4], i * 3);
  }
  p.needsUpdate = true;
  burstPts.material.color.set(color);
  burstLife = 1;
}
