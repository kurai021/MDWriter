import { describe, expect, it, vi } from 'vitest';
import { MemoryPlatform } from '../platform';
import {
  mimeTypeForPath,
  resolveAssetPath,
  resolveImageSource,
} from './AssetResolver';

describe('AssetResolver', () => {
  it('resolves relative images against the document directory', () => {
    expect(resolveAssetPath('assets/a.png', '/notes/docs/readme.md')).toBe(
      '/notes/docs/assets/a.png',
    );
    expect(resolveAssetPath('/shared/a.png', '/notes/docs/readme.md')).toBe(
      '/shared/a.png',
    );
    expect(resolveAssetPath('a%20b.png', '/notes/readme.md')).toBe(
      '/notes/a b.png',
    );
  });

  it('leaves remote and data URLs alone', () => {
    expect(
      resolveAssetPath('https://example.com/a.png', '/notes/a.md'),
    ).toBeNull();
    expect(
      resolveAssetPath('data:image/png;base64,AA==', '/notes/a.md'),
    ).toBeNull();
    expect(
      resolveAssetPath('//cdn.example.com/a.png', '/notes/a.md'),
    ).toBeNull();
  });

  it('detects common image MIME types', () => {
    expect(mimeTypeForPath('a.png')).toBe('image/png');
    expect(mimeTypeForPath('a.svg')).toBe('image/svg+xml');
    expect(mimeTypeForPath('a.unknown')).toBe('application/octet-stream');
  });

  it('loads image bytes through the platform', async () => {
    const platform = new MemoryPlatform({
      '/notes/assets/a.png': new Uint8Array([1, 2, 3]),
    });
    const readAsset = vi.spyOn(platform, 'readAsset');
    const createObjectURL = vi.fn(() => 'blob:test-image');
    const original = URL.createObjectURL;
    URL.createObjectURL = createObjectURL;

    try {
      await expect(
        resolveImageSource('assets/a.png', '/notes/readme.md', platform),
      ).resolves.toBe('blob:test-image');
      expect(readAsset).toHaveBeenCalledWith(
        '/notes/assets/a.png',
        '/notes/readme.md',
      );
      expect(createObjectURL).toHaveBeenCalledOnce();
    } finally {
      URL.createObjectURL = original;
    }
  });
});
