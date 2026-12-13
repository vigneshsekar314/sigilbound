// Duel rendering: cards, units, board, info panel and effect pop-ups.
'use strict';

// ---------- rendering ----------
const kwLine = kw => kw.map(k => KW[k][0]).join(' · ');
function cardText(d, s) { return typeof d.text === 'function' ? d.text(g && s ? pw(g, s, d.el) : 0) : d.text; }
function cardHTML(id, s, cls = '', slot = '') {
  const d = CARDS[id];
  return `<div class="card el-${d.el} ${cls}" ${slot ? `data-slot="${slot}"` : ''}>
    <div class="ctop"><span class="cost">${d.cost}</span><span class="elico">${ICON[d.el]}</span></div>
    <div class="cname">${d.name}</div>
    <div class="ctype">${EL_NAME[d.el]} ${d.type}${d.sig ? ' · rare' : ''}</div>
    ${d.kw.length ? `<div class="ckw">${kwLine(d.kw)}</div>` : ''}
    <div class="ctext">${cardText(d, s)}</div>
    ${d.type === 'unit' ? `<div class="stats"><span class="atk">${d.atk}</span><span class="hp">${d.hp}</span></div>` : ''}
  </div>`;
}
function unitHTML(u, s, l) {
  const d = CARDS[u.id], across = g[foe(s)].lanes[l];
  const adv = across && BEATS[u.el] === across.el && (!u.kw.includes('soar') || across.kw.includes('soar'));
  const ready = !u.sick || u.kw.includes('swift');
  const st = u.frozen ? 'frozen' : !ready ? 'resting' : '';
  return `<div class="unit el-${u.el} ${u.frozen ? 'frozen' : ''} ${!ready ? 'sick' : ''}">
    <div class="uname"><span class="elico">${ICON[u.el]}</span><span>${d.name}</span></div>
    <div class="ukw">${kwLine(u.kw)}</div>
    ${st ? `<div class="ustate">${st}</div>` : ''}
    <div class="stats"><span class="atk">${u.atk}${adv ? '<sup>+1</sup>' : ''}</span><span class="hp ${u.hp < u.maxHp ? 'hurt' : ''}">${u.hp}</span></div>
  </div>`;
}
function portrait(n) {
  return `<div class="portrait" style="--c1:${EL_COLOR[n.els[0]]};--c2:${EL_COLOR[n.els[1]]}">${n.short[0]}</div>`;
}
function render() {
  if (!g) return;
  const n = NPCS[g.npc], e = g.e, p = g.p, targets = targetSlots(), myTurn = g.turn === 'p' && !busy() && !over;
  const cur = slot => (kb && cursor === slot ? ' cursor' : '') + (targets.has(slot) ? ' target' : '');
  $('mage-e').className = 'mage' + cur('emage');
  $('mage-e').innerHTML = `${portrait(n)}<div class="who"><b>${n.name}</b><span class="dim">${n.title}</span></div>
    <div class="life"><span class="dim">LIFE</span><b>${Math.max(0, e.hp)}</b></div>`;
  $('stats-e').innerHTML = `<span><span class="dim">Mana</span> ${e.mana}/${e.maxMana}</span><span><span class="dim">Hand</span> ${e.hand.length}</span><span><span class="dim">Deck</span> ${e.deck.length}</span>`
    + (Object.values(e.attune).some(Boolean) ? `<span>${ELS.filter(el => e.attune[el]).map(el => `<span class="chip el-${el}">${ICON[el]}${e.attune[el]}</span>`).join('')}</span>` : '');
  for (const s of ['e', 'p']) {
    let html = '';
    for (let l = 0; l < LANES; l++) {
      const u = g[s].lanes[l], slot = `${s}lane${l}`;
      html += `<div class="lane${cur(slot)}${s === 'p' && pendingFrom === l ? ' from' : ''}" id="lane-${s}-${l}" data-slot="${slot}">${u ? unitHTML(u, s, l) : `<span class="empty">${l + 1}</span>`}</div>`;
    }
    $(`lanes-${s}`).innerHTML = html;
  }
  $('mage-p').className = 'mage' + cur('pmage');
  $('mage-p').innerHTML = `<div class="portrait you">Y</div><div class="life"><span class="dim">LIFE</span><b>${Math.max(0, p.hp)}</b></div>`;
  let pips = '';
  for (let i = 0; i < Math.max(p.maxMana, p.mana); i++) pips += `<i class="${i < p.mana ? 'on' : ''}"></i>`;
  $('mana').innerHTML = `<span class="dim">MANA</span><b>${p.mana}/${p.maxMana}</b><span class="pips">${pips}</span>`;
  $('attune').innerHTML = ELS.map(el => `<span class="chip el-${el}" title="${EL_NAME[el]} power">${ICON[el]}${pw(g, 'p', el)}</span>`).join('')
    + `<span class="dim small">Deck ${p.deck.length}</span>`;
  $('btn-channel').className = 'btn' + (channelMode ? ' on' : '') + cur('channel');
  $('btn-channel').disabled = !myTurn || p.channeled || !p.hand.length;
  $('btn-end').className = 'btn primary' + cur('end');
  $('btn-end').disabled = !myTurn;
  $('hand').innerHTML = p.hand.map((id, i) => {
    const d = CARDS[id];
    const ok = d.cost <= p.mana && targetsFor(g, 'p', id).length && myTurn;
    return cardHTML(id, 'p', (ok || channelMode ? '' : 'dull') + (selected === i ? ' selected' : '') + (channelMode ? ' chan' : '') + cur(`hand${i}`), `hand${i}`);
  }).join('');
  $('turn').textContent = over ? '' : g.turn === 'p' ? (busy() ? 'Striking...' : `Your turn · Round ${g.round}`) : `${n.short} is thinking...`;
  $('turn').className = g.turn === 'p' ? 'mine' : '';
  $('log').innerHTML = g.log.slice(-14).reverse().map((t, i) => `<div style="opacity:${1 - i * 0.06}">${t}</div>`).join('');
  if (hoverSlot || kb) showInfo(kb ? cursor : hoverSlot);
}

