import type { Platform } from '../platform';
import { joinPath, parentPath } from '../files/paths';

const MIME_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
};

export function resolveAssetPath(
  source: string,
  documentPath: string | null,
): string | null {
  const clean = source.split(/[?#]/, 1)[0];
  if (!clean || /^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith('//')) {
    return null;
  }
  if (clean.startsWith('/')) return clean;
  if (!documentPath) return null;

  let decoded = clean;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    // Keep the original path if it contains malformed escape sequences.
  }
  return joinPath(parentPath(documentPath), decoded);
}

export function mimeTypeForPath(path: string): string {
  const extension = path.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[extension] ?? 'application/octet-stream';
}

export async function resolveImageSource(
  source: string,
  documentPath: string | null,
  platform: Platform,
): Promise<string | null> {
  const path = resolveAssetPath(source, documentPath);
  if (!path) return null;

  const bytes = await platform.readFile(path);
  const copy = new Uint8Array(bytes);
  return URL.createObjectURL(
    new Blob([copy.buffer], { type: mimeTypeForPath(path) }),
  );
}

export async function resolvePreviewImages(
  container: HTMLElement,
  documentPath: string | null,
  platform: Platform,
): Promise<string[]> {
  const objectUrls: string[] = [];
  const images = [...container.querySelectorAll<HTMLImageElement>('img[src]')];

  await Promise.all(
    images.map(async (image) => {
      const source = image.getAttribute('src') ?? '';
      if (!source || /^(?:https?:|data:|blob:)/i.test(source)) return;

      try {
        const resolved = await resolveImageSource(
          source,
          documentPath,
          platform,
        );
        if (!resolved) return;
        image.src = resolved;
        objectUrls.push(resolved);
      } catch (error) {
        image.classList.add('image-error');
        image.setAttribute(
          'data-error',
          error instanceof Error ? error.message : String(error),
        );
      }
    }),
  );

  return objectUrls;
}
