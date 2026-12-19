import { getCard } from '../data/catalog';
import { ELEMENTS } from '../data/elements';
import { elementPower, tidePhase, unitConditions, type Action, type DuelResult, type DuelState, type SideId } from '../engine';

export function describeAction(state: DuelState, action: Action): string {
  const card = 'handIndex' in action ? state[state.turn].hand[action.handIndex] : undefined;
  return card ? `${getCard(card).name} · ${JSON.stringify(action)}` : JSON.stringify(action);
}

export function describeState(state: DuelState, showRivalHand: boolean): string {
  const rows = [`Round ${state.round} (${tidePhase(state)}) · ${state.phase} · ${state.names[state.turn]}`];
  for (const side of ['e', 'p'] satisfies SideId[]) {
    const duelist = state[side];
    rows.push(`${state.names[side]}  Life ${duelist.life}/${duelist.maxLife}  Mana ${duelist.mana}/${duelist.maxMana}  Deck ${duelist.deck.length}  Hand ${duelist.hand.length}`);
    rows.push(`  Attunement / power  ${ELEMENTS.map(element => `${element} ${duelist.attune[element]}/${elementPower(state, side, element)}`).join('  ')}`);
    rows.push(`  Lanes  ${duelist.slots.map((unit, index) => {
      if (!unit) return `${index} empty`;
      const conditions = [unit.sick && 'summoning', ...unitConditions(unit).map(c => c.toLowerCase()), ...unit.kw].filter(Boolean);
      const status = conditions.length ? ` [${conditions.join(', ')}]` : '';
      return `${index} ${getCard(unit.id).name} ${unit.atk}/${unit.hp}${status}`;
    }).join(' | ')}`);
    if (side === 'p' || showRivalHand) {
      rows.push(`  Hand  ${duelist.hand.map((id, index) => {
        const card = getCard(id);
        return `${index} ${card.name} (${card.cost})`;
      }).join(' | ') || 'empty'}`);
    }
  }
  return rows.join('\n');
}

export function describeResult(result: DuelResult | null): string {
  if (!result) return 'Duel in progress';
  if (result.winner === 'draw') return `Draw in round ${result.rounds}`;
  return `${result.winner === 'player' ? 'Player' : 'Rival'} wins in round ${result.rounds}`;
}
