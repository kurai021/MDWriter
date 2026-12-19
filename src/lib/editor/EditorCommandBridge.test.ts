import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDocumentEditorState } from './createDocumentEditorState';
import { EditorCommandBridge } from './EditorCommandBridge';

let view: EditorView | null = null;

afterEach(() => {
  view?.destroy();
  view = null;
  vi.restoreAllMocks();
});

function createBridge(content: string): EditorCommandBridge {
  const parent = document.createElement('div');
  document.body.append(parent);
  view = new EditorView({
    parent,
    state: createDocumentEditorState({ content, lineEnding: 'LF' }),
  });
  const bridge = new EditorCommandBridge();
  bridge.setView(view);
  return bridge;
}

describe('EditorCommandBridge', () => {
  it(
    'moves the cursor to a position and requests that position be scrolled into view',
    () => {
      const bridge = createBridge('# First\n\n## Second\n\nBody text');
      const scrollIntoView = vi.spyOn(EditorView, 'scrollIntoView');

      expect(bridge.goToPosition(9)).toBe(true);
      expect(view?.state.selection.main.head).toBe(9);
      expect(scrollIntoView).toHaveBeenCalledWith(9, { y: 'start' });
      expect(document.activeElement).toBe(view?.contentDOM);
    },
  );

  it('clamps navigation positions to the document bounds', () => {
    const bridge = createBridge('# First');

    expect(bridge.goToPosition(100)).toBe(true);
    expect(view?.state.selection.main.head).toBe(view?.state.doc.length);
  });

  it('returns false when no editor view is attached', () => {
    const bridge = new EditorCommandBridge();

    expect(bridge.goToPosition(0)).toBe(false);
  });
});
