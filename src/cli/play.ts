import { createInterface } from 'node:readline';
import { applyAction, chooseAiAction, createDuel, duelResult, legalActions, type Action, type DuelSetup } from '../engine';
import { writeRecording } from './duels';
import { describeAction, describeResult, describeState } from './format';

export async function play(setup: DuelSetup, maxActions: number, recordFile?: string): Promise<number> {
  let state = createDuel(setup);
  const actions: Action[] = [];
  const reader = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const input = reader[Symbol.asyncIterator]();
  try {
    while (state.phase !== 'over' && actions.length < maxActions) {
      let action: Action;
      if (state.turn === 'e') {
        action = chooseAiAction(state);
        console.log(`${state.names.e}: ${describeAction(state, action)}`);
      } else {
        console.log(`\n${describeState(state, false)}`);
        const legal = legalActions(state);
        legal.forEach((candidate, index) => console.log(`  ${index + 1}. ${describeAction(state, candidate)}`));
        while (true) {
          process.stdout.write('Action number or q to quit > ');
          const line = await input.next();
          const choice = line.value?.trim().toLowerCase();
          if (line.done || choice === 'q') return 0;
          const candidate = /^\d+$/.test(choice ?? '') ? legal[Number(choice) - 1] : undefined;
          if (candidate) {
            action = candidate;
            break;
          }
          console.log('Choose an action number from the list.');
        }
      }
      const resolved = applyAction(state, action);
      actions.push(action);
      for (const { event } of resolved.steps) {
        if (event.type !== 'draw' && event.type !== 'turnStart') console.log(`  ${JSON.stringify(event)}`);
      }
      state = resolved.state;
    }

    const result = duelResult(state);
    console.log(`\n${describeState(state, false)}\n${describeResult(result)}`);
    if (!result) console.error(`Stopped after ${maxActions} actions.`);
    return result ? 0 : 1;
  } finally {
    reader.close();
    if (recordFile !== undefined) writeRecording(recordFile, { setup, actions });
  }
}
