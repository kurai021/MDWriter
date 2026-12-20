import { describe, expect, it } from 'vitest';
import { collectSpellcheckWords } from './spellcheck';

describe('collectSpellcheckWords', () => {
  it('collects Unicode words including accents, apostrophes and hyphens', () => {
    expect(collectSpellcheckWords('¡Hola, señor! l’esprit bien-être')).toEqual([
      { word: 'Hola', from: 1, to: 5 },
      { word: 'señor', from: 7, to: 12 },
      { word: 'l’esprit', from: 14, to: 22 },
      { word: 'bien-être', from: 23, to: 32 },
    ]);
  });

  it('skips fenced and inline code, URLs, link targets and HTML tags', () => {
    const text = [
      'Texto normal `const typo = true` y [enlace](https://example.com/typo).',
      '```rust',
      'let misspelled = true;',
      '```',
      '<span>palabra</span>',
    ].join('\n');
    expect(collectSpellcheckWords(text).map(({ word }) => word)).toEqual([
      'Texto', 'normal', 'y', 'enlace', 'palabra',
    ]);
  });

  it('returns absolute offsets for words in later lines', () => {
    expect(collectSpellcheckWords('uno\ndos')).toEqual([
      { word: 'uno', from: 0, to: 3 },
      { word: 'dos', from: 4, to: 7 },
    ]);
  });
});
