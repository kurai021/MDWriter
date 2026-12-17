import highlightCss from 'highlight.js/styles/github.css?inline';
import katexCss from 'katex/dist/katex.min.css?inline';
import { EXPORT_BASE_CSS } from './exportStyles';

const fontUrls = import.meta.glob(
  '../../../node_modules/katex/dist/fonts/*.{woff2,woff,ttf}',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;

const fontUrlByName = new Map<string, string>(
  Object.entries(fontUrls).map(([path, url]) => [
    path.split('/').pop() ?? path,
    url,
  ]),
);
const dataUrlCache = new Map<string, string>();

export async function buildExportCss(needsKatex: boolean): Promise<string> {
  let css = `${EXPORT_BASE_CSS}\n${highlightCss}`;
  if (!needsKatex) return css;

  let mathCss = katexCss;
  const references = new Set<string>();
  for (const match of katexCss.matchAll(/url\(['"]?(fonts\/[^)'"]+)['"]?\)/g)) {
    references.add(match[1]);
  }

  for (const reference of references) {
    const fileName = reference.split('/').pop() ?? reference;
    const assetUrl = fontUrlByName.get(fileName);
    if (!assetUrl) continue;
    const dataUrl = await assetToDataUrl(assetUrl);
    mathCss = mathCss.split(reference).join(dataUrl);
  }

  css += `\n${mathCss}`;
  return css;
}

async function assetToDataUrl(url: string): Promise<string> {
  const cached = dataUrlCache.get(url);
  if (cached) return cached;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load export asset: ${url}`);
  const dataUrl = await blobToDataUrl(await response.blob());
  dataUrlCache.set(url, dataUrl);
  return dataUrl;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(reader.error ?? new Error('Could not read asset'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}
