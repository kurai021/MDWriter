import { describe, expect, it } from 'vitest';
import { MemoryPlatform } from '../platform';
import { RecentsService } from './RecentsService';

describe('RecentsService', () => {
  it('starts empty and persists file and folder entries', async () => {
    const platform = new MemoryPlatform();
    const recents = new RecentsService(platform);
    await recents.ready;

    await recents.addFile('/notes/a.md');
    await recents.addFolder('/notes');

    expect(recents.getSnapshot()).toMatchObject({ loaded: true });
    expect(recents.getSnapshot().entries).toHaveLength(2);
    expect(recents.getSnapshot().entries[0]).toMatchObject({
      path: '/notes',
      name: 'notes',
      kind: 'folder',
    });

    const reloaded = new RecentsService(platform);
    await reloaded.ready;
    expect(reloaded.getSnapshot().entries.map((entry) => entry.path)).toEqual([
      '/notes',
      '/notes/a.md',
    ]);
  });

  it('deduplicates by path and kind and caps the list', async () => {
    const platform = new MemoryPlatform();
    const recents = new RecentsService(platform);
    await recents.ready;

    for (let index = 0; index < 35; index += 1) {
      await recents.addFile(`/notes/${index}.md`);
    }
    await recents.addFile('/notes/34.md');

    expect(recents.getSnapshot().entries).toHaveLength(30);
    expect(recents.getSnapshot().entries[0].path).toBe('/notes/34.md');
    expect(
      recents
        .getSnapshot()
        .entries.filter((entry) => entry.path === '/notes/34.md'),
    ).toHaveLength(1);
  });

  it('removes and clears entries', async () => {
    const platform = new MemoryPlatform();
    const recents = new RecentsService(platform);
    await recents.ready;
    await recents.addFile('/notes/a.md');
    await recents.addFolder('/notes');

    await recents.remove('/notes/a.md');
    expect(recents.getSnapshot().entries.map((entry) => entry.path)).toEqual([
      '/notes',
    ]);

    await recents.clear();
    expect(recents.getSnapshot().entries).toEqual([]);
    expect(await platform.readJson('recents')).toEqual([]);
  });

  it('ignores malformed persisted data', async () => {
    const platform = new MemoryPlatform();
    await platform.writeJson('recents', [
      { path: 42, kind: 'file', lastOpenedAt: 'now' },
      { path: '/notes/a.md', kind: 'invalid', lastOpenedAt: 'now' },
      {
        path: '/notes/b.md',
        kind: 'file',
        lastOpenedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    const recents = new RecentsService(platform);
    await recents.ready;

    expect(recents.getSnapshot()).toMatchObject({ loaded: true });
    expect(recents.getSnapshot().entries).toEqual([
      {
        path: '/notes/b.md',
        name: 'b.md',
        kind: 'file',
        lastOpenedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });
});
