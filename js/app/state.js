// App state and saved progress: the current duel, ladder progress, decks, deck slots, selection.
'use strict';

// =============================================================================
// Presentation and flow
// =============================================================================
let g = null, over = false, queue = [], qTimer = 0;
let selected = null, pendingFrom = null, channelMode = false;
let cursor = 'hand0', kb = false, hoverSlot = null, rulesOpen = false;
let clock = 0, lastSay = -99, bubbleT = 0, msgT = 0, lastNonHelp = 'title', aiSteps = 0, resume = false;
let progress = saved.get('progress', { beaten: [] });
if (!progress || !Array.isArray(progress.beaten)) progress = { beaten: [] };
let decks = saved.get('decks', {});
if (!decks || typeof decks !== 'object') decks = {};
let builderOpen = false, bCursor = 0, bKb = false, slotView = false;
// Up to 8 named decks, each remembering its element pair and card counts.
const SLOTS = 8;
let slots = saved.get('slots', []);
if (!Array.isArray(slots)) slots = [];
slots = Array.from({ length: SLOTS }, (_, i) => {
  const d = slots[i];
  return d && typeof d.name === 'string' && Array.isArray(d.els) && d.els.length === 2 && d.els.every(e => ELS.includes(e)) && d.cards && typeof d.cards === 'object' ? d : null;
});
let sel = saved.get('sel', { opp: 0, els: ['tide', 'ember'] });
if (!sel || !Array.isArray(sel.els) || !NPCS[sel.opp]) sel = { opp: 0, els: ['tide', 'ember'] };
sel.els = sel.els.filter(e => ELS.includes(e)).slice(0, 2);
const validDuel = d => (d && d.p && d.e && Array.isArray(d.p.hand) && Array.isArray(d.e.lanes) && NPCS[d.npc] ? d : null);
if (!progress.v) {
  if (progress.beaten[5]) { progress.beaten[8] = true; progress.beaten[5] = false; }
  const st = saved.get('state', null);
  if (st && st.npc === 5) { st.npc = 8; saved.set('state', st); }
  if (sel.opp === 5) { sel.opp = 4; saved.set('sel', sel); }
  progress.v = 2; saved.set('progress', progress);
}
let savedDuel = FIXED_SEED ? null : validDuel(saved.get('state', null));
const unlocked = i => i === 0 || !!progress.beaten[i - 1];
