import { afterEach, describe, expect, it, vi } from 'vitest';
import { DocumentManager } from '../documents';
import { MemoryPlatform } from '../platform';
import { ExternalChangeService } from './ExternalChangeService';

const services: ExternalChangeService[] = [];

afterEach(async () => {
  await Promise.all(services.splice(0).map((service) => service.stop()));
});

async function setup() {
  const platform = new MemoryPlatform({ '/notes/a.md': 'saved' });
  const documents = new DocumentManager({ idFactory: () => 'doc-a' });
  const document = documents.openDocument({
    path: '/notes/a.md',
    content: 'saved',
    hasBom: false,
    lineEnding: 'LF',
  });
  const service = new ExternalChangeService(documents, platform);
  services.push(service);
  await service.start();
  return { platform, documents, document, service };
}

describe('ExternalChangeService', () => {
  it('marks a file as changed when disk content differs from the saved revision', async () => {
    const { platform, documents, document } = await setup();

    await platform.writeTextFile('/notes/a.md', 'external edit');
    platform.emitWatch(['/notes/a.md']);

    await vi.waitFor(() =>
      expect(documents.getDocument(document.id)?.externalStatus).toBe(
        'changed',
      ),
    );
  });

  it('returns to present when disk matches the saved revision again', async () => {
    const { platform, documents, document } = await setup();
    documents.setExternalStatus(document.id, 'changed');

    platform.emitWatch(['/notes/a.md']);

    await vi.waitFor(() =>
      expect(documents.getDocument(document.id)?.externalStatus).toBe(
        'present',
      ),
    );
  });

  it('marks a deleted file as missing', async () => {
    const { platform, documents, document } = await setup();

    await platform.moveToTrash('/notes/a.md');
    platform.emitWatch(['/notes/a.md']);

    await vi.waitFor(() =>
      expect(documents.getDocument(document.id)?.externalStatus).toBe(
        'missing',
      ),
    );
  });

  it('shares one watcher per directory and removes it on stop', async () => {
    const platform = new MemoryPlatform({
      '/notes/a.md': 'A',
      '/notes/b.md': 'B',
    });
    const documents = new DocumentManager({ idFactory: () => 'doc' });
    documents.openDocument({
      path: '/notes/a.md',
      content: 'A',
      hasBom: false,
      lineEnding: 'LF',
    });
    documents.openDocument({
      path: '/notes/b.md',
      content: 'B',
      hasBom: false,
      lineEnding: 'LF',
    });
    const service = new ExternalChangeService(documents, platform);
    services.push(service);

    await service.start();
    expect(platform.watcherCount).toBe(1);

    await service.stop();
    expect(platform.watcherCount).toBe(0);
  });
});
