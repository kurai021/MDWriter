import { describe, expect, it } from 'vitest';
import { createDocumentEditorState } from './createDocumentEditorState';
import {
  getActiveHeadingPosition,
  getMarkdownHeadings,
} from './markdownOutline';

function state(content: string) {
  return createDocumentEditorState({ content, lineEnding: 'LF' });
}

describe('Markdown outline extraction', () => {
  it('extracts ATX and Setext headings with levels and source positions', () => {
    const headings = getMarkdownHeadings(
      state(
        [
          '# Introduction',
          '',
          '## Deep Work',
          '',
          '### Details ###',
          '',
          'A Setext section',
          '================',
        ].join('\n'),
      ),
    );

    expect(headings).toEqual([
      { level: 1, title: 'Introduction', from: 0, line: 1 },
      { level: 2, title: 'Deep Work', from: 16, line: 3 },
      { level: 3, title: 'Details', from: 30, line: 5 },
      { level: 1, title: 'A Setext section', from: 47, line: 7 },
    ]);
  });

  it('does not treat headings inside fenced code blocks as document sections', () => {
    const headings = getMarkdownHeadings(
      state(
        '## Visible\n\n~~~markdown\n# Not visible\n~~~\n\n### Also visible',
      ),
    );

    expect(headings.map(({ title }) => title)).toEqual([
      'Visible',
      'Also visible',
    ]);
  });

  it('tracks the nearest heading at or before the cursor position', () => {
    const headings = getMarkdownHeadings(
      state('# First\n\n## Second\n\n# Third'),
    );

    expect(getActiveHeadingPosition(headings, 0)).toBe(0);
    expect(getActiveHeadingPosition(headings, 12)).toBe(9);
    expect(getActiveHeadingPosition(headings, 30)).toBe(20);
    expect(getActiveHeadingPosition(headings, 99)).toBe(20);
  });

  it('returns no active section before the first heading', () => {
    const headings = getMarkdownHeadings(state('Opening paragraph\n\n# First'));

    expect(getActiveHeadingPosition(headings, 4)).toBeNull();
  });
});
