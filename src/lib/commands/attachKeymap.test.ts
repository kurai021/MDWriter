import { describe, expect, it, vi } from 'vitest';
import { attachKeymap } from './attachKeymap';
import { CommandRegistry } from './CommandRegistry';
import type { KeyBinding } from './keymap';

const bindings: KeyBinding[] = [
  { command: 'palette.show', key: 'Mod+Shift+P', context: 'window' },
];

describe('attachKeymap', () => {
  it('executes a command and prevents the browser default', async () => {
    const registry = new CommandRegistry();
    const handler = vi.fn();
    registry.register({ id: 'palette.show', title: 'Palette', handler });
    const detach = attachKeymap(window, {
      registry,
      bindings,
      getContext: () => 'editor',
      targetOS: 'linux',
    });
    const event = new KeyboardEvent('keydown', {
      key: 'P',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });

    window.dispatchEvent(event);
    await vi.waitFor(() => expect(handler).toHaveBeenCalledOnce());

    expect(event.defaultPrevented).toBe(true);
    detach();
  });

  it('ignores events already claimed by an editor', () => {
    const registry = new CommandRegistry();
    const handler = vi.fn();
    registry.register({ id: 'palette.show', title: 'Palette', handler });
    const detach = attachKeymap(window, {
      registry,
      bindings,
      getContext: () => 'editor',
      targetOS: 'linux',
    });
    const editor = document.createElement('div');
    document.body.append(editor);
    const claim = (event: Event) => event.preventDefault();
    editor.addEventListener('keydown', claim);
    const event = new KeyboardEvent('keydown', {
      key: 'P',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
      bubbles: true,
    });

    editor.dispatchEvent(event);

    expect(handler).not.toHaveBeenCalled();
    editor.removeEventListener('keydown', claim);
    editor.remove();
    detach();
  });

  it('dispatches search-panel history bindings in the search context', async () => {
    const registry = new CommandRegistry();
    const handler = vi.fn();
    registry.register({
      id: 'document.undo',
      title: 'Undo Document Change',
      contexts: ['search'],
      handler,
    });
    const detach = attachKeymap(window, {
      registry,
      bindings: [{ command: 'document.undo', key: 'Mod+Z', context: 'search' }],
      getContext: () => 'search',
      targetOS: 'linux',
    });
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();
    const event = new KeyboardEvent('keydown', {
      key: 'z',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    button.dispatchEvent(event);

    await vi.waitFor(() => expect(handler).toHaveBeenCalledOnce());
    expect(event.defaultPrevented).toBe(true);
    detach();
    button.remove();
  });

  it('stops dispatching after detachment', () => {
    const registry = new CommandRegistry();
    const handler = vi.fn();
    registry.register({ id: 'palette.show', title: 'Palette', handler });
    const detach = attachKeymap(window, {
      registry,
      bindings,
      getContext: () => 'window',
      targetOS: 'linux',
    });

    detach();
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'P', ctrlKey: true, shiftKey: true }),
    );

    expect(handler).not.toHaveBeenCalled();
  });
});
