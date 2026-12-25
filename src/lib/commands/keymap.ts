import { COMMAND_CONTEXTS, type CommandContext } from './CommandRegistry';

export type TargetOS = 'linux' | 'macos' | 'windows' | 'unknown';

export interface KeyBinding {
  command: string;
  key: string;
  context: CommandContext;
  platform?: Exclude<TargetOS, 'unknown'>;
}

export interface KeymapOverride {
  command: string;
  key: string;
  context?: CommandContext;
  platform?: Exclude<TargetOS, 'unknown'>;
}

interface ParsedKeybinding {
  key: string;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
}

const MODIFIER_ALIASES: Record<string, 'ctrl' | 'meta' | 'alt' | 'shift'> = {
  ctrl: 'ctrl',
  control: 'ctrl',
  cmd: 'meta',
  command: 'meta',
  meta: 'meta',
  alt: 'alt',
  option: 'alt',
  shift: 'shift',
};

export function detectTargetOS(): TargetOS {
  if (typeof navigator === 'undefined') return 'unknown';
  const platform = navigator.userAgent.toLowerCase();
  if (platform.includes('mac')) return 'macos';
  if (platform.includes('win')) return 'windows';
  if (platform.includes('linux')) return 'linux';
  return 'unknown';
}

export function normalizeKeyName(key: string): string {
  if (key === ' ') return 'space';
  if (key === 'Esc') return 'escape';
  return key.toLowerCase();
}

export function parseKeybinding(
  binding: string,
  targetOS: TargetOS,
): ParsedKeybinding | null {
  const parts = binding.split('+').filter(Boolean);
  if (parts.length === 0) return null;

  const mainKey = parts.pop();
  if (!mainKey) return null;

  const parsed: ParsedKeybinding = {
    key: normalizeKeyName(mainKey),
    ctrl: false,
    meta: false,
    alt: false,
    shift: false,
  };

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === 'mod') {
      if (targetOS === 'macos') parsed.meta = true;
      else parsed.ctrl = true;
      continue;
    }

    const modifier = MODIFIER_ALIASES[lower];
    if (!modifier) return null;
    parsed[modifier] = true;
  }

  return parsed;
}

export function eventMatchesKeybinding(
  event: KeyboardEvent,
  binding: string,
  targetOS: TargetOS,
): boolean {
  if (event.isComposing) return false;

  const parsed = parseKeybinding(binding, targetOS);
  if (!parsed) return false;

  return (
    normalizeKeyName(event.key) === parsed.key &&
    event.ctrlKey === parsed.ctrl &&
    event.metaKey === parsed.meta &&
    event.altKey === parsed.alt &&
    event.shiftKey === parsed.shift
  );
}

export function resolveKeybinding(
  event: KeyboardEvent,
  bindings: readonly KeyBinding[],
  context: CommandContext,
  targetOS: TargetOS = detectTargetOS(),
): string | null {
  if (event.isComposing || event.defaultPrevented) return null;

  const candidates = bindings.filter(
    (binding) =>
      (!binding.platform || binding.platform === targetOS) &&
      eventMatchesKeybinding(event, binding.key, targetOS),
  );

  const contextual = candidates.find((binding) => binding.context === context);
  if (contextual) return contextual.command;

  if (context !== 'window' && context !== 'dialog') {
    const windowBinding = candidates.find(
      (binding) => binding.context === 'window',
    );
    if (windowBinding) return windowBinding.command;
  }

  return null;
}

export function formatKeybinding(binding: string, targetOS: TargetOS): string {
  const labels: Record<string, string> = {
    mod: targetOS === 'macos' ? '⌘' : 'Ctrl',
    ctrl: targetOS === 'macos' ? '⌃' : 'Ctrl',
    cmd: targetOS === 'macos' ? '⌘' : 'Super',
    meta: targetOS === 'macos' ? '⌘' : 'Super',
    alt: targetOS === 'macos' ? '⌥' : 'Alt',
    option: targetOS === 'macos' ? '⌥' : 'Alt',
    shift: targetOS === 'macos' ? '⇧' : 'Shift',
    escape: 'Esc',
    left: '←',
    right: '→',
    up: '↑',
    down: '↓',
    arrowleft: '←',
    arrowright: '→',
    arrowup: '↑',
    arrowdown: '↓',
    ' ': 'Space',
  };
  const macModifierOrder: Record<string, number> = {
    ctrl: 0,
    control: 0,
    alt: 1,
    option: 1,
    shift: 2,
    mod: 3,
    cmd: 3,
    meta: 3,
  };

  const formatPart = (part: string) => {
    const lower = part.toLowerCase();
    if (labels[lower]) return labels[lower];
    return part.length === 1 ? part.toUpperCase() : part;
  };

  const parts = binding.split('+').filter(Boolean);
  const mainKey = parts.pop();
  if (!mainKey) return '';

  if (targetOS === 'macos') {
    const modifiers = parts.sort(
      (left, right) =>
        (macModifierOrder[left.toLowerCase()] ?? 99) -
        (macModifierOrder[right.toLowerCase()] ?? 99),
    );
    return [...modifiers.map(formatPart), formatPart(mainKey)].join('');
  }

  return [...parts.map(formatPart), formatPart(mainKey)].join('+');
}

export function applyKeymapOverrides(
  bindings: readonly KeyBinding[],
  overrides: readonly KeymapOverride[],
  isKnownCommand: (command: string) => boolean = () => false,
): KeyBinding[] {
  let result = [...bindings];

  for (const override of overrides) {
    if (!isKnownCommand(override.command)) continue;
    if (!parseKeybinding(override.key, 'linux')) continue;

    const existing = result.find(
      (binding) => binding.command === override.command,
    );
    const context = override.context ?? existing?.context ?? 'window';
    if (!COMMAND_CONTEXTS.includes(context)) continue;

    result = result.filter(
      (binding) =>
        !(
          binding.command === override.command &&
          binding.context === context &&
          (!override.platform || binding.platform === override.platform)
        ),
    );
    result.push({
      command: override.command,
      key: override.key,
      context,
      platform: override.platform,
    });
  }

  return result;
}
