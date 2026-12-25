import { describe, expect, it } from 'vitest';
import { DocumentManager } from './DocumentManager';

function createManager() {
  let id = 0;
  return new DocumentManager({ idFactory: () => `doc-${++id}` });
}

describe('DocumentManager', () => {
  it('creates and activates untitled documents', () => {
    const manager = createManager();

    const first = manager.createUntitled();
    const second = manager.createUntitled();

    expect(first).toMatchObject({
      name: 'Untitled-1',
      path: null,
      dirty: false,
    });
    expect(second).toMatchObject({
      name: 'Untitled-2',
      path: null,
      dirty: false,
    });
    expect(manager.getSnapshot()).toMatchObject({
      activeId: 'doc-2',
      documents: [{ id: 'doc-1' }, { id: 'doc-2' }],
    });
  });

  it('activates an existing path instead of opening a duplicate', () => {
    const manager = createManager();
    const first = manager.openDocument({
      path: '/notes/a.md',
      content: '# A',
      hasBom: false,
      lineEnding: 'LF',
    });
    manager.createUntitled();

    const reopened = manager.openDocument({
      path: '/notes/a.md',
      content: 'changed on disk',
      hasBom: false,
      lineEnding: 'LF',
    });

    expect(reopened.id).toBe(first.id);
    expect(manager.getSnapshot().documents).toHaveLength(2);
    expect(manager.getSnapshot().activeId).toBe(first.id);
    expect(manager.getEditorState(first.id).doc.toString()).toBe('# A');
  });

  it('derives dirty state from content rather than a typing flag', () => {
    const manager = createManager();
    const document = manager.createUntitled();
    const original = manager.getEditorState(document.id);

    const edited = original.update({
      changes: { from: 0, insert: 'draft' },
    }).state;
    manager.updateEditorState(document.id, edited);
    expect(manager.getDocument(document.id)?.dirty).toBe(true);

    manager.updateEditorState(document.id, original);
    expect(manager.getDocument(document.id)?.dirty).toBe(false);
  });

  it('reconfigures spellchecking without mutating Markdown source', () => {
    const manager = createManager();
    const document = manager.createUntitled();
    const source = '# Palabra\ntexto con una palabra';

    const state = manager
      .getEditorState(document.id)
      .update({ changes: { from: 0, insert: source } }).state;
    manager.updateEditorState(document.id, state);

    manager.setSpellcheck(true, 'es', async (words) =>
      words.map((word) => word === 'Palabra' || word === 'texto'),
    );

    expect(manager.getEditorState(document.id).doc.toString()).toBe(source);
    expect(manager.getDocument(document.id)?.dirty).toBe(true);
  });

  it('does not close a dirty document without force', () => {
    const manager = createManager();
    const document = manager.createUntitled();
    const edited = manager
      .getEditorState(document.id)
      .update({ changes: { from: 0, insert: 'unsaved' } }).state;
    manager.updateEditorState(document.id, edited);

    expect(manager.close(document.id)).toBe('dirty');
    expect(manager.getDocument(document.id)).toBeDefined();

    manager.forceClose(document.id);
    expect(manager.getDocument(document.id)).toBeUndefined();
  });

  it('activates a neighboring tab after closing the active document', () => {
    const manager = createManager();
    const first = manager.createUntitled();
    const second = manager.createUntitled();
    const third = manager.createUntitled();

    manager.activate(second.id);
    manager.forceClose(second.id);

    expect(manager.getSnapshot().activeId).toBe(third.id);
    manager.forceClose(third.id);
    expect(manager.getSnapshot().activeId).toBe(first.id);
    manager.forceClose(first.id);
    expect(manager.getSnapshot()).toEqual({ documents: [], activeId: null });
  });

  it('cycles through tabs in both directions', () => {
    const manager = createManager();
    const first = manager.createUntitled();
    manager.createUntitled();
    const third = manager.createUntitled();

    manager.activate(first.id);
    manager.activatePrevious();
    expect(manager.getSnapshot().activeId).toBe(third.id);
    manager.activateNext();
    expect(manager.getSnapshot().activeId).toBe(first.id);
  });

  it('tracks saved metadata and names derived from paths', () => {
    const manager = createManager();
    const document = manager.createUntitled();

    manager.markSaved(document.id, {
      path: '/notes/readme.md',
      hasBom: true,
      lineEnding: 'CRLF',
    });

    expect(manager.getDocument(document.id)).toMatchObject({
      name: 'readme.md',
      path: '/notes/readme.md',
      dirty: false,
      hasBom: true,
      lineEnding: 'CRLF',
    });
  });

  it('updates open paths after file and directory renames', () => {
    const manager = createManager();
    const file = manager.openDocument({
      path: '/notes/a.md',
      content: 'A',
      hasBom: false,
      lineEnding: 'LF',
    });
    const nested = manager.openDocument({
      path: '/notes/sub/b.md',
      content: 'B',
      hasBom: false,
      lineEnding: 'LF',
    });

    manager.renamePath('/notes/a.md', '/notes/renamed.md');
    manager.renamePath('/notes/sub', '/notes/archive');

    expect(manager.getDocument(file.id)?.path).toBe('/notes/renamed.md');
    expect(manager.getDocument(nested.id)?.path).toBe('/notes/archive/b.md');
    expect(manager.getDocument(nested.id)?.name).toBe('b.md');
  });

  it('stores per-document scroll offsets without changing dirty state', () => {
    const manager = createManager();
    const first = manager.createUntitled();
    const second = manager.createUntitled();

    manager.setScroll(first.id, 120, 4);
    manager.activate(second.id);
    manager.setScroll(second.id, 30, 2);

    expect(manager.getDocument(first.id)).toMatchObject({
      scrollTop: 120,
      scrollLeft: 4,
      dirty: false,
    });
    expect(manager.getDocument(second.id)).toMatchObject({
      scrollTop: 30,
      scrollLeft: 2,
      dirty: false,
    });
  });

  it('replaces content and metadata after an external reload', () => {
    const manager = createManager();
    const document = manager.openDocument({
      path: '/notes/a.md',
      content: 'before',
      hasBom: false,
      lineEnding: 'LF',
    });

    manager.setExternalStatus(document.id, 'changed');
    manager.replaceFromDisk(document.id, {
      path: '/notes/a.md',
      content: 'after\r\n',
      hasBom: true,
      lineEnding: 'CRLF',
    });

    expect(manager.getDocument(document.id)).toMatchObject({
      dirty: false,
      externalStatus: 'present',
      hasBom: true,
      lineEnding: 'CRLF',
    });
    expect(manager.getEditorState(document.id).sliceDoc(0)).toBe('after\r\n');
  });
});
