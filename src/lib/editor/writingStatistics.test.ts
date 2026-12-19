import { describe, expect, it } from 'vitest';
import {
  countCharacters,
  countWords,
  getWritingStatistics,
} from './writingStatistics';

describe('writing statistics', () => {
  it('counts Unicode words including apostrophes and hyphenated words', () => {
    expect(countWords("Hello, world! L'été state-of-the-art 你好")).toBe(5);
  });

  it('counts Unicode code points, including emoji as one character', () => {
    expect(countCharacters('Año 🖋️')).toBe(6);
  });

  it('calculates document and selection statistics', () => {
    expect(getWritingStatistics('One two\nthree', 'two\nthree')).toEqual({
      words: 3,
      characters: 13,
      readingMinutes: 1,
      selectionWords: 2,
      selectionCharacters: 9,
    });
  });

  it('returns zero reading time for an empty document', () => {
    expect(getWritingStatistics('')).toMatchObject({
      words: 0,
      characters: 0,
      readingMinutes: 0,
    });
  });

  it('rounds reading time up using the configured reading speed', () => {
    expect(getWritingStatistics(Array(201).fill('word').join(' ')).readingMinutes).toBe(2);
  });
});
