// Deck building rules and new duels: card pools, deck sizes and copies, starting a duel.
'use strict';

// ---------- your decks: one per element pair, up to 2 copies of each card ----------
const DECK_MIN = 20, DECK_MAX = 40, COPIES = 2;
const pairKey = els => [...els].sort().join('+');
const ownedSigs = () => NPCS.filter((n, i) => progress.beaten[i]).map(n => n.sig);
const poolFor = els => [...ELS.filter(e => els.includes(e)).flatMap(e => [...baseCards(e), ...ownedSigs().filter(id => CARDS[id].el === e)])];
// The default deck fills up to DECK_MAX in order: core cards x2, one of each rare, one of each extra, then second rares.
function defaultCounts(pool) {
  const c = {}, add = (ids, n) => { for (const id of ids) while ((c[id] || 0) < n && deckSize(c) < DECK_MAX) c[id] = (c[id] || 0) + 1; };
  const core = pool.filter(id => !CARDS[id].sig && !CARDS[id].extra), sigs = pool.filter(id => CARDS[id].sig), extra = pool.filter(id => CARDS[id].extra);
  add(core, 2); add(sigs, 1); add(extra, 1); add(sigs, 2);
  return c;
}
function deckCounts(els) {
  const pool = poolFor(els), mine = decks[pairKey(els)], c = {};
  if (!mine) return defaultCounts(pool);
  for (const id of pool) { const n = Math.min(COPIES, mine[id] | 0); if (n > 0) c[id] = n; }
  return c;
}
const deckSize = c => Object.values(c).reduce((a, b) => a + b, 0);
function playerDeck(els) {
  const ids = [];
  for (const [id, n] of Object.entries(deckCounts(els))) for (let k = 0; k < n; k++) ids.push(id);
  return shuffle(ids);
}
function newSide(hp, deck) {
  return { hp, maxHp: hp, mana: 0, maxMana: 0, deck, hand: [], lanes: Array(LANES).fill(null), attune: { ember: 0, tide: 0, gale: 0, stone: 0 }, channeled: false, fatigue: 0 };
}
function newDuel(opp, els, tourRound = 0) {
  const npc = NPCS[opp];
  const g = {
    npc: opp, tour: tourRound, els: [...els], turn: 'p', round: 1, log: [], greeted: false, saidWinning: false,
    p: newSide(30, playerDeck(els)),
    e: newSide(tourRound ? 30 : npc.hp, npc.els.length > 2 ? shuffle([...deckFor(npc.els, [], 1), npc.sig, npc.sig]) : deckFor(npc.els, [npc.sig], 2)),
  };
  drawCards(g, 'p', 3);
  drawCards(g, 'e', 4);
  if (traitOf(g) === 'eager') g.e.maxMana = 1;
  if (traitOf(g) === 'patient') g.e.lanes[2] = { ...makeUnit(g, 'e', 's3'), sick: false };
  if (traitOf(g) === 'surefooted') for (const l of [0, LANES - 1]) g.e.lanes[l] = { ...makeUnit(g, 'e', 's1'), sick: false };
  if (traitOf(g) === 'foresight') drawCards(g, 'e', 2);
  if (traitOf(g) === 'volatile') { g.e.attune.ember = 1; g.e.attune.tide = 1; }
  startTurn(g, 'p');
  logLine(g, `The duel with ${npc.name} begins.`);
  return g;
}
