import { describe, expect, it } from 'vitest';
import { MemoryPlatform } from './MemoryPlatform';

describe('MemoryPlatform', () => {
  it('reads and writes UTF-8 documents', async () => {
    const platform = new MemoryPlatform({ '/notes/a.md': '# A' });

    await expect(platform.readTextFile('/notes/a.md')).resolves.toMatchObject({
      path: '/notes/a.md',
      content: '# A',
      lineEnding: 'LF',
    });

    await platform.writeTextFile('/notes/a.md', '# Updated\n', {
      hasBom: true,
      lineEnding: 'CRLF',
    });

    await expect(platform.readTextFile('/notes/a.md')).resolves.toMatchObject({
      content: '# Updated\r\n',
      hasBom: true,
      lineEnding: 'CRLF',
    });
  });

  it('uses explicit dialog and notification queues', async () => {
    const platform = new MemoryPlatform();
    platform.openFileQueue.push('/notes/open.md');
    platform.saveFileQueue.push('/notes/save.md');
    platform.openFolderQueue.push('/notes');

    await expect(platform.openFileDialog()).resolves.toBe('/notes/open.md');
    await expect(platform.saveFileDialog()).resolves.toBe('/notes/save.md');
    await expect(platform.openFolderDialog()).resolves.toBe('/notes');

    await platform.notify({ title: 'Saved' });
    await platform.openExternal('https://example.com');

    expect(platform.notifications).toEqual([{ title: 'Saved' }]);
    expect(platform.openedExternal).toEqual(['https://example.com']);
  });

  it('tracks window state', async () => {
    const platform = new MemoryPlatform();

    await platform.window.toggleMaximize();
    await expect(platform.window.isMaximized()).resolves.toBe(true);
    await platform.window.minimize();
    await platform.window.close();

    expect(platform.window.minimized).toBe(true);
    expect(platform.window.closed).toBe(true);
  });

  it('lists, creates, renames, and trashes directory entries', async () => {
    const platform = new MemoryPlatform({
      '/notes/a.md': 'A',
      '/notes/sub/b.md': 'B',
    });

    const initial = await platform.readDirectory('/notes');
    expect(initial.map((entry) => [entry.name, entry.kind])).toEqual([
      ['sub', 'directory'],
      ['a.md', 'file'],
    ]);

    await platform.createDirectory('/notes/empty');
    expect(
      (await platform.readDirectory('/notes')).map((entry) => entry.name),
    ).toContain('empty');

    await platform.rename('/notes/a.md', '/notes/renamed.md');
    expect(
      (await platform.readDirectory('/notes')).map((entry) => entry.name),
    ).toContain('renamed.md');

    await platform.moveToTrash('/notes/sub');
    expect(platform.trashed).toContain('/notes/sub');
    expect(await platform.exists('/notes/sub')).toBe(false);
    expect(await platform.exists('/notes/sub/b.md')).toBe(false);
  });
});
