// Rival speech bubbles and flash messages.
'use strict';

// ---------- speech ----------
function say(kind) {
  const pool = NPCS[g.npc].lines[kind];
  $('bubble').textContent = Array.isArray(pool) ? pool[Math.floor(random() * pool.length)] : pool;
  $('bubble').classList.add('show');
  bubbleT = 4.5;
  lastSay = clock;
}
function maybeSay(kind) { if (clock - lastSay > 7) say(kind); }
function flash(text) { $('msg').textContent = text; msgT = 2.5; sound(160, 0.08, 'square', 120, 0.05); }
