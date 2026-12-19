import { useEffect, useState } from 'react';
import { applyAction, chooseAiAction, createDuel, type Action, type DuelEvent, type DuelSetup, type DuelState, type DuelStep } from '../../engine';

interface Frame {
  state: DuelState;
  event: DuelEvent | null;
  remaining: DuelStep[];
}

function settled(state: DuelState): Frame {
  return { state, event: null, remaining: [] };
}

function nextFrame(state: DuelState, steps: DuelStep[]): Frame {
  const [first, ...remaining] = steps;
  return first ? { ...first, remaining } : settled(state);
}

function resolve(state: DuelState, action: Action): Frame {
  const result = applyAction(state, action);
  return nextFrame(result.state, result.steps);
}

function eventDuration(event: DuelEvent): number {
  switch (event.type) {
    case 'attack': return 140;
    case 'damage':
    case 'damageMage':
    case 'fatigue': return 130;
    case 'summon':
    case 'move':
    case 'attune':
    case 'duelEnd': return 160;
    default: return 25;
  }
}

/** Plays a duel from a setup, or from a ready-made state (a puzzle). */
export function useDuelPlayback(setup: DuelSetup | undefined, initial?: DuelState) {
  const [frame, setFrame] = useState(() => settled(initial ?? createDuel(setup!)));
  const { event, remaining, state } = frame;
  const rivalTurn = state.phase === 'main' && state.turn === 'e' && !state.hotseat;   // hotseat: a person plays it
  const busy = event !== null || rivalTurn;

  useEffect(() => {
    if (!event && !rivalTurn) return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const delay = reducedMotion ? 0 : event ? eventDuration(event) : 200;
    const timer = window.setTimeout(() => {
      const next = event ? nextFrame(state, remaining) : resolve(state, chooseAiAction(state));
      setFrame(current => current === frame ? next : current);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [event, frame, remaining, rivalTurn, state]);

  function submit(action: Action) {
    if (busy || state.phase === 'over') return;
    setFrame(current => current === frame ? resolve(state, action) : current);
  }

  return { state, event, busy, submit };
}
