import { describe, expect, it, vi } from 'vitest';
import { CommandRegistry } from './CommandRegistry';

describe('CommandRegistry', () => {
  it('registers and executes commands', async () => {
    const registry = new CommandRegistry();
    const handler = vi.fn();
    registry.register({ id: 'test.run', title: 'Run test', handler });

    await registry.execute('test.run', { value: 1 });

    expect(handler).toHaveBeenCalledWith({ value: 1 });
    expect(registry.has('test.run')).toBe(true);
    expect(registry.list()).toHaveLength(1);
  });

  it('rejects duplicate ids', () => {
    const registry = new CommandRegistry();
    registry.register({
      id: 'test.same',
      title: 'First',
      handler: () => undefined,
    });

    expect(() =>
      registry.register({
        id: 'test.same',
        title: 'Second',
        handler: () => undefined,
      }),
    ).toThrow('Command already registered: test.same');
  });

  it('unregisters only the original registration', () => {
    const registry = new CommandRegistry();
    const first = { id: 'test.same', title: 'First', handler: () => undefined };
    const unregister = registry.register(first);
    unregister();
    const second = {
      id: 'test.same',
      title: 'Second',
      handler: () => undefined,
    };
    registry.register(second);

    unregister();
    expect(registry.get('test.same')).toBe(second);
  });

  it('checks context availability', () => {
    const registry = new CommandRegistry();
    registry.register({
      id: 'editor.format',
      title: 'Format',
      contexts: ['editor'],
      handler: () => undefined,
    });

    expect(registry.isAvailableIn('editor.format', 'editor')).toBe(true);
    expect(registry.isAvailableIn('editor.format', 'fileTree')).toBe(false);
    expect(registry.isAvailableIn('missing', 'editor')).toBe(false);
  });

  it('throws for unknown commands', async () => {
    const registry = new CommandRegistry();
    await expect(registry.execute('missing')).rejects.toThrow(
      'Unknown command: missing',
    );
  });
});
