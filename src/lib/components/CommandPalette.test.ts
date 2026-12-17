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
});
