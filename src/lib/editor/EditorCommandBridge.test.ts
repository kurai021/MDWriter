import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it } from 'vitest';
import { createDocumentEditorState } from './createDocumentEditorState';
import { EditorCommandBridge } from './EditorCommandBridge';

let view: EditorView | null = null;
let bridge: EditorCommandBridge | null = null;

afterEach(() => {
  view?.destroy();
  view = null;
  bridge = null;
});

describe('EditorCommandBridge', () => {
  it('moves the cursor to a document position and focuses the editor', () => {
    const parent = document.createElement('div');
    document.body.append(parent);
    view = new EditorView({
      parent,
      state: createDocumentEditorState({
        content: '# First\n\n## Second\n\nBody text',
        lineEnding: 'LF',
      }),
    });
    bridge = new EditorCommandBridge();
    bridge.setView(view);

    expect(bridge.goToPosition(9)).toBe(true);
    expect(view.state.selection.main.head).toBe(9);
    expect(document.activeElement).toBe(view.contentDOM);
  });

  it('clamps navigation positions to the document bounds', () => {
    const parent = document.createElement('div');
    document.body.append(parent);
    view = new EditorView({
      parent,
      state: createDocumentEditorState({
        content: '# First',
        lineEnding: 'LF',
      }),
    });
    bridge = new EditorCommandBridge();
    bridge.setView(view);

    expect(bridge.goToPosition(100)).toBe(true);
    expect(view.state.selection.main.head).toBe(view.state.doc.length);
  });

  it('returns false when no editor view is attached', () => {
    bridge = new EditorCommandBridge();

    expect(bridge.goToPosition(0)).toBe(false);
  });
});
