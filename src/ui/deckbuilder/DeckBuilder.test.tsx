// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DECK_SLOTS, type DeckStore } from '../../decks';
import { DeckBuilder } from './DeckBuilder';

const STARTER: DeckStore = {
  slots: [{ name: 'Starter', cards: { e1: 2, t1: 2 } }, { name: 'Other', cards: { g1: 1 } }, ...Array<null>(DECK_SLOTS - 2).fill(null)],
  active: 0,
};

function setup(initial = STARTER, budget = 150) {
  const changes: DeckStore[] = [];
  const onClose = vi.fn();
  function Harness() {
    const [store, setStore] = useState(initial);
    return <DeckBuilder store={store} collection={['e1', 'e2', 'e7', 't1', 'g1']} budget={budget} onClose={onClose}
      onChange={s => { changes.push(s); setStore(s); }} />;
  }
  render(<Harness />);
  const last = () => changes[changes.length - 1]!;
  const card = (id: string) => document.querySelector(`[data-card="${id}"]`)!.closest('[title]') as HTMLElement;
  return { changes, onClose, last, card };
}
const key = (code: string) => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); });

afterEach(cleanup);

describe('DeckBuilder', () => {
  it('adds on click and removes on right-click, immutably', () => {
    const { changes, last, card } = setup();
    fireEvent.click(card('e1'));
    expect(last().slots[0]!.cards.e1).toBe(3);
    expect(STARTER.slots[0]!.cards.e1).toBe(2);
    fireEvent.click(card('e1')); // a 4th copy is refused
    expect(changes.length).toBe(1);
    expect(screen.getByRole('status').textContent).toMatch(/3 copies/);
    fireEvent.contextMenu(card('t1'));
    expect(last().slots[0]!.cards.t1).toBe(1);
  });

  it('shows size errors and the points meter', () => {
    setup();
    expect(screen.getByText('Too few cards: 4 / 20')).toBeTruthy();
    expect(screen.getByTestId('points').textContent).toContain('/ 150');
  });

  it('keeps the keys it uses away from the app, and closes on Esc and D', () => {
    const { onClose } = setup();
    const appKeys = vi.fn();
    window.addEventListener('keydown', appKeys);
    key('Escape');
    key('KeyD');
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(appKeys).not.toHaveBeenCalled();
    window.removeEventListener('keydown', appKeys);
  });

  it('moves a cursor with the arrows and adds / removes with Space and X', () => {
    const { last } = setup();
    key('ArrowRight'); // shows the cursor on the first card (Cinder Imp)
    key('ArrowRight'); // Spark
    key('Space');
    expect(last().slots[0]!.cards.e2).toBe(1);
    key('KeyX');
    expect(last().slots[0]!.cards.e2).toBeUndefined();
  });

  it('switches slots with S and digits, and deletes only after a confirm', () => {
    const { last } = setup();
    key('KeyS');
    expect(screen.getByLabelText('Saved decks')).toBeTruthy();
    key('Digit2');
    expect(last().active).toBe(1);
    key('KeyS');
    key('KeyS');
    fireEvent.click(screen.getAllByLabelText('Delete')[0]!);
    expect(last().slots[0]).not.toBeNull();
    fireEvent.click(screen.getByText('Sure? Delete'));
    expect(last().slots[0]).toBeNull();
    expect(last().active).toBe(1);
  });

  it('renames the active deck', () => {
    const { last } = setup();
    fireEvent.change(screen.getByLabelText('Deck name'), { target: { value: 'Steam' } });
    expect(last().slots[0]!.name).toBe('Steam');
  });
});
