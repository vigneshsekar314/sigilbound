import { useEffect, useRef, useState } from 'react';
import { getCard } from '../../data/catalog';
import { KEYWORDS } from '../../data/elements';
import { aimTargets, bossIntent, bossPhase, canAttune, canPlay, costKind, duelResult, effectiveCost, targetsFor, tidePhase, type Action, type DuelResult, type DuelSetup, type DuelState, type SideId, type Target } from '../../engine';
import { noise, sound } from '../../platform/sound';
import { CardFace } from '../shared/CardFace';
import { DuelBoard } from './DuelBoard';
import styles from './DuelScreen.module.css';
import { useDuelPlayback } from './useDuelPlayback';

interface Props {
  /** A duel to create, or (a puzzle) a ready-made starting state. */
  setup?: DuelSetup;
  initial?: DuelState;
  /** Heading (default: the rival's name). */
  title?: string;
  /** A puzzle's objective, shown above the board. */
  goal?: string;
  onComplete: (result: DuelResult) => void;
  onLeave: () => void;
  muted: boolean;
  onToggleMute: () => void;
  greeting?: string;
}

export function DuelScreen({ setup, initial, title, goal, onComplete, onLeave, muted, onToggleMute, greeting }: Props) {
  const { state, event, busy, submit } = useDuelPlayback(setup, initial);
  const intent = bossIntent(state), phase = bossPhase(state);
  const [handIndex, setHandIndex] = useState<number | null>(null);
  const [moveFrom, setMoveFrom] = useState<number | null>(null);
  const [aimFrom, setAimFrom] = useState<number | null>(null);
  const resultReported = useRef(false);
  const board = useRef<HTMLDivElement>(null);
  const choosingOpening = state.phase === 'mulligan';
  const yourTurn = !busy && state.phase === 'main' && state.turn === 'p';
  const selectedId = handIndex === null ? undefined : state.p.hand[handIndex];
  const selected = selectedId ? getCard(selectedId) : undefined;
  const playable = yourTurn && handIndex !== null && canPlay(state, 'p', handIndex);
  const targets = playable ? targetsFor(state, 'p', handIndex) : [];
  const boardTargets = targets.filter(target => target !== null);
  const canSacrifice = yourTurn && canAttune(state, 'p');
  const aimable = yourTurn && handIndex === null
    ? state.p.slots.flatMap((_, slot) => (aimTargets(state, 'p', slot).length > 0 ? [slot] : []))
    : [];
  const aiming = yourTurn && aimFrom !== null ? { slot: aimFrom, targets: aimTargets(state, 'p', aimFrom) } : null;

  useEffect(() => {
    if (busy || resultReported.current) return;
    const result = duelResult(state);
    if (result) {
      resultReported.current = true;
      onComplete(result);
    }
  }, [busy, onComplete, state]);

  useEffect(() => {
    if (event?.type === 'attack') noise(.06, .12, 1250);
    if (event?.type === 'summon') sound(290, .1, 'triangle', 465, .06);
    if (event?.type === 'attune') sound(415, .13, 'sine', 730, .08);
    if (event?.type === 'duelEnd') sound(390, .24, 'triangle', event.winner === 'p' ? 680 : 230, .08);
  }, [event]);

  function unplayableReason(id: string): string {
    const kind = costKind(id), cost = effectiveCost(state, 'p', id), card = getCard(id);
    if (card.school && state.p.school !== card.school) return 'Not your school.';
    if (kind === 'mana' && cost > state.p.mana) return 'Not enough mana to play.';
    if (kind === 'charge' && cost > state.p.charge) return 'Not enough charge.';
    if (kind === 'life' && cost >= state.p.life) return 'Paying that much life would kill you.';
    return 'No legal target.';
  }

  function clearSelection() {
    setHandIndex(null);
    setMoveFrom(null);
    setAimFrom(null);
  }

  function act(action: Action) {
    clearSelection();
    submit(action);
  }

  function play(target: Target | null) {
    if (handIndex !== null && playable) act({ type: 'play', handIndex, target });
  }

  function pickSlot(side: SideId, slot: number) {
    if (aiming) {
      if (side === 'e' && aiming.targets.includes(slot)) act({ type: 'aim', slot: aiming.slot, target: slot });
      else setAimFrom(null);
      return;
    }
    if (side === 'p' && handIndex === null && aimable.includes(slot)) {
      setAimFrom(slot);
      return;
    }
    if (side === 'p' && moveFrom === slot) {
      setMoveFrom(null);
      return;
    }
    for (const target of boardTargets) {
      if (target.side !== side) continue;
      if (target.kind === 'slot' && target.slot === slot) return play(target);
      if (target.kind !== 'move') continue;
      if (moveFrom === null && target.from === slot) {
        setMoveFrom(slot);
        return;
      }
      if (target.from === moveFrom && target.slot === slot) return play(target);
    }
  }

  function pickMage(side: SideId) {
    const target = boardTargets.find(candidate => candidate.kind === 'mage' && candidate.side === side);
    if (target) play(target);
  }

  let status = state.phase === 'over' ? 'Duel complete' : 'Resolving…';
  if (!busy && choosingOpening) status = 'Opening hand';
  const tide = tidePhase(state) === 'flow' ? 'Flow' : 'Ebb';
  if (!busy && yourTurn) status = `Round ${state.round} · ${tide} · Your turn`;
  if (state.phase === 'main' && state.turn === 'e') status = `Round ${state.round} · ${tide} · ${state.names.e}’s turn`;

  return (
    <main className={styles.screen} onKeyDown={key => {
      if (key.key === 'Escape' && (selected || aimFrom !== null)) clearSelection();
    }}>
      <header className={styles.header}>
        <div>
          <h1>{title ?? setup?.rival.name ?? state.names.e}{phase && phase.phase > 1 ? ` · phase ${phase.phase}` : ''}</h1>
          <p className={styles.turn} role="status">{status}</p>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={onToggleMute}>{muted ? 'Sound off' : 'Sound on'}</button>
          <button type="button" className={styles.button} onClick={() => {
            if (goal || window.confirm('Leave this duel? Its progress will be lost.')) onLeave();
          }}>Leave duel</button>
        </div>
      </header>

      {goal && <p className={styles.goal}><strong>Goal:</strong> {goal}</p>}
      {intent && <p className={styles.banner} role="note" aria-label="Boss telegraph"><strong>⚠ Next turn</strong> {intent.text}</p>}
      <div ref={board}><DuelBoard state={state} event={event} targets={boardTargets}
        moveFrom={moveFrom} aiming={aiming} aimable={aimable} onSlot={pickSlot} onMage={pickMage} /></div>
      <p className={styles.legend}>Element stats show Attunement / power.</p>

      <section className={styles.playerControls} aria-label="Play your turn">
        <div className={styles.controls}>
          {choosingOpening ? (
            <>
              <span>{greeting ? `“${greeting}”` : 'You can redraw your opening hand once.'}</span>
              <div className={styles.actions}>
                <button type="button" className={`${styles.button} ${styles.primary}`}
                  disabled={busy} onClick={() => act({ type: 'mulligan', redraw: false })} autoFocus>Keep hand</button>
                <button type="button" className={styles.button}
                  disabled={busy} onClick={() => act({ type: 'mulligan', redraw: true })}>Redraw once</button>
              </div>
            </>
          ) : (
            <>
              <div className={styles.selection}>
                {selected ? (
                  <>
                    <strong>{selected.name}</strong>
                    <span>{selected.kw.map(keyword => KEYWORDS[keyword].text).join(' ')}</span>
                    {!playable && <span>{unplayableReason(selected.id)}</span>}
                    {boardTargets.length > 0 && (
                      <button type="button" className={styles.button}
                        onClick={() => board.current?.querySelector<HTMLButtonElement>('button[data-target="true"]')?.focus()}>
                        {selected.target === 'move' ? moveFrom === null ? 'Choose unit to move' : 'Choose empty lane' : 'Choose target'}
                      </button>
                    )}
                    {targets.includes(null) && <button type="button" className={styles.button} onClick={() => play(null)}>Play {selected.name}</button>}
                    {canSacrifice && handIndex !== null && (
                      <button type="button" className={styles.button} title="Sacrifice this card for mana and one elemental Attunement."
                        onClick={() => act({ type: 'attune', handIndex })}>Attune</button>
                    )}
                  </>
                ) : aiming ? <span>Choose an enemy unit for {getCard(state.p.slots[aiming.slot]!.id).name} to Volley. Esc cancels.</span>
                  : <span>{yourTurn ? `Select a card to play or Attune.${aimable.length ? ' Click a Volley unit to aim it.' : ''}` : 'Waiting for resolution.'}</span>}
              </div>
              <button type="button" className={`${styles.button} ${styles.primary}`} disabled={!yourTurn}
                onClick={() => act({ type: 'endTurn' })}>End turn</button>
            </>
          )}
        </div>
        <div className={styles.hand} role="group" aria-label="Your hand">
          {state.p.hand.map((id, index) => (
            <button type="button" key={`${index}-${id}`} className={styles.handCard}
              aria-label={`${getCard(id).name}, ${effectiveCost(state, 'p', id)} ${costKind(id)}, card ${index + 1}`}
              aria-pressed={handIndex === index} disabled={!yourTurn}
              data-playable={yourTurn && canPlay(state, 'p', index) || undefined}
              onClick={() => {
                setHandIndex(handIndex === index ? null : index);
                setMoveFrom(null);
                setAimFrom(null);
              }}>
              <CardFace cardId={id} state={state} side="p" />
            </button>
          ))}
          {state.p.hand.length === 0 && <p className={styles.legend}>Your hand is empty.</p>}
        </div>
      </section>

      <details className={styles.log}>
        <summary>Combat log</summary>
        <ol>{[...state.log].reverse().map((entry, index) => <li key={index}>{entry}</li>)}</ol>
      </details>
    </main>
  );
}