function showInfo(slot) {
  if (!g || !slot) return;
  const n = NPCS[g.npc];
  let html = '';
  const elLine = el => `<p class="small"><span class="chip el-${el}">${ICON[el]}</span> ${EL_NAME[el]} beats <b>${EL_NAME[BEATS[el]]}</b>, falls to <b>${EL_NAME[Object.keys(BEATS).find(k => BEATS[k] === el)]}</b>.</p>`;
  const kwHelp = kw => kw.map(k => `<p class="small"><b>${KW[k][0]}</b>: ${KW[k][1]}</p>`).join('');
  if (slot.startsWith('hand') && g.p.hand[+slot.slice(4)]) {
    const d = CARDS[g.p.hand[+slot.slice(4)]];
    html = `<h3>${d.name}</h3><p class="dim small">${d.cost} mana · ${EL_NAME[d.el]} ${d.type}${d.type === 'unit' ? ` · ${d.atk} attack, ${d.hp} life` : ''}</p><p>${cardText(d, 'p')}</p>${kwHelp(d.kw)}${elLine(d.el)}`;
  } else if (/^[pe]lane\d$/.test(slot)) {
    const s = slot[0], u = g[s].lanes[+slot.slice(5)];
    if (!u) html = `<h3>Empty lane ${+slot.slice(5) + 1}</h3><p class="small">${s === 'p' ? 'Units here strike straight up at the enemy unit across, or the rival mage if nothing stands there.' : 'An open lane: your unit below hits the mage directly.'}</p>`;
    else {
      const d = CARDS[u.id];
      html = `<h3>${d.name}</h3><p class="dim small">${s === 'p' ? 'Your' : n.short + '\'s'} ${EL_NAME[d.el]} unit · ${u.atk} attack, ${u.hp}/${u.maxHp} life</p>${d.text ? `<p>${cardText(d, s)}</p>` : ''}${kwHelp(u.kw)}`
        + (u.frozen ? '<p class="small"><b>Frozen</b>: skips its next strike.</p>' : '') + (u.sick && !u.kw.includes('swift') ? '<p class="small"><b>Resting</b>: summoned this turn, strikes from next turn.</p>' : '') + elLine(d.el);
    }
  } else if (slot === 'emage') html = `<h3>${n.name}</h3><p class="dim small">${n.title}</p><p>${g.tour ? 'Tournament duel: no trait, 30 life.' : n.traitText}</p><p class="small">Elements: ${n.els.map(e => `<span class="chip el-${e}">${ICON[e]}</span>${EL_NAME[e]}`).join(' ')}</p>`;
  else if (slot === 'pmage') html = `<h3>You</h3><p class="small">Bring ${n.short}'s life to 0. Your elements: ${g.els.map(e => EL_NAME[e]).join(' + ')}.</p><p class="small">The numbers beside your mana are your <b>power</b> in each element: your units of it on the board plus every card of it you have channeled. Fireball and Rockslide grow with it.</p>`;
  else if (slot === 'channel') html = `<h3>Channel</h3><p>Once a turn, sacrifice a card from your hand: +1 mana right now and +1 permanent power in that card's element.</p><p class="small">Turn a card you can't use into tempo, or build a huge Fireball.</p>`;
  else if (slot === 'end') html = `<h3>End turn</h3><p>Your ready units strike, left to right, straight across. Then ${n.short} plays.</p>`;
  $('info').innerHTML = html;
}

