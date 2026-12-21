import { writable, type Readable } from 'svelte/store';
import type { Platform } from '../platform';

const STORAGE_KEY = 'spellcheck-personal-dictionary';
const WORD_PATTERN =
  /^[\p{L}]+(?:['’][\p{L}]+)*(?:-[\p{L}]+(?:['’][\p{L}]+)*)*$/u;

export function normalizePersonalWord(value: string): string {
  return value.normalize('NFC').trim();
}

function comparisonKey(value: string): string {
  return normalizePersonalWord(value).toLocaleLowerCase('und');
}

export function parsePersonalDictionary(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const words = new Map<string, string>();
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const word = normalizePersonalWord(entry);
    if (!word || !WORD_PATTERN.test(word)) continue;
    const key = comparisonKey(word);
    if (!words.has(key)) words.set(key, word);
  }
  return [...words.values()].sort((a, b) => a.localeCompare(b));
}

export class PersonalDictionaryService implements Readable<readonly string[]> {
  private readonly store = writable<readonly string[]>([]);
  private words: string[] = [];
  private writeQueue: Promise<void> = Promise.resolve();
  readonly ready: Promise<void>;

  constructor(private readonly platform: Platform) {
    this.ready = this.load();
  }

  readonly subscribe = this.store.subscribe;

  getSnapshot(): readonly string[] {
    return this.words;
  }

  has(word: string): boolean {
    return this.words.some(
      (entry) => comparisonKey(entry) === comparisonKey(word),
    );
  }

  async add(word: string): Promise<boolean> {
    await this.ready;
    const normalized = normalizePersonalWord(word);
    if (!WORD_PATTERN.test(normalized) || this.has(normalized)) return false;
    await this.commit(parsePersonalDictionary([...this.words, normalized]));
    return true;
  }

  async remove(word: string): Promise<boolean> {
    await this.ready;
    const key = comparisonKey(word);
    const next = this.words.filter((entry) => comparisonKey(entry) !== key);
    if (next.length === this.words.length) return false;
    await this.commit(next);
    return true;
  }

  private async load(): Promise<void> {
    try {
      const stored = await this.platform.readJson<unknown>(STORAGE_KEY);
      this.words = parsePersonalDictionary(stored);
      this.store.set(this.words);
    } catch (error) {
      console.error(
        '[MDWriter spellcheck] Could not load personal dictionary.',
        error,
      );
    }
  }

  private async commit(next: string[]): Promise<void> {
    this.words = next;
    this.store.set(this.words);
    const snapshot = [...next];
    this.writeQueue = this.writeQueue.then(() =>
      this.platform.writeJson(STORAGE_KEY, snapshot),
    );
    await this.writeQueue;
  }
}
