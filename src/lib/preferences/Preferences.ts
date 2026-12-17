import type { CommandContext } from '../commands/CommandRegistry';

export type LayoutMode = 'split' | 'editor';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface KeymapOverride {
  command: string;
  key: string;
  context?: CommandContext;
  platform?: 'linux' | 'macos' | 'windows';
}

export interface Preferences {
  layout: LayoutMode;
  splitRatio: number;
  zenMode: boolean;
  focusMode: boolean;
  typewriterMode: boolean;
  fontSize: number;
  theme: ThemePreference;
  keymapOverrides: KeymapOverride[];
}

export const DEFAULT_PREFERENCES: Preferences = {
  layout: 'split',
  splitRatio: 0.5,
  zenMode: false,
  focusMode: false,
  typewriterMode: false,
  fontSize: 16,
  theme: 'system',
  keymapOverrides: [],
};
