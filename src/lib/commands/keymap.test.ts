import { describe, expect, it } from 'vitest';
import {
  applyKeymapOverrides,
  formatKeybinding,
  eventMatchesKeybinding,
  parseKeybinding,
  resolveKeybinding,
  type KeyBinding,
} from './keymap';

describe('keybinding overrides', () => {
  it('replaces a command binding in the same context', () => {
    const result = applyKeymapOverrides(
      bindings,
      [{ command: 'editor.bold', key: 'Mod+Shift+B' }],
      (command) => command === 'editor.bold',
    );

    expect(
      result.find((binding) => binding.command === 'editor.bold'),
    ).toMatchObject({
      key: 'Mod+Shift+B',
      context: 'editor',
    });
    expect(result.some((binding) => binding.command === 'sidebar.toggle')).toBe(
      true,
    );
  });

  it('ignores unknown commands and malformed keys', () => {
    const result = applyKeymapOverrides(bindings, [
      { command: 'missing', key: 'Mod+M' },
      { command: 'palette.show', key: 'Not+A+Key' },
    ]);

    expect(result).toEqual(bindings);
  });
});

describe('keybinding formatting', () => {
  it('formats conventional shortcuts for Linux', () => {
    expect(formatKeybinding('Mod+Shift+P', 'linux')).toBe('Ctrl+Shift+P');
    expect(formatKeybinding('Mod+Alt+Left', 'linux')).toBe('Ctrl+Alt+←');
  });

  it('uses compact macOS symbols', () => {
    expect(formatKeybinding('Mod+Shift+P', 'macos')).toBe('⇧⌘P');
  });
});

function keydown(init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent('keydown', { cancelable: true, ...init });
}

const bindings: KeyBinding[] = [
  { command: 'palette.show', key: 'Mod+Shift+P', context: 'window' },
  { command: 'editor.bold', key: 'Mod+B', context: 'editor' },
  { command: 'sidebar.toggle', key: 'Mod+B', context: 'window' },
  { command: 'tree.rename', key: 'F2', context: 'fileTree' },
  {
    command: 'tabs.next',
    key: 'Ctrl+Tab',
    context: 'window',
    platform: 'linux',
  },
];

describe('keymap parsing', () => {
  it('maps Mod to Ctrl on Linux and Meta on macOS', () => {
    expect(parseKeybinding('Mod+Shift+P', 'linux')).toMatchObject({
      key: 'p',
      ctrl: true,
      meta: false,
      shift: true,
    });
    expect(parseKeybinding('Mod+Shift+P', 'macos')).toMatchObject({
      key: 'p',
      ctrl: false,
      meta: true,
      shift: true,
    });
  });

  it('rejects unknown modifiers and empty bindings', () => {
    expect(parseKeybinding('', 'linux')).toBeNull();
    expect(parseKeybinding('Hyper+P', 'linux')).toBeNull();
  });

  it('matches keyboard events without accepting extra modifiers', () => {
    expect(
      eventMatchesKeybinding(
        keydown({ key: 'p', ctrlKey: true, shiftKey: true }),
        'Mod+Shift+P',
        'linux',
      ),
    ).toBe(true);
    expect(
      eventMatchesKeybinding(
        keydown({ key: 'p', ctrlKey: true, altKey: true }),
        'Mod+P',
        'linux',
      ),
    ).toBe(false);
  });
});

describe('keybinding resolution', () => {
  it('prefers an editor binding over a window binding', () => {
    const event = keydown({ key: 'b', ctrlKey: true });

    expect(resolveKeybinding(event, bindings, 'editor', 'linux')).toBe(
      'editor.bold',
    );
    expect(resolveKeybinding(event, bindings, 'fileTree', 'linux')).toBe(
      'sidebar.toggle',
    );
  });

  it('keeps reserved window bindings available from the editor', () => {
    const event = keydown({ key: 'P', ctrlKey: true, shiftKey: true });

    expect(resolveKeybinding(event, bindings, 'editor', 'linux')).toBe(
      'palette.show',
    );
  });

  it('respects platform-specific bindings', () => {
    const event = keydown({ key: 'Tab', ctrlKey: true });

    expect(resolveKeybinding(event, bindings, 'window', 'linux')).toBe(
      'tabs.next',
    );
    expect(resolveKeybinding(event, bindings, 'window', 'macos')).toBeNull();
  });

  it('does not fall back to window bindings inside modal dialogs', () => {
    const event = keydown({ key: 'P', ctrlKey: true, shiftKey: true });

    expect(resolveKeybinding(event, bindings, 'dialog', 'linux')).toBeNull();
  });

  it('ignores already-prevented and composing events', () => {
    const prevented = keydown({ key: 'P', ctrlKey: true, shiftKey: true });
    prevented.preventDefault();
    const composing = keydown({
      key: 'P',
      ctrlKey: true,
      shiftKey: true,
      isComposing: true,
    });

    expect(
      resolveKeybinding(prevented, bindings, 'editor', 'linux'),
    ).toBeNull();
    expect(
      resolveKeybinding(composing, bindings, 'editor', 'linux'),
    ).toBeNull();
  });
});
