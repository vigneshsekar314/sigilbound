// Saved deck slots and deck-builder keyboard input.
'use strict';

// ---------- saved deck slots ----------
const escHTML = t => t.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const sameDeck = (a, b) => { const ka = Object.keys(a).filter(k => a[k]), kb2 = Object.keys(b).filter(k => b[k]); return ka.length === kb2.length && ka.every(k => a[k] === b[k]); };
function setSlotView(on) {
  slotView = on;
  $('builder').classList.toggle('slotview', on);
  $('b-slots').textContent = on ? 'Back to cards · S' : 'Saved decks · S';
  if (on) renderSlots();
  if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
}
function renderSlots() {
  const cur = deckCounts(sel.els), curKey = pairKey(sel.els);
  $('slots').innerHTML = slots.map((d, i) => {
    if (!d) return `<div class="slot empty" data-slot-i="${i}"><span class="dim small">Slot ${i + 1} · empty</span>
      <div class="srow"><input type="text" maxlength="24" placeholder="Name this deck" data-name="${i}"><button class="btn primary" data-save="${i}">Save</button></div>
      <span class="dim small">Saves your current ${sel.els.map(e => EL_NAME[e]).join(' + ')} deck (${deckSize(cur)} cards)</span></div>`;
    const n = deckSize(d.cards), isCur = pairKey(d.els) === curKey && sameDeck(d.cards, cur);
    return `<div class="slot ${isCur ? 'cur' : ''}" data-slot-i="${i}">
      <div class="srow"><span class="dim small">${i + 1}</span><span class="sname grow" title="${escHTML(d.name)}">${escHTML(d.name)}</span>${isCur ? '<span class="small good">in use</span>' : ''}</div>
      <div class="srow">${d.els.map(e => `<span class="chip el-${e}">${ICON[e]}${EL_NAME[e]}</span>`).join('')}<span class="dim small">${n} cards</span></div>
      <div class="srow"><button class="btn primary" data-load="${i}">Load &middot; ${i + 1}</button><button class="btn" data-save="${i}" title="Overwrite with your current deck">Save here</button><button class="btn" data-del="${i}" title="Delete">&times;</button></div></div>`;
  }).join('');
}
function saveSlot(i) {
  const c = deckCounts(sel.els);
  if (!deckSize(c)) { sound(160, 0.07, 'square', 120, 0.04); return; }
  const input = $('slots').querySelector(`[data-name="${i}"]`);
  const name = (input ? input.value.trim() : slots[i]?.name) || `${sel.els.map(e => EL_NAME[e]).join(' + ')} ${i + 1}`;
  slots[i] = { name: name.slice(0, 24), els: [...sel.els], cards: { ...c } };
  saved.set('slots', slots);
  sound(760, 0.05, 'triangle', 980, 0.07);
  renderSlots();
}
function loadSlot(i) {
  const d = slots[i];
  if (!d) { sound(160, 0.07, 'square', 120, 0.04); return; }
  sel.els = [...d.els]; saved.set('sel', sel);
  decks[pairKey(d.els)] = { ...d.cards }; saved.set('decks', decks);
  sound(620, 0.05, 'triangle', 880, 0.08);
  setSlotView(false);
  renderBuilder();
}
function deleteSlot(i) {
  if (!slots[i]) return;
  slots[i] = null; saved.set('slots', slots);
  sound(300, 0.05, 'triangle', 220, 0.05);
  renderSlots();
}
function editDeck(fn) {
  const c = deckCounts(sel.els);
  if (fn(c) === false) { sound(160, 0.07, 'square', 120, 0.04); return; }
  for (const k in c) if (!c[k]) delete c[k];
  decks[pairKey(sel.els)] = c;
  saved.set('decks', decks);
  renderBuilder();
}
function addCard(id) {
  editDeck(c => { if ((c[id] || 0) >= COPIES || deckSize(c) >= DECK_MAX) return false; c[id] = (c[id] || 0) + 1; });
  sound(700, 0.04, 'triangle', 820, 0.05);
}
function removeCard(id) {
  editDeck(c => { if (!c[id]) return false; c[id]--; });
  sound(420, 0.04, 'triangle', 340, 0.05);
}
function builderInput(code) {
  if (code === 'KeyS') { setSlotView(!slotView); return; }
  if (slotView) {
    const k = /^Digit([1-8])$/.exec(code);
    if (k) loadSlot(+k[1] - 1);
    else if (code === 'Escape') setSlotView(false);
    return;
  }
  const items = [...$('pool').children], pool = poolFor(sel.els);
  const cols = Math.max(1, items.filter(x => x.offsetTop === items[0]?.offsetTop).length);
  const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[code];
  if (mv) { bKb = true; bCursor = Math.max(0, Math.min(pool.length - 1, bCursor + mv)); renderBuilder(); }
  else if (code === 'Space' || code === 'Enter') { bKb = true; addCard(pool[bCursor]); }
  else if (code === 'KeyX' || code === 'Backspace' || code === 'Delete') { bKb = true; removeCard(pool[bCursor]); }
  else if (code === 'Escape' || code === 'KeyD' || code === 'KeyP') toggleBuilder(false);
}
