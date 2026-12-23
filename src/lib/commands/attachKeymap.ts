import type { CommandContext, CommandRegistry } from './CommandRegistry';
import {
  detectTargetOS,
  resolveKeybinding,
  type KeyBinding,
  type TargetOS,
} from './keymap';

export interface KeymapAttachmentOptions {
  registry: CommandRegistry;
  bindings: readonly KeyBinding[] | (() => readonly KeyBinding[]);
  getContext: () => CommandContext;
  targetOS?: TargetOS;
  onError?: (error: unknown, commandId: string) => void;
}

/**
 * Attaches a bubbling keydown listener. Editor keymaps get first chance to
 * handle and prevent their own events; the application only handles events
 * that remain unclaimed.
 */
export function attachKeymap(
  target: Pick<Window, 'addEventListener' | 'removeEventListener'>,
  options: KeymapAttachmentOptions,
): () => void {
  const targetOS = options.targetOS ?? detectTargetOS();

  const listener = (event: Event) => {
    const keyboardEvent = event as KeyboardEvent;
    const bindings =
      typeof options.bindings === 'function'
        ? options.bindings()
        : options.bindings;
    const commandId = resolveKeybinding(
      keyboardEvent,
      bindings,
      options.getContext(),
      targetOS,
    );
    if (!commandId) return;

    keyboardEvent.preventDefault();
    void options.registry.execute(commandId).catch((error: unknown) => {
      options.onError?.(error, commandId);
    });
  };

  target.addEventListener('keydown', listener);
  return () => target.removeEventListener('keydown', listener);
}
