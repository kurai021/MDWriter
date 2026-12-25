import { describe, expect, it } from 'vitest';
import { MemoryPlatform } from '../platform';
import { FileTreeService } from './FileTreeService';

function setup(initialFiles: Record<string, string> = {}) {
  const platform = new MemoryPlatform(initialFiles);
  const service = new FileTreeService(platform);
  return { platform, service };
}

describe('FileTreeService', () => {
  it('opens a folder and lazy-loads directories', async () => {
    const { service } = setup({
      '/notes/a.md': 'A',
      '/notes/sub/b.md': 'B',
      '/notes/.git/config': 'ignored',
      '/notes/node_modules/pkg/index.js': 'ignored',
    });

    await service.openPath('/notes');
    expect(service.getSnapshot().root).toBe('/notes');
    expect(
      service.getSnapshot().entries['/notes'].map((entry) => entry.name),
    ).toEqual(['sub', 'a.md']);

    await service.toggle('/notes/sub');
    expect(service.getSnapshot().expanded).toContain('/notes/sub');
    expect(
      service.getSnapshot().entries['/notes/sub'].map((entry) => entry.name),
    ).toEqual(['b.md']);
  });

  it('opens a folder through the native picker', async () => {
    const { platform, service } = setup({ '/notes/a.md': 'A' });
    platform.openFolderQueue.push('/notes');

    await expect(service.openFolder()).resolves.toBe('/notes');
    expect(service.getSnapshot().root).toBe('/notes');
  });

  it('creates Markdown files and validates new names', async () => {
    const { platform, service } = setup({ '/notes/a.md': 'A' });
    await service.openPath('/notes');

    const path = await service.createFile('/notes', 'new-note');
    expect(path).toBe('/notes/new-note.md');
    await expect(platform.exists(path)).resolves.toBe(true);

    await expect(service.createFile('/notes', '../escape')).rejects.toThrow(
      'Name contains invalid characters',
    );
  });

  it('creates and renames directories', async () => {
    const { platform, service } = setup({ '/notes/a.md': 'A' });
    await service.openPath('/notes');

    const directory = await service.createDirectory('/notes', 'drafts');
    expect(directory).toBe('/notes/drafts');
    await expect(platform.exists('/notes/drafts')).resolves.toBe(true);

    const renamed = await service.rename('/notes/drafts', 'archive');
    expect(renamed).toBe('/notes/archive');
    await expect(platform.exists('/notes/archive')).resolves.toBe(true);
    await expect(platform.exists('/notes/drafts')).resolves.toBe(false);
  });

  it('moves entries to trash and refreshes the parent', async () => {
    const { platform, service } = setup({ '/notes/a.md': 'A' });
    await service.openPath('/notes');

    await service.moveToTrash('/notes/a.md');

    expect(platform.trashed).toContain('/notes/a.md');
    expect(service.getSnapshot().entries['/notes']).toEqual([]);
  });

  it('collects files recursively while excluding system directories', async () => {
    const { service } = setup({
      '/notes/a.md': 'A',
      '/notes/sub/b.md': 'B',
      '/notes/.git/config': 'ignored',
      '/notes/node_modules/pkg/index.js': 'ignored',
    });
    await service.openPath('/notes');

    const files = await service.collectFiles();
    expect(files.map((entry) => entry.path).sort()).toEqual([
      '/notes/a.md',
      '/notes/sub/b.md',
    ]);
  });
});
