// The overworld: the Phaser canvas plus everything around it in React (input, dialogue, the town
// shop, the quest log). Every rule is in src/world; this screen applies them and hands duels back to
// the app. Arrow keys or WASD move, Space/Enter/E talks and advances dialogue.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Mage } from '../../campaign/mage';
import { MAPS, type Facing } from '../../world/maps';
import { INTRO, interact, newWorld, step, type WorldEvent, type WorldState } from '../../world/world';
import { MarketPanel } from '../campaign/CampaignScreen';
import ladder from '../ladder/Ladder.module.css';
import { PhaserView } from './PhaserView';
import styles from './World.module.css';

interface Props {
  mage: Mage;
  /** Why the mage can't duel right now (a pending perk or a broken deck), if it can't. */
  blocked: string | null;
  /** The last duel's result, shown above the map. */
  report?: string | null;
  onChange: (mage: Mage) => void;
  onDuel: (encounterId: string, world: WorldState) => void;
  onSheet: () => void;
  onClose: () => void;
}

interface Talk { speaker: string; lines: string[]; index: number; then?: WorldEvent }

const KEYS: Record<string, Facing> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right',
};

function questText(w: WorldState): string {
  if (w.flags.includes('quest:done')) return 'The Dimmed Sigil: complete. The stone glows again.';
  if (w.flags.includes('shard')) return 'The Dimmed Sigil: bring the shard back to Elder Hesk in Emberford.';
  if (w.flags.includes('quest:accepted')) return 'The Dimmed Sigil: find the shard in the Still Grotto, past the ridge gate.';
  return 'Speak with Elder Hesk in Emberford.';
}

export function OverworldScreen({ mage, blocked, report, onChange, onDuel, onSheet, onClose }: Props) {
  const world = mage.world ?? newWorld();
  const [talk, setTalk] = useState<Talk | null>(() =>
    world.flags.includes('intro') ? null : { speaker: 'Sigilbound', lines: INTRO, index: 0 });
  const [shop, setShop] = useState(false);
  const [choice, setChoice] = useState<WorldEvent | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => { stage.current?.focus(); }, []);

  const setWorld = useCallback((w: WorldState, m: Mage = mage) => onChange({ ...m, world: w }), [mage, onChange]);

  /** What happens after the last line of a conversation. */
  function finish(event: WorldEvent | undefined) {
    setTalk(null);
    if (!event) return;
    if (event.kind === 'challenge') {
      if (blocked) {
        setTalk({ speaker: event.speaker, lines: [`...You're in no shape to duel. ${blocked}`], index: 0 });
        return;
      }
      onDuel(event.encounter, world);
    } else if (event.kind === 'rematch') setChoice(event);
    else if (event.kind === 'shop') setShop(true);
  }

  function show(event: WorldEvent | undefined) {
    if (event) setTalk({ speaker: event.speaker, lines: event.lines, index: 0, then: event });
  }

  function advance() {
    if (!talk) return;
    if (talk.index + 1 < talk.lines.length) { setTalk({ ...talk, index: talk.index + 1 }); return; }
    if (!world.flags.includes('intro')) setWorld({ ...world, flags: [...world.flags, 'intro'] });
    finish(talk.then);
  }

  function move(dir: Facing) {
    if (talk || shop || choice) return;
    const r = step(world, mage, dir);
    setWorld(r.world);
    show(r.event);
  }

  function act() {
    if (talk) { advance(); return; }
    if (shop || choice) return;
    const r = interact(world, mage);
    if (r.world !== world || r.mage !== mage) setWorld(r.world, r.mage);
    show(r.event);
  }

  function onKey(e: KeyboardEvent) {
    const dir = KEYS[e.key];
    if (dir) { e.preventDefault(); move(dir); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e') { e.preventDefault(); act(); }
    else if (e.key === 'Escape') { setShop(false); setChoice(null); }
  }

  const line = talk?.lines[talk.index];
  return (
    <main className={styles.screen}>
      <div className={styles.bar}>
        <div>
          <h1>{MAPS[world.map].name}</h1>
          <small>{mage.name} · level {mage.level} · {mage.gold} gold</small>
        </div>
        <div className={ladder.actions}>
          <button type="button" className={ladder.button} onClick={onSheet}>Mage sheet{mage.offers.length ? ' (perk!)' : ''}</button>
          <button type="button" className={ladder.button} onClick={onClose}>Back to rivals</button>
        </div>
      </div>
      {report && <p className={styles.report} role="status">{report}</p>}
      <div ref={stage} className={styles.stage} tabIndex={0} onKeyDown={onKey} aria-label="Overworld (arrow keys move, Space talks)">
        <PhaserView world={world} mage={mage} />
        {talk && line && (
          <div className={styles.dialogue} role="dialog" aria-label={talk.speaker}>
            <strong>{talk.speaker}</strong>
            <p>{line}</p>
            <div className={styles.dialogueActions}>
              <button type="button" className={ladder.button} onClick={() => { advance(); stage.current?.focus(); }}>
                {talk.index + 1 < talk.lines.length ? 'Next' : talk.then?.kind === 'challenge' && !blocked ? 'Duel!' : 'Close'}
              </button>
            </div>
          </div>
        )}
        {choice && choice.kind === 'rematch' && (
          <div className={styles.dialogue} role="dialog" aria-label={choice.speaker}>
            <strong>{choice.speaker}</strong>
            <p>Another duel? (A repeat win pays half.)</p>
            <div className={styles.dialogueActions}>
              <button type="button" className={ladder.button} onClick={() => { setChoice(null); stage.current?.focus(); }}>Not now</button>
              <button type="button" className={`${ladder.button} ${ladder.primary}`} disabled={!!blocked}
                onClick={() => { setChoice(null); onDuel(choice.encounter, world); }}>Duel again</button>
            </div>
          </div>
        )}
      </div>
      <div className={styles.controls}>
        <p className={styles.quest} aria-label="Quest"><b>{questText(world)}</b></p>
        <div className={styles.pad} aria-label="Movement">
          <span />
          <button type="button" aria-label="Move up" onClick={() => move('up')}>▲</button>
          <button type="button" aria-label="Talk" onClick={act}>●</button>
          <button type="button" aria-label="Move left" onClick={() => move('left')}>◀</button>
          <button type="button" aria-label="Move down" onClick={() => move('down')}>▼</button>
          <button type="button" aria-label="Move right" onClick={() => move('right')}>▶</button>
        </div>
      </div>
      {shop && (
        <div>
          <MarketPanel mage={mage} onChange={m => onChange({ ...m, world })} title="Tamsin's stall" />
          <button type="button" className={ladder.button} onClick={() => { setShop(false); stage.current?.focus(); }}>Leave the stall</button>
        </div>
      )}
    </main>
  );
}
