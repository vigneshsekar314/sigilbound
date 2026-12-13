// Title screen: rival ladder, tournament panel, element choice.
'use strict';

// ---------- the title screen: rivals and elements ----------
function renderLadder() {
  sel.opp = Math.min(sel.opp, NPCS.findLastIndex((n, i) => unlocked(i)));
  $('ladder').innerHTML = NPCS.map((n, i) => {
    const open = unlocked(i);
    return `<button class="rival ${i === sel.opp ? 'on' : ''} ${open ? '' : 'locked'}" data-rival="${i}" ${open ? '' : 'disabled'}>
      <span class="dim">${i + 1}</span>${open ? portrait(n) : '<div class="portrait sealed">?</div>'}
      <span class="rtext"><b>${open ? n.name : 'Sealed rival'}</b><small>${open ? `${n.title} · ${n.traitText}` : 'Defeat the rival above to break the seal.'}</small></span>
      <span class="rels">${open ? n.els.map(e => `<span class="chip el-${e}">${ICON[e]}</span>`).join('') : ''}</span>
      <span class="rbeat">${progress.beaten[i] ? 'beaten' : ''}</span></button>`;
  }).join('');
  $('els').innerHTML = ELS.map((e, k) => `<button class="elbtn el-${e} ${sel.els.includes(e) ? 'on' : ''}" data-el="${e}">
    <span class="elhead"><span class="chip el-${e}">${ICON[e]}</span><b>${k + 1} · ${EL_NAME[e]}</b></span><small>${EL_STYLE[e]}</small></button>`).join('');
  const tm = mode === 'tour', live = tm && tour && !tour.done;
  $('title').classList.toggle('tmode', tm);
  $('mode-duel').classList.toggle('on', !tm); $('mode-tour').classList.toggle('on', tm);
  $('foot-rival').hidden = tm; $('foot-cont').hidden = tm;
  if (tm) renderTour();
  const rival = NPCS[live ? tourOpp() : sel.opp], notes = [];
  for (const m of sel.els) for (const r of rival.els) {
    if (BEATS[m] === r) notes.push(`<span class="good">your ${EL_NAME[m]} beats their ${EL_NAME[r]}</span>`);
    if (BEATS[r] === m) notes.push(`<span class="bad">their ${EL_NAME[r]} beats your ${EL_NAME[m]}</span>`);
  }
  const n = sel.els.length === 2 ? deckSize(deckCounts(sel.els)) : 0, custom = sel.els.length === 2 && !!decks[pairKey(sel.els)];
  $('matchup').innerHTML = sel.els.length !== 2 ? 'Choose two elements for your deck.'
    : `Deck: ${sel.els.map(e => EL_NAME[e]).join(' + ')} · ${custom ? 'custom, ' : ''}<span class="${n < DECK_MIN ? 'bad' : ''}">${n} cards${n < DECK_MIN ? ` (needs ${DECK_MIN})` : ''}</span> ${tm && !live ? '' : ` · vs ${rival.short}: ${notes.join(', ') || 'no elemental edge either way'}`}`;
  $('duel').disabled = !canDuel() && !(tm && !live);
  const resumable = live && savedDuel && savedDuel.tour === tour.round + 1;
  $('duel').innerHTML = !tm ? 'Duel &middot; Space' : !live ? 'Start tournament &middot; Space' : `${resumable ? 'Resume' : 'Fight'} round ${tour.round + 1} vs ${rival.short} &middot; Space`;
  $('tour-new').innerHTML = abandonArm ? 'Press N again to abandon' : 'New tournament &middot; N';
  $('tour-new').hidden = !live;
  $('deck-btn').disabled = sel.els.length !== 2;
  $('cont').hidden = !savedDuel || tm;
  if (savedDuel) $('cont').textContent = `Continue vs ${NPCS[savedDuel.npc].short}`;
  const wins = progress.beaten.filter(Boolean).length;
  $('record').textContent = `Rivals beaten ${wins}/${NPCS.length} · Tournaments won ${tourWins} · Best duel ${best === null ? '—' : formatScore(best)}`;
}
function renderTour() {
  const v = $('tour-view');
  if (!tour) {
    v.className = 'solo';
    v.innerHTML = `<div class="tcard"><b>Round-robin tournament</b><div class="small" style="margin:6px 0 0">You and ${T_RIVALS} random rivals each play everyone once: ${T_ROUNDS} rounds.
      Win 3 points, draw 1. Before every round you can change your elements and rebuild your deck to counter the next opponent.
      The other rivals duel each other off-stage. Most points at the end is crowned champion.</div></div>`;
    return;
  }
  v.className = '';
  if (tour.done) {
    v.innerHTML = `<div>${championHTML()}${standingsHTML()}</div><div class="tcard"><b>Tournament complete</b>
      <div class="tres">${tour.results.map((g2, r) => `Round ${r + 1}: ${resultsHTML(g2)}`).join('<br>')}</div>
      <div class="small" style="margin:8px 0 0">Press Space for a new tournament with new random rivals.</div></div>`;
    return;
  }
  const o = tourOpp(), n = NPCS[o], last = tour.results.at(-1);
  v.innerHTML = `<div>${standingsHTML(tourOppPlayer())}</div>
    <div class="tcard"><small>ROUND ${tour.round + 1} OF ${T_ROUNDS} · NEXT OPPONENT</small>
      <div class="thead">${portrait(n)}<div><b>${n.name}</b> <span class="rels">${n.els.map(e => `<span class="chip el-${e}">${ICON[e]}</span>`).join('')}</span><br><small>${n.title} · 30 life</small></div></div>
      <div class="small dim" style="margin:6px 0 0">Tournament rules: no traits, every mage starts at 30 life.</div>
      ${last ? `<div class="tres"><small>Last round:</small> ${resultsHTML(last)}</div>` : ''}
      <div class="small dim" style="margin:6px 0 0">Tune your elements and deck below, then fight.</div></div>`;
}
function setMode(m) { mode = m; saved.set('mode', mode); abandonArm = false; sound(560, 0.05, 'triangle', 620, 0.05); renderLadder(); }
function dropTourSave() { if (savedDuel && savedDuel.tour) { savedDuel = null; if (!FIXED_SEED) saved.remove('state'); } }
function startDuel() {
  if (mode === 'tour') {
    if (!tour || tour.done) { dropTourSave(); newTour(); sound(660, 0.1, 'triangle', 880, 0.08); renderLadder(); return; }
    if (!canDuel()) return;
    if (savedDuel && savedDuel.tour === tour.round + 1) resume = true;
  } else if (!canDuel()) return;
  startRound();
}
function abandonTour() {
  if (!tour || tour.done) return;
  if (!abandonArm) { abandonArm = true; renderLadder(); return; }
  dropTourSave(); tour = null; saved.remove('tour'); abandonArm = false; renderLadder();
}
function selectRival(i) { if (i >= 0 && i < NPCS.length && unlocked(i)) { sel.opp = i; saved.set('sel', sel); sound(600, 0.04, 'triangle', 640, 0.05); renderLadder(); } }
function toggleEl(e) {
  if (sel.els.includes(e)) sel.els = sel.els.filter(x => x !== e);
  else { sel.els.push(e); if (sel.els.length > 2) sel.els.shift(); }
  saved.set('sel', sel);
  sound(500, 0.05, 'triangle', 560, 0.05);
  renderLadder();
}
function toLadder() { renderLadder(); show('title'); }
const canDuel = () => sel.els.length === 2 && deckSize(deckCounts(sel.els)) >= DECK_MIN;
