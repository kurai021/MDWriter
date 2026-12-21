import { describe, expect, it } from 'vitest';
import { MemoryPlatform } from '../platform';
import {
  normalizePersonalWord,
  parsePersonalDictionary,
  PersonalDictionaryService,
} from './PersonalDictionaryService';

describe('personal dictionary', () => {
  it('normalizes Unicode and deduplicates without losing display casing', () => {
    expect(normalizePersonalWord(' cafe\u0301 ')).toBe('café');
    expect(
      parsePersonalDictionary(['Richard', 'richard', 'acción', 'acción']),
    ).toEqual(['acción', 'Richard']);
  });

  it('rejects empty values and text that is not a single word', () => {
    expect(
      parsePersonalDictionary(['', 'two words', 'valid-word', 'bad!']),
    ).toEqual(['valid-word']);
  });

  it('persists one shared list across service instances', async () => {
    const platform = new MemoryPlatform();
    const first = new PersonalDictionaryService(platform);
    await first.ready;
    expect(await first.add('Richard')).toBe(true);
    expect(await first.add('richard')).toBe(false);
    expect(await first.add('accionable')).toBe(true);

    const second = new PersonalDictionaryService(platform);
    await second.ready;
    expect(second.getSnapshot()).toEqual(['accionable', 'Richard']);
    expect(second.has('RICHARD')).toBe(true);
    expect(await second.remove('richard')).toBe(true);
    expect(second.has('Richard')).toBe(false);

    const third = new PersonalDictionaryService(platform);
    await third.ready;
    expect(third.getSnapshot()).toEqual(['accionable']);
  });
});
