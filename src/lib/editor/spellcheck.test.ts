import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import {
  collectSpellcheckWords,
  spellcheckCompartment,
  spellcheckExtension,
} from './spellcheck';

const views: EditorView[] = [];

afterEach(() => {
  for (const view of views.splice(0)) view.destroy();
});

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


describe('spellcheckExtension', () => {
  it('decorates misspelled words without changing document content', async () => {
    const parent = document.createElement('div');
    document.body.append(parent);
    const view = new EditorView({
      parent,
      state: EditorState.create({
        doc: 'helo world',
        extensions: [
          spellcheckCompartment.of(
            spellcheckExtension({
              language: 'en',
              checkWords: async (words) =>
                words.map((word) => word === 'world'),
            }),
          ),
        ],
      }),
    });
    views.push(view);

    await vi.waitFor(() => {
      expect(
        view.dom.querySelector('.cm-spellcheck-misspelled')?.textContent,
      ).toBe('helo');
    });
    expect(view.state.doc.toString()).toBe('helo world');
  });
});
