// Deck builder screen.
'use strict';

// ---------- the deck builder ----------
function toggleBuilder(open) {
  builderOpen = open && sel.els.length === 2; bKb = false;
  if (!builderOpen) setSlotView(false);
  $('builder').classList.toggle('show', builderOpen);
  if (builderOpen) renderBuilder(); else renderLadder();
}
function renderBuilder() {
  const pool = poolFor(sel.els), c = deckCounts(sel.els), n = deckSize(c);
  bCursor = Math.max(0, Math.min(bCursor, pool.length - 1));
  $('b-els').innerHTML = sel.els.map(e => `<span class="chip el-${e}">${ICON[e]}${EL_NAME[e]}</span>`).join('');
  $('pool').innerHTML = pool.map((id, i) => `<div class="pc ${c[id] ? '' : 'none'} ${bKb && i === bCursor ? 'kbsel' : ''}" data-card="${id}">${cardHTML(id, null)}<span class="copies">${c[id] || 0}/${COPIES}</span></div>`).join('');
  const units = Object.entries(c).filter(([id]) => CARDS[id].type === 'unit').reduce((a, [, k]) => a + k, 0);
  $('b-count').innerHTML = `<b class="${n < DECK_MIN ? 'bad' : ''}">${n} cards</b> <span class="dim small">(${DECK_MIN}–${DECK_MAX}) · ${units} units, ${n - units} spells</span>`;
  const curve = Array(8).fill(0);
  for (const [id, k] of Object.entries(c)) curve[Math.min(7, CARDS[id].cost)] += k;
  const top = Math.max(1, ...curve);
  $('curve').innerHTML = curve.map(k => `<div style="height:${(k / top) * 100}%"><span>${k || ''}</span></div>`).join('');
  $('curve-l').innerHTML = curve.map((k, i) => `<span class="dim">${i === 7 ? '7+' : i}</span>`).join('');
  $('decklist').innerHTML = pool.filter(id => c[id]).map(id => `<div class="dl-row el-${CARDS[id].el}" data-card="${id}" title="Click to remove one">
    <span class="cost">${CARDS[id].cost}</span><span class="grow">${CARDS[id].name}</span><b>&times;${c[id]}</b></div>`).join('') || '<p class="dim small">Empty. Click cards to add them.</p>';
  if (bKb) $('pool').children[bCursor]?.scrollIntoView({ block: 'nearest' });
}
