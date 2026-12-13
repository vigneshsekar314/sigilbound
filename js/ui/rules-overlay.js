// The rules overlay and its text.
'use strict';

function toggleRules(open) { rulesOpen = open; $('rules').classList.toggle('show', open); }

const RULES_HTML = `
<div class="cols">
<div>
  <h3>The duel</h3>
  <p>Bring the rival mage's life to 0. You start at 30.</p>
  <p>Each turn: +1 max mana (up to 10), mana refills, draw a card. Play cards, then <b>End turn</b>.</p>
  <h3>Lanes</h3>
  <p>Five lanes face each other. When you end your turn, each of your ready units strikes the enemy unit <b>straight across</b>, or the mage if that lane is empty. Blockers don't strike back; they soak the hit and strike on their own turn.</p>
  <p>New units rest until your next turn. Frozen units skip one strike.</p>
  <h3>Elements</h3>
  <p><span class="chip el-tide">${ICON.tide}</span>Tide &gt; <span class="chip el-ember">${ICON.ember}</span>Ember &gt; <span class="chip el-gale">${ICON.gale}</span>Gale &gt; <span class="chip el-stone">${ICON.stone}</span>Stone &gt; Tide</p>
  <p>A unit striking one it beats deals <b>+1</b>.</p>
  <p><b>Power</b> in an element = your units of it on the board + cards of it you've channeled. Some spells grow with it.</p>
  <p><b>Channel</b>, once a turn: sacrifice a card for +1 mana now and +1 power in its element for the whole duel.</p>
</div>
<div>
  <h3>Keywords</h3>
  ${Object.values(KW).map(([k, t]) => `<p><b>${k}</b>: ${t}</p>`).join('')}
  <h3>Controls</h3>
  <p><b>Mouse</b>: click a card, then a glowing target. Right-click cancels.</p>
  <p><b>Keys</b>: arrows move, Space picks; <span class="key">1</span>–<span class="key">8</span> pick a card, <span class="key">C</span> channel, <span class="key">E</span> end turn, <span class="key">X</span> cancel, <span class="key">?</span> rules, <span class="key">Esc</span> pause, <span class="key">M</span> sound.</p>
  <h3>Winning</h3>
  <p>Beat a rival to unlock the next one and add their rare card to your decks. Pick elements that beat theirs.</p>
  <h3>Tournament</h3>
  <p>Press <span class="key">T</span> on the rivals screen for a round robin against ${T_RIVALS} random rivals: ${T_ROUNDS} rounds, win 3 points, draw 1. Retune your elements and deck before each round. Rivals fight without their traits, all at 30 life. Most points wins.</p>
  <h3>Your deck</h3>
  <p><b>Build deck</b> (<span class="key">D</span>) on the rivals screen: pick ${DECK_MIN}–${DECK_MAX} cards from your two elements, up to 2 copies each. Each element pair keeps its own deck. <b>Saved decks</b> (<span class="key">S</span>) keeps up to 8 named decks you can load back any time.</p>
</div>
</div>`;
