import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import QuickOpen from './QuickOpen.svelte';
import type { QuickOpenItem } from './QuickOpenService';

afterEach(() => cleanup());

function items(count: number): QuickOpenItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `file:${index}`,
    kind: 'file',
    title: `Document ${index}.md`,
    subtitle: `/notes/Document ${index}.md`,
    path: `/notes/Document ${index}.md`,
  }));
}

function mockListGeometry(results: HTMLElement): void {
  results.getBoundingClientRect = () =>
    ({
      top: 0,
      bottom: 120,
      left: 0,
      right: 320,
      width: 320,
      height: 120,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  const options = [...results.querySelectorAll('button')];
  for (const [index, option] of options.entries()) {
    option.getBoundingClientRect = () => {
      const top = index * 40 - results.scrollTop;
      return {
        top,
        bottom: top + 40,
        left: 0,
        right: 320,
        width: 320,
        height: 40,
        x: 0,
        y: top,
        toJSON: () => ({}),
      } as DOMRect;
    };
  }
}

function expectSelectedOptionVisible(results: HTMLElement): void {
  const selected = results.querySelector<HTMLElement>('.selected');
  if (!selected) throw new Error('No selected option');
  const bounds = selected.getBoundingClientRect();
  expect(bounds.top).toBeGreaterThanOrEqual(0);
  expect(bounds.bottom).toBeLessThanOrEqual(120);
}

describe('QuickOpen', () => {
  it('keeps keyboard selection visible without moving focus from the input', async () => {
    render(QuickOpen, {
      props: { items: items(40), onselect: vi.fn(), onclose: vi.fn() },
    });
    const input = screen.getByRole('combobox', {
      name: 'Quick open files',
    });
    const results = screen.getByRole('list', { name: 'Documents' });
    mockListGeometry(results);

    for (let index = 0; index < 12; index += 1) {
      await fireEvent.keyDown(input, { key: 'ArrowDown' });
    }

    await waitFor(() => expectSelectedOptionVisible(results));
    expect(document.activeElement).toBe(input);

    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    await waitFor(() => expectSelectedOptionVisible(results));
    expect(document.activeElement).toBe(input);
  });

  it('executes the selected item with Enter and closes with Escape', async () => {
    const onselect = vi.fn();
    const onclose = vi.fn();
    render(QuickOpen, { props: { items: items(3), onselect, onclose } });
    const input = screen.getByRole('combobox', {
      name: 'Quick open files',
    });

    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'file:1' }),
    );

    await fireEvent.keyDown(input, { key: 'Escape' });
    expect(onclose).toHaveBeenCalledOnce();
  });
});
