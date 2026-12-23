import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildExportCss } from './ExportAssets';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ExportAssets', () => {
  it('embeds KaTeX fonts as data URLs', async () => {
    let cssCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        cssCalls += 1;
        if (cssCalls === 1) {
          return new Response(
            '@font-face { font-family: KaTeX_Main; src: url(fonts/KaTeX_Main-Regular.woff2) format("woff2"); }',
          );
        }
        return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
      }),
    );

    const css = await buildExportCss(true);

    expect(css).toContain('@font-face');
    expect(css).toContain('data:');
    expect(css).not.toMatch(/url\(['"]?fonts\//);
    expect(css).toContain('.hljs-keyword');
    expect(css).toContain('var(--syntax-keyword)');
    expect(css).toContain('--syntax-function: #376f94');
    expect(css).not.toContain('#087f5b');
  });

  it('keeps exported code monochrome when syntax colors are disabled', async () => {
    const css = await buildExportCss(false, false);

    expect(css).toContain('.hljs-keyword');
    expect(css).toContain('var(--syntax-keyword)');
    expect(css).not.toContain('--syntax-function: #376f94');
  });

  it('omits KaTeX assets when the document has no math', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const css = await buildExportCss(false);

    expect(css).not.toContain('@font-face');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
