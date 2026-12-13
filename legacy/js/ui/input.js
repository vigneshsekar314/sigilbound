// Duel input: selecting cards and targets, keyboard cursor.
'use strict';

// ---------- input ----------
const slotOf = t => (t.mage ? `${t.s}mage` : `${t.s}lane${t.lane}`);
function targetSlots() {
  if (!g || selected === null || g.turn !== 'p') return new Set();
  const ts = targetsFor(g, 'p', g.p.hand[selected]);
  if (CARDS[g.p.hand[selected]].target === 'move')
    return new Set(pendingFrom === null ? ts.map(t => `plane${t.from}`) : ts.filter(t => t.from === pendingFrom).map(t => `plane${t.lane}`));
  return new Set(ts.filter(Boolean).map(slotOf));
}
function cancelSel() { selected = null; pendingFrom = null; channelMode = false; render(); }

function activate(slot) {
  if (state !== 'playing' || !g || over || g.turn !== 'p' || busy()) return;
  const p = g.p;
  if (slot === 'end') return endTurn('p');
  if (slot === 'channel') {
    if (p.channeled) return flash('You have already channeled this turn.');
    channelMode = !channelMode; selected = null; pendingFrom = null;
    if (channelMode) { $('msg').textContent = 'Pick a card to sacrifice: +1 mana now, +1 power in its element for the duel.'; msgT = 99; if (kb) cursor = 'hand0'; }
    else msgT = 0;
    return render();
  }
  if (slot.startsWith('hand')) {
    const i = +slot.slice(4);
    if (i >= p.hand.length) return;
    if (channelMode) { channelMode = false; msgT = 0; act(() => channel(g, 'p', i)); sound(392, 0.25, 'sine', 784, 0.1); return; }
    const d = CARDS[p.hand[i]];
    if (selected === i) {
      if (d.target === 'none') return cast(i, null);
      return cancelSel();
    }
    if (d.cost > p.mana) return flash(`${d.name} needs ${d.cost} mana; you have ${p.mana}.`);
    if (!targetsFor(g, 'p', p.hand[i]).length) return flash(d.target === 'lane' ? 'No empty lane for it.' : `${d.name} has no target right now.`);
    selected = i; pendingFrom = null;
    $('msg').textContent = d.target === 'none' ? 'Click the card again (or Space) to cast it.' : d.target === 'lane' ? 'Choose one of your empty lanes.' : d.target === 'move' ? 'Choose your unit, then an empty lane.' : 'Choose a target.';
    msgT = 99;
    sound(660, 0.04, 'triangle', 700, 0.05);
    if (kb && d.target !== 'none') { const first = [...targetSlots()][0]; if (first) cursor = first; }
    return render();
  }
  if (selected === null) return;
  const id = p.hand[selected], d = CARDS[id];
  if (d.target === 'move') {
    if (!slot.startsWith('plane')) return;
    const lane = +slot.slice(5);
    if (p.lanes[lane]) { pendingFrom = lane; if (kb) { const first = [...targetSlots()][0]; if (first) cursor = first; } return render(); }
    if (pendingFrom !== null) return cast(selected, { s: 'p', from: pendingFrom, lane });
    return;
  }
  const t = targetsFor(g, 'p', id).find(t => t && slotOf(t) === slot);
  if (t) cast(selected, t);
}
function cast(i, t) {
  selected = null; pendingFrom = null; msgT = 0;
  act(() => play(g, 'p', i, t));
  if (kb) cursor = g.p.hand.length ? `hand${Math.min(i, g.p.hand.length - 1)}` : 'end';
  render();
}

function slotRows() {
  return [['emage'], [...Array(LANES)].map((_, i) => 'elane' + i), [...Array(LANES)].map((_, i) => 'plane' + i),
    [...g.p.hand.map((_, i) => 'hand' + i), 'channel', 'end']];
}
function moveCursor(dx, dy) {
  const rows = slotRows();
  let r = rows.findIndex(row => row.includes(cursor));
  if (r < 0) r = 3;
  let c = Math.max(0, rows[r].indexOf(cursor));
  if (!kb) { kb = true; return render(); }
  if (dy) {
    const frac = rows[r].length > 1 ? c / (rows[r].length - 1) : 0.5;
    r = THREE.MathUtils.clamp(r + dy, 0, rows.length - 1);
    c = Math.round(frac * (rows[r].length - 1));
  } else c = THREE.MathUtils.clamp(c + dx, 0, rows[r].length - 1);
  cursor = rows[r][c];
  showInfo(cursor);
  render();
}

function pressKey(code) { dispatchEvent(new KeyboardEvent('keydown', { code })); dispatchEvent(new KeyboardEvent('keyup', { code })); }
