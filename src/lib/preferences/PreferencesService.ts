import { writable, type Readable } from 'svelte/store';
import type { Platform } from '../platform';
import {
  DEFAULT_PREFERENCES,
  normalizeWritingModes,
  writingModePatch,
  type Preferences,
} from './Preferences';

const STORAGE_KEY = 'preferences';

export class PreferencesService implements Readable<Preferences> {
  private readonly store = writable<Preferences>(DEFAULT_PREFERENCES);
  private state: Preferences = DEFAULT_PREFERENCES;
  private pending: Preferences | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  readonly ready: Promise<void>;

  constructor(private readonly platform: Platform) {
    this.ready = this.load();
  }

  readonly subscribe = this.store.subscribe;

  getSnapshot(): Preferences {
    return this.state;
  }

  async update(patch: Partial<Preferences>): Promise<void> {
    await this.ready;
    this.setState(applyExclusiveModes(this.state, patch));
    this.pending = this.state;

    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, 150);
  }

  async flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const state = this.pending;
    if (!state) return;
    this.pending = null;
    await this.platform.writeJson(STORAGE_KEY, state);
  }

  private async load(): Promise<void> {
    try {
      const stored = await this.platform.readJson<unknown>(STORAGE_KEY);
      this.setState(parsePreferences(stored));
    } catch {
      this.setState(DEFAULT_PREFERENCES);
    }
  }

  private setState(state: Preferences): void {
    this.state = state;
    this.store.set(state);
  }
}

export function parsePreferences(value: unknown): Preferences {
  if (typeof value !== 'object' || value === null) return DEFAULT_PREFERENCES;
  const candidate = value as Partial<Preferences>;

  return normalizeWritingModes({
    layout: candidate.layout === 'editor' ? 'editor' : 'split',
    splitRatio: clamp(candidate.splitRatio, 0.2, 0.8, 0.5),
    zenMode: candidate.zenMode === true,
    focusMode: candidate.focusMode === true,
    typewriterMode: candidate.typewriterMode === true,
    fontSize: clamp(candidate.fontSize, 10, 32, 16),
    editorFont: isEditorFont(candidate.editorFont)
      ? candidate.editorFont
      : 'commit-mono',
    readingFont: isReadingFont(candidate.readingFont)
      ? candidate.readingFont
      : 'literata',
    theme:
      candidate.theme === 'light' || candidate.theme === 'dark'
        ? candidate.theme
        : 'system',
    themeTransition: isThemeTransition(candidate.themeTransition)
      ? candidate.themeTransition
      : 'simple',
    syntaxColors: candidate.syntaxColors !== false,
    spellcheckEnabled: candidate.spellcheckEnabled === true,
    spellcheckLanguage: candidate.spellcheckLanguage === 'en' ? 'en' : 'es',
    keymapOverrides: Array.isArray(candidate.keymapOverrides)
      ? candidate.keymapOverrides.filter(isKeymapOverride)
      : [],
    showWordCount: candidate.showWordCount !== false,
    showCharacterCount: candidate.showCharacterCount === true,
    showReadingTime: candidate.showReadingTime !== false,
    showSelectionCount: candidate.showSelectionCount !== false,
  });
}

function applyExclusiveModes(
  current: Preferences,
  patch: Partial<Preferences>,
): Preferences {
  const merged = { ...current, ...patch };
  if (patch.zenMode === true) {
    return { ...merged, ...writingModePatch('zen') };
  }
  if (patch.focusMode === true) {
    return { ...merged, ...writingModePatch('focus') };
  }
  if (patch.typewriterMode === true) {
    return { ...merged, ...writingModePatch('typewriter') };
  }
  return normalizeWritingModes(merged);
}

function clamp(
  value: unknown,
  minimum: number,
  maximum: number,
  fallback: number,
): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(maximum, Math.max(minimum, value))
    : fallback;
}

function isKeymapOverride(
  value: unknown,
): value is Preferences['keymapOverrides'][number] {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.command === 'string' && typeof candidate.key === 'string'
  );
}

function isEditorFont(value: unknown): value is Preferences['editorFont'] {
  return (
    value === 'commit-mono' ||
    value === 'recursive-mono' ||
    value === 'ibm-plex-mono' ||
    value === 'dm-mono'
  );
}

function isReadingFont(value: unknown): value is Preferences['readingFont'] {
  return (
    value === 'literata' || value === 'source-serif-4' || value === 'alegreya'
  );
}

function isThemeTransition(
  value: unknown,
): value is Preferences['themeTransition'] {
  return (
    value === 'simple' ||
    value === 'soft' ||
    value === 'crossfade' ||
    value === 'circular' ||
    value === 'circular-top-right' ||
    value === 'layered'
  );
}
