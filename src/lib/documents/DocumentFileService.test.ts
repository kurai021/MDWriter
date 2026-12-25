import { describe, expect, it } from 'vitest';
import { MemoryPlatform } from '../platform';
import { DocumentManager } from './DocumentManager';
import { DocumentFileService, suggestedFileName } from './DocumentFileService';

function setup(initialFiles: Record<string, string | Uint8Array> = {}) {
  let id = 0;
  const manager = new DocumentManager({ idFactory: () => `doc-${++id}` });
  const platform = new MemoryPlatform(initialFiles);
  const service = new DocumentFileService(manager, platform);
  return { manager, platform, service };
}

function edit(manager: DocumentManager, id: string, content: string) {
  const state = manager.getEditorState(id);
  manager.updateEditorState(
    id,
    state.update({
      changes: { from: 0, to: state.doc.length, insert: content },
    }).state,
  );
}

describe('DocumentFileService', () => {
  it('opens a selected file and reuses its existing tab', async () => {
    const { manager, platform, service } = setup({ '/notes/a.md': '# A' });
    platform.openFileQueue.push('/notes/a.md', '/notes/a.md');

    const first = await service.openFile();
    const second = await service.openFile();

    expect(first).toMatchObject({
      name: 'a.md',
      path: '/notes/a.md',
      dirty: false,
    });
    expect(second?.id).toBe(first?.id);
    expect(manager.getSnapshot().documents).toHaveLength(1);
  });

  it('reports file read failures with their path', async () => {
    const { service } = setup();

    await expect(service.openPath('/missing/a.md')).rejects.toThrow(
      'Could not open /missing/a.md',
    );
  });

  it('saves an untitled document using the save dialog', async () => {
    const { manager, platform, service } = setup();
    const document = manager.createUntitled();
    edit(manager, document.id, '# Draft');
    platform.saveFileQueue.push('/notes/draft.md');

    await expect(service.save(document.id)).resolves.toBe('saved');

    expect(manager.getDocument(document.id)).toMatchObject({
      name: 'draft.md',
      path: '/notes/draft.md',
      dirty: false,
    });
    await expect(
      platform.readTextFile('/notes/draft.md'),
    ).resolves.toMatchObject({
      content: '# Draft',
    });
  });

  it('keeps a document dirty when Save As is cancelled', async () => {
    const { manager, platform, service } = setup();
    const document = manager.createUntitled();
    edit(manager, document.id, 'draft');
    platform.saveFileQueue.push(null);

    await expect(service.save(document.id)).resolves.toBe('cancelled');
    expect(manager.getDocument(document.id)).toMatchObject({
      path: null,
      dirty: true,
    });
  });

  it('preserves BOM and CRLF when saving', async () => {
    const bytes = new Uint8Array([
      0xef,
      0xbb,
      0xbf,
      ...new TextEncoder().encode('before\r\n'),
    ]);
    const { manager, platform, service } = setup({
      '/notes/windows.md': bytes,
    });
    const document = await service.openPath('/notes/windows.md');

    edit(manager, document.id, 'after\r\n');
    await service.save(document.id);

    await expect(
      platform.readTextFile('/notes/windows.md'),
    ).resolves.toMatchObject({
      content: 'after\r\n',
      hasBom: true,
      lineEnding: 'CRLF',
    });
  });

  it('saves only dirty documents with saveAll', async () => {
    const { manager, service } = setup({
      '/notes/a.md': 'A',
      '/notes/b.md': 'B',
      '/notes/clean.md': 'Clean',
    });
    const a = await service.openPath('/notes/a.md');
    const b = await service.openPath('/notes/b.md');
    await service.openPath('/notes/clean.md');

    edit(manager, a.id, 'A edited');
    edit(manager, b.id, 'B edited');

    await expect(service.saveAll()).resolves.toBe(2);
    expect(manager.getDocument(a.id)?.dirty).toBe(false);
    expect(manager.getDocument(b.id)?.dirty).toBe(false);
  });

  it('refuses to Save As over a path open in another tab', async () => {
    const { manager, platform, service } = setup({ '/notes/a.md': 'A' });
    const first = await service.openPath('/notes/a.md');
    const second = manager.createUntitled();
    platform.saveFileQueue.push('/notes/a.md');

    await expect(service.saveAs(second.id)).rejects.toThrow(
      'File is already open in another tab',
    );
    expect(manager.getEditorState(first.id).doc.toString()).toBe('A');
  });
});

describe('suggestedFileName', () => {
  it('adds a Markdown extension only when needed', () => {
    expect(suggestedFileName('Untitled-1')).toBe('Untitled-1.md');
    expect(suggestedFileName('notes.md')).toBe('notes.md');
    expect(suggestedFileName('README.txt')).toBe('README.txt');
    expect(suggestedFileName('')).toBe('untitled.md');
  });
});
