import type { CommandContext } from '../commands/CommandRegistry';

export type LayoutMode = 'split' | 'editor';
export type ThemePreference = 'system' | 'light' | 'dark';
export type ThemeTransitionPreference =
  | 'simple'
  | 'soft'
  | 'crossfade'
  | 'circular'
  | 'circular-top-right'
  | 'layered';
export type EditorFontPreference =
  'commit-mono' | 'recursive-mono' | 'ibm-plex-mono' | 'dm-mono';
export type ReadingFontPreference = 'literata' | 'source-serif-4' | 'alegreya';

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
  editorFont: EditorFontPreference;
  readingFont: ReadingFontPreference;
  theme: ThemePreference;
  themeTransition: ThemeTransitionPreference;
  syntaxColors: boolean;
  spellcheckEnabled: boolean;
  spellcheckLanguage: 'en' | 'es';
  keymapOverrides: KeymapOverride[];
  showWordCount: boolean;
  showCharacterCount: boolean;
  showReadingTime: boolean;
  showSelectionCount: boolean;
}

export type WritingMode = 'normal' | 'zen' | 'focus' | 'typewriter';

export function activeWritingMode(
  preferences: Pick<Preferences, 'zenMode' | 'focusMode' | 'typewriterMode'>,
): WritingMode {
  if (preferences.zenMode) return 'zen';
  if (preferences.focusMode) return 'focus';
  if (preferences.typewriterMode) return 'typewriter';
  return 'normal';
}

export function writingModePatch(
  mode: WritingMode,
): Pick<Preferences, 'zenMode' | 'focusMode' | 'typewriterMode'> {
  return {
    zenMode: mode === 'zen',
    focusMode: mode === 'focus',
    typewriterMode: mode === 'typewriter',
  };
}

export function normalizeWritingModes(preferences: Preferences): Preferences {
  return {
    ...preferences,
    ...writingModePatch(activeWritingMode(preferences)),
  };
}

export const DEFAULT_PREFERENCES: Preferences = {
  layout: 'split',
  splitRatio: 0.5,
  zenMode: false,
  focusMode: false,
  typewriterMode: false,
  fontSize: 14,
  editorFont: 'commit-mono',
  readingFont: 'literata',
  theme: 'system',
  themeTransition: 'simple',
  syntaxColors: true,
  spellcheckEnabled: false,
  spellcheckLanguage: 'es',
  keymapOverrides: [],
  showWordCount: true,
  showCharacterCount: false,
  showReadingTime: true,
  showSelectionCount: true,
};
