import { describe, expect, it } from 'vitest';
import { DocumentManager } from '../documents';
import { FileTreeService } from '../files/FileTreeService';
import { MemoryPlatform } from '../platform';
import { RecentsService } from '../recents';
import { QuickOpenService } from './QuickOpenService';

describe('QuickOpenService', () => {
  it('combines tabs, recents, and folder files without duplicate paths', async () => {
    const platform = new MemoryPlatform({
      '/notes/a.md': 'A',
      '/notes/sub/b.md': 'B',
      '/notes/image.png': 'not markdown',
    });
    const documents = new DocumentManager({ idFactory: () => 'tab-a' });
    const recents = new RecentsService(platform);
    const tree = new FileTreeService(platform);
    await tree.openPath('/notes');
    const opened = documents.openDocument({
      path: '/notes/a.md',
      content: 'A',
      hasBom: false,
      lineEnding: 'LF',
    });
    await recents.addFile('/notes/a.md');
    await recents.addFolder('/notes');

    const items = await new QuickOpenService(
      documents,
      recents,
      tree,
    ).collect();

    expect(items.find((item) => item.kind === 'tab')).toMatchObject({
      documentId: opened.id,
      path: '/notes/a.md',
    });
    expect(items.filter((item) => item.path === '/notes/a.md')).toHaveLength(1);
    expect(items.find((item) => item.kind === 'recent-folder')).toMatchObject({
      path: '/notes',
    });
    expect(items.find((item) => item.kind === 'file')).toMatchObject({
      path: '/notes/sub/b.md',
    });
    expect(items.some((item) => item.path === '/notes/image.png')).toBe(false);
  });

  it('works without an open folder', async () => {
    const platform = new MemoryPlatform();
    const documents = new DocumentManager({ idFactory: () => 'tab-a' });
    const recents = new RecentsService(platform);
    const tree = new FileTreeService(platform);
    documents.createUntitled();

    const items = await new QuickOpenService(
      documents,
      recents,
      tree,
    ).collect();

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: 'tab', title: 'Untitled-1' });
  });
});
