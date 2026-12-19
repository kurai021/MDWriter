import { afterEach, describe, expect, it } from 'vitest';
import { undo } from '@codemirror/commands';
import {
  replaceAll,
  SearchQuery,
  setSearchQuery,
} from '@codemirror/search';
import { EditorView } from '@codemirror/view';
import { createDocumentEditorState } from './createDocumentEditorState';
import { EditorCommandBridge } from './EditorCommandBridge';

const views: EditorView[] = [];

function createView(content: string): EditorView {
  const parent = document.createElement('div');
  document.body.append(parent);
  const view = new EditorView({
    parent,
    state: createDocumentEditorState({
      content,
      lineEnding: 'LF',
    }),
  });
  views.push(view);
  return view;
}

afterEach(() => {
  for (const view of views.splice(0)) {
    const parent = view.dom.parentElement;
    view.destroy();
    parent?.remove();
  }
});

describe('document search', () => {
  it('opens the find panel and focuses the replace field on request', () => {
    const view = createView('one two one');
    const bridge = new EditorCommandBridge();
    bridge.setView(view);

    expect(bridge.openFind()).toBe(true);
    expect(
      view.dom.querySelector('.cm-search input[name="search"]'),
    ).not.toBeNull();

    expect(bridge.openReplace()).toBe(true);
    const replaceField = view.dom.querySelector<HTMLInputElement>(
      '.cm-search input[name="replace"]',
    );
    expect(replaceField).not.toBeNull();
    expect(document.activeElement).toBe(replaceField);

    bridge.setView(null);
    expect(bridge.openFind()).toBe(false);
    expect(bridge.openReplace()).toBe(false);
  });

  it('replaces all matching text in one undoable editor transaction', () => {
    const view = createView('alpha beta alpha ALPHA');
    const query = new SearchQuery({
      search: 'alpha',
      replace: 'omega',
      caseSensitive: false,
    });

    view.dispatch({ effects: setSearchQuery.of(query) });

    expect(replaceAll(view)).toBe(true);
    expect(view.state.doc.toString()).toBe('omega beta omega omega');

    expect(undo(view)).toBe(true);
    expect(view.state.doc.toString()).toBe('alpha beta alpha ALPHA');
  });

  it('exposes document undo and redo through the command bridge', () => {
    const view = createView('alpha beta');
    const bridge = new EditorCommandBridge();
    bridge.setView(view);

    view.dispatch({ changes: { from: 0, to: 5, insert: 'omega' } });
    expect(view.state.doc.toString()).toBe('omega beta');

    expect(bridge.undo()).toBe(true);
    expect(view.state.doc.toString()).toBe('alpha beta');

    expect(bridge.redo()).toBe(true);
    expect(view.state.doc.toString()).toBe('omega beta');

    bridge.setView(null);
    expect(bridge.undo()).toBe(false);
    expect(bridge.redo()).toBe(false);
  });

  it('supports case-sensitive and regular-expression queries', () => {
    const view = createView('Chapter 1\nchapter 2\nChapter 3');
    const caseSensitive = new SearchQuery({
      search: 'Chapter',
      caseSensitive: true,
      replace: 'Section',
    });
    view.dispatch({ effects: setSearchQuery.of(caseSensitive) });
    replaceAll(view);
    expect(view.state.doc.toString()).toBe(
      'Section 1\nchapter 2\nSection 3',
    );

    const regexp = new SearchQuery({
      search: 'Section (\\d)',
      regexp: true,
      replace: 'Part $1',
    });
    view.dispatch({ effects: setSearchQuery.of(regexp) });
    replaceAll(view);
    expect(view.state.doc.toString()).toBe(
      'Part 1\nchapter 2\nPart 3',
    );
  });
});
