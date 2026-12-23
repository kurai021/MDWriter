export interface WritingStatistics {
  words: number;
  characters: number;
  readingMinutes: number;
  selectionWords: number;
  selectionCharacters: number;
}

const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const DEFAULT_READING_SPEED_WPM = 200;

export function countWords(text: string): number {
  return [...text.matchAll(WORD_PATTERN)].length;
}

export function countCharacters(text: string): number {
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: 'grapheme',
    });
    return [...segmenter.segment(text)].length;
  }
  return Array.from(text).length;
}

export function getWritingStatistics(
  content: string,
  selection = '',
  wordsPerMinute = DEFAULT_READING_SPEED_WPM,
): WritingStatistics {
  const words = countWords(content);
  return {
    words,
    characters: countCharacters(content),
    readingMinutes:
      words === 0 ? 0 : Math.max(1, Math.ceil(words / wordsPerMinute)),
    selectionWords: countWords(selection),
    selectionCharacters: countCharacters(selection),
  };
}