function anchor(ev) { return ev.mage ? $(`mage-${ev.s}`) : $(`lane-${ev.s}-${ev.lane}`); }
const popCount = new Map();
function pop(el, text, cls) {
  if (!el) return;
  const r = el.getBoundingClientRect(), k = popCount.get(el.id) ?? 0;
  popCount.set(el.id, k + 1);
  setTimeout(() => popCount.set(el.id, Math.max(0, (popCount.get(el.id) ?? 1) - 1)), 500);
  const d = document.createElement('div');
  d.className = 'pop ' + cls;
  d.textContent = text;
  d.style.left = `${r.left + r.width / 2 + k * 14}px`;
  d.style.top = `${r.top + r.height * 0.4 - k * 16}px`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1100);
}
function flushFx() {
  const played = new Set();
  let toFoe = 0, toMe = 0;
  for (const ev of fx) {
    const el = anchor(ev ?? {});
    if (ev.type === 'dmg') { pop(el, `-${ev.n}`, 'dmg'); if (ev.mage) { if (ev.s === 'e') toFoe += ev.n; else toMe += ev.n; } played.add(ev.mage ? 'mage' : 'hit'); }
    else if (ev.type === 'heal') { pop(el, `+${ev.n}`, 'heal'); played.add('heal'); }
    else if (ev.type === 'die') { pop(el, 'slain', 'note'); played.add('die'); }
    else if (ev.type === 'freeze') { pop(el, 'frozen', 'note frost'); played.add('freeze'); }
    else if (ev.type === 'thaw') pop(el, 'thaws', 'note frost');
    else if (ev.type === 'withdraw') { pop(el, 'withdrawn', 'note'); played.add('freeze'); }
    else if (ev.type === 'attack') el?.querySelector('.unit')?.classList.add(ev.s === 'p' ? 'lunge-up' : 'lunge-down');
    else if (ev.type === 'summon') { el?.querySelector('.unit')?.classList.add('enter'); played.add('summon'); }
    else if (ev.type === 'play') {
      const d = CARDS[ev.id];
      if (d.type === 'spell') { burst(EL_COLOR[d.el]); const f = { ember: 300, tide: 520, gale: 700, stone: 200 }[d.el]; sound(f, 0.22, 'sine', f * 2, 0.12); }
      if (ev.s === 'e') showPreview(ev.id);
    } else if (ev.type === 'channel') burst(EL_COLOR[CARDS[ev.id].el]);
  }
  if (played.has('summon')) sound(330, 0.1, 'triangle', 440, 0.12);
  if (played.has('hit')) noise(0.12, 0.16, 1600);
  if (played.has('mage')) { noise(0.25, 0.25, 500); sound(110, 0.2, 'sawtooth', 70, 0.07); }
  if (played.has('die')) noise(0.35, 0.22, 700);
  if (played.has('heal')) sound(660, 0.15, 'sine', 990, 0.07);
  if (played.has('freeze')) sound(1300, 0.2, 'sine', 1900, 0.05);
  if (toMe >= 4 || toFoe >= 4) { shake = 0.6; const ge = $('game'); ge.classList.remove('jolt'); void ge.offsetWidth; ge.classList.add('jolt'); }
  if (toFoe >= 4) maybeSay('hurt');
  if (g && g.p.hp <= 10 && g.p.hp > 0 && !g.saidWinning) { g.saidWinning = true; say('winning'); }
}
function showPreview(id) {
  const el = $('preview');
  el.innerHTML = `<div class="dim">${NPCS[g.npc].short} plays</div>${cardHTML(id, 'e')}`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
