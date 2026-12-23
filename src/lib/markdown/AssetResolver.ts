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

  const bytes = documentPath
    ? await platform.readAsset(path, documentPath)
    : await platform.readFile(path);
  const copy = new Uint8Array(bytes);
  return URL.createObjectURL(
    new Blob([copy.buffer], { type: mimeTypeForPath(path) }),
  );
}

export async function resolveImageAsDataUrl(
  source: string,
  documentPath: string | null,
  platform: Platform,
): Promise<string | null> {
  if (/^data:/i.test(source)) return source;
  if (/^https?:/i.test(source)) {
    const response = await fetch(source);
    if (!response.ok)
      throw new Error(`Image request failed: ${response.status}`);
    return blobToDataUrl(await response.blob());
  }

  const path = resolveAssetPath(source, documentPath);
  if (!path) return null;

  const bytes = documentPath
    ? await platform.readAsset(path, documentPath)
    : await platform.readFile(path);
  const copy = new Uint8Array(bytes);
  return blobToDataUrl(
    new Blob([copy.buffer], { type: mimeTypeForPath(path) }),
  );
}

export async function embedImages(
  container: HTMLElement,
  documentPath: string | null,
  platform: Platform,
): Promise<string[]> {
  const errors: string[] = [];
  const images = [...container.querySelectorAll<HTMLImageElement>('img[src]')];

  await Promise.all(
    images.map(async (image) => {
      const source = image.getAttribute('src') ?? '';
      if (!source || source.startsWith('data:')) return;

      try {
        const dataUrl = await resolveImageAsDataUrl(
          source,
          documentPath,
          platform,
        );
        if (dataUrl) image.src = dataUrl;
      } catch (error) {
        errors.push(
          `${source}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }),
  );

  return errors;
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

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(reader.error ?? new Error('Could not read image'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}
