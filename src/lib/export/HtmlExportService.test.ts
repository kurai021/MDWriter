import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentManager } from '../documents';
import { MemoryPlatform } from '../platform';
import { HtmlExportService } from './HtmlExportService';

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('.hljs { color: #202124; }')),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HtmlExportService', () => {
  it('exports a self-contained sanitized HTML document with embedded images', async () => {
    const platform = new MemoryPlatform({
      '/notes/a.md': '# Title\n\n![pixel](assets/pixel.png)',
      '/notes/assets/pixel.png': new Uint8Array([137, 80, 78, 71]),
    });
    const documents = new DocumentManager({ idFactory: () => 'doc-a' });
    const document = documents.openDocument({
      path: '/notes/a.md',
      content: '# Title\n\n![pixel](assets/pixel.png)',
      hasBom: false,
      lineEnding: 'LF',
    });
    platform.saveFileQueue.push('/exports/a.html');

    const result = await new HtmlExportService(platform).exportDocument(
      documents,
      document.id,
    );

    expect(result).toBe('saved');
    const exported = await platform.readTextFile('/exports/a.html');
    expect(exported.content).toContain('<h1>Title</h1>');
    expect(exported.content).toContain('src="data:image/png;base64,');
    expect(exported.content).toContain('Content-Security-Policy');
    expect(exported.content).not.toContain('<script');
  });

  it('returns cancelled when the save dialog is dismissed', async () => {
    const platform = new MemoryPlatform();
    const documents = new DocumentManager({ idFactory: () => 'doc-a' });
    const document = documents.createUntitled();
    platform.saveFileQueue.push(null);

    await expect(
      new HtmlExportService(platform).exportDocument(documents, document.id),
    ).resolves.toBe('cancelled');
  });

  it('fails instead of silently exporting unresolved images', async () => {
    const platform = new MemoryPlatform({
      '/notes/a.md': '![missing](missing.png)',
    });
    const documents = new DocumentManager({ idFactory: () => 'doc-a' });
    const document = documents.openDocument({
      path: '/notes/a.md',
      content: '![missing](missing.png)',
      hasBom: false,
      lineEnding: 'LF',
    });
    platform.saveFileQueue.push('/exports/a.html');

    await expect(
      new HtmlExportService(platform).exportDocument(documents, document.id),
    ).rejects.toThrow('Could not embed images');
  });
});
