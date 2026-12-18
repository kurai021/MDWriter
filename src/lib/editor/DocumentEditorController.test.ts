import { afterEach, describe, expect, it, vi } from 'vitest';
import { undo } from '@codemirror/commands';
import { DocumentEditorController } from './DocumentEditorController';
import { DocumentManager } from '../documents/DocumentManager';
import { TYPEWRITER_RECENTER_EVENT } from './writingModes';

const cleanups: Array<() => void> = [];

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function setup() {
  let id = 0;
  const manager = new DocumentManager({ idFactory: () => `doc-${++id}` });
  const first = manager.createUntitled();
  const second = manager.createUntitled();
  const parent = document.createElement('div');
  document.body.append(parent);
  const controller = new DocumentEditorController(parent, {
    onScrollChange: (documentId, scrollTop, scrollLeft) =>
      manager.setScroll(documentId, scrollTop, scrollLeft),
  });

  cleanups.push(() => {
    controller.destroy();
    parent.remove();
  });

  return { manager, first, second, controller };
}

describe('DocumentEditorController', () => {
  it('preserves content, selection, undo history, and scroll per document', async () => {
    const { manager, first, second, controller } = setup();
    const view = controller.editorView;

    controller.setDocument(first.id, manager.getEditorState(first.id));
    await nextFrame();
    view.dispatch({ changes: { from: 0, insert: 'hello' } });
    view.dispatch({ selection: { anchor: 2 } });
    view.scrollDOM.scrollTop = 120;
    view.scrollDOM.scrollLeft = 4;
    view.scrollDOM.dispatchEvent(new Event('scroll'));

    expect(manager.getEditorState(first.id).doc.toString()).toBe('hello');
    expect(manager.getDocument(first.id)).toMatchObject({
      dirty: true,
      scrollTop: 120,
      scrollLeft: 4,
    });

    controller.setDocument(second.id, manager.getEditorState(second.id));
    view.dispatch({ changes: { from: 0, insert: 'second document' } });
    expect(manager.getEditorState(second.id).doc.toString()).toBe(
      'second document',
    );

    controller.setDocument(first.id, manager.getEditorState(first.id), 120, 4);
    await vi.waitFor(() => expect(view.state.doc.toString()).toBe('hello'));

    expect(view.state.selection.main.head).toBe(2);
    await vi.waitFor(() => expect(view.scrollDOM.scrollTop).toBe(120));
    expect(view.scrollDOM.scrollLeft).toBe(4);

    undo(view);
    expect(manager.getEditorState(first.id).doc.toString()).toBe('');
    expect(manager.getDocument(first.id)?.dirty).toBe(false);
    expect(manager.getEditorState(second.id).doc.toString()).toBe(
      'second document',
    );
  });

  it('requests typewriter recentering after restoring document scroll', async () => {
    const { manager, first, controller } = setup();
    const events: string[] = [];
    controller.editorView.contentDOM.addEventListener(
      TYPEWRITER_RECENTER_EVENT,
      () => events.push('recenter'),
    );

    controller.setDocument(first.id, manager.getEditorState(first.id), 50, 0);

    await vi.waitFor(() => expect(events).toEqual(['recenter']));
  });
});
