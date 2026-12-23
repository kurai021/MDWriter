import { describe, expect, it } from 'vitest';
import { DocumentManager } from '../documents';
import { MemoryPlatform } from '../platform';
import { RECOVERY_STORAGE_KEY, RecoveryService } from './RecoveryService';

function newManager(prefix: string) {
  let id = 0;
  return new DocumentManager({ idFactory: () => `${prefix}-${++id}` });
}

describe('RecoveryService', () => {
  it('restores tabs, unsaved content, scroll, and active document', async () => {
    const platform = new MemoryPlatform({ '/notes/a.md': 'saved' });
    const source = newManager('source');
    const untitled = source.createUntitled();
    const saved = source.openDocument({
      path: '/notes/a.md',
      content: 'saved',
      hasBom: false,
      lineEnding: 'LF',
    });
    const edited = source
      .getEditorState(saved.id)
      .update({ changes: { from: 0, to: 5, insert: 'draft' } }).state;
    source.updateEditorState(saved.id, edited);
    source.setScroll(saved.id, 140, 3);
    source.activate(untitled.id);

    const recovery = new RecoveryService(platform);
    recovery.schedule(source);
    await recovery.flush();

    const restored = newManager('restored');
    const restoredRecovery = new RecoveryService(platform);
    await expect(restoredRecovery.restore(restored)).resolves.toBe(true);

    const snapshot = restored.getSnapshot();
    expect(snapshot.documents).toHaveLength(2);
    expect(snapshot.activeId).toBe(untitled.id);
    expect(restored.getEditorState(saved.id).sliceDoc(0)).toBe('draft');
    expect(restored.getSavedContent(saved.id)).toBe('saved');
    expect(restored.getDocument(saved.id)).toMatchObject({
      dirty: true,
      scrollTop: 140,
      scrollLeft: 3,
      externalStatus: 'present',
    });
    expect(restored.getDocument(untitled.id)).toMatchObject({
      name: 'Untitled-1',
      path: null,
    });
  });

  it('marks externally changed files and preserves the recovered draft', async () => {
    const platform = new MemoryPlatform({ '/notes/a.md': 'saved' });
    const source = newManager('source');
    const document = source.openDocument({
      path: '/notes/a.md',
      content: 'saved',
      hasBom: false,
      lineEnding: 'LF',
    });
    const edited = source
      .getEditorState(document.id)
      .update({ changes: { from: 0, to: 5, insert: 'draft' } }).state;
    source.updateEditorState(document.id, edited);

    const recovery = new RecoveryService(platform);
    recovery.schedule(source);
    await recovery.flush();

    await platform.writeTextFile('/notes/a.md', 'external edit');

    const restored = newManager('restored');
    await new RecoveryService(platform).restore(restored);

    expect(restored.getEditorState(document.id).sliceDoc(0)).toBe('draft');
    expect(restored.getDocument(document.id)).toMatchObject({
      dirty: true,
      externalStatus: 'changed',
    });
  });

  it('restores missing files as missing without discarding content', async () => {
    const platform = new MemoryPlatform({ '/notes/a.md': 'saved' });
    const source = newManager('source');
    const document = source.openDocument({
      path: '/notes/a.md',
      content: 'saved',
      hasBom: false,
      lineEnding: 'LF',
    });
    const edited = source
      .getEditorState(document.id)
      .update({ changes: { from: 0, insert: 'draft ' } }).state;
    source.updateEditorState(document.id, edited);

    const recovery = new RecoveryService(platform);
    recovery.schedule(source);
    await recovery.flush();
    await platform.moveToTrash('/notes/a.md');

    const restored = newManager('restored');
    await new RecoveryService(platform).restore(restored);

    expect(restored.getEditorState(document.id).sliceDoc(0)).toBe(
      'draft saved',
    );
    expect(restored.getDocument(document.id)).toMatchObject({
      dirty: true,
      externalStatus: 'missing',
    });
  });

  it('returns false for missing or malformed snapshots', async () => {
    const platform = new MemoryPlatform();
    const manager = newManager('restored');
    const recovery = new RecoveryService(platform);

    await expect(recovery.restore(manager)).resolves.toBe(false);

    await platform.writeJson(RECOVERY_STORAGE_KEY, {
      version: 999,
      documents: [],
    });
    await expect(recovery.restore(manager)).resolves.toBe(false);
  });

  it('clears recovery data', async () => {
    const platform = new MemoryPlatform();
    const recovery = new RecoveryService(platform);

    await recovery.clear();

    expect(await platform.readJson(RECOVERY_STORAGE_KEY)).toBeNull();
  });
});
