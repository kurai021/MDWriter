import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CommandPalette from './CommandPalette.svelte';
import { CommandRegistry, type KeyBinding } from '../commands';

const bindings: KeyBinding[] = [
  { command: 'test.run', key: 'Mod+Shift+T', context: 'window' },
];

afterEach(() => cleanup());

describe('CommandPalette', () => {
  it('filters commands and executes the selected command', async () => {
    const registry = new CommandRegistry();
    const run = vi.fn();
    const close = vi.fn();
    registry.register({
      id: 'test.run',
      title: 'Run Fixture',
      category: 'Test',
      handler: run,
    });
    registry.register({
      id: 'palette.close',
      title: 'Close Palette',
      showInPalette: false,
      handler: close,
    });

    render(CommandPalette, {
      props: { registry, bindings, targetOS: 'linux' },
    });

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Ctrl+Shift+T')).toBeTruthy();

    const input = screen.getByRole('combobox');
    await fireEvent.input(input, { target: { value: 'fixture' } });
    await fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => expect(run).toHaveBeenCalledOnce());
    expect(close).toHaveBeenCalledOnce();
  });

  it('closes through the palette.close command on Escape', async () => {
    const registry = new CommandRegistry();
    const close = vi.fn();
    registry.register({ id: 'palette.close', title: 'Close', handler: close });

    render(CommandPalette, { props: { registry, bindings: [] } });
    const input = screen.getByRole('combobox');
    await fireEvent.keyDown(input, { key: 'Escape' });

    await waitFor(() => expect(close).toHaveBeenCalledOnce());
  });

  it('shows an empty state for unmatched queries', async () => {
    const registry = new CommandRegistry();
    registry.register({
      id: 'palette.close',
      title: 'Close',
      handler: () => undefined,
    });

    render(CommandPalette, { props: { registry, bindings: [] } });
    const input = screen.getByRole('combobox');
    await fireEvent.input(input, { target: { value: 'does-not-exist' } });

    expect(screen.getByText('No matching commands')).toBeTruthy();
  });

  it('keeps the active command visible and retains input focus in a long list', async () => {
    const registry = new CommandRegistry();
    for (let index = 0; index < 40; index += 1) {
      registry.register({
        id: `test.command${index}`,
        title: `Command ${index}`,
        handler: () => undefined,
      });
    }
    registry.register({
      id: 'palette.close',
      title: 'Close Palette',
      showInPalette: false,
      handler: () => undefined,
    });

    render(CommandPalette, { props: { registry, bindings: [] } });
    const input = screen.getByRole('combobox');
    const results = screen.getByRole('list', { name: 'Commands' });
    results.getBoundingClientRect = () =>
      ({
        top: 0,
        bottom: 120,
        left: 0,
        right: 300,
        width: 300,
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
          right: 300,
          width: 300,
          height: 40,
          x: 0,
          y: top,
          toJSON: () => ({}),
        } as DOMRect;
      };
    }

    for (let index = 0; index < 10; index += 1) {
      await fireEvent.keyDown(input, { key: 'ArrowDown' });
    }

    await waitFor(() => {
      const selected = results.querySelector<HTMLElement>('.selected');
      if (!selected) throw new Error('No selected command');
      const bounds = selected.getBoundingClientRect();
      expect(bounds.top).toBeGreaterThanOrEqual(0);
      expect(bounds.bottom).toBeLessThanOrEqual(120);
    });
    expect(document.activeElement).toBe(input);

    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    await waitFor(() => {
      const selected = results.querySelector<HTMLElement>('.selected');
      if (!selected) throw new Error('No selected command');
      const bounds = selected.getBoundingClientRect();
      expect(bounds.top).toBeGreaterThanOrEqual(0);
      expect(bounds.bottom).toBeLessThanOrEqual(120);
    });
    expect(document.activeElement).toBe(input);
  });
});
