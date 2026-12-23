import katexCssUrl from 'katex/dist/katex.min.css?url';
import { HIGHLIGHT_SYNTAX_CSS } from '../markdown/highlightMonochrome';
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

const EXPORT_SYNTAX_COLORS = `
:root {
  --syntax-heading: #735b96;
  --syntax-link: #366d90;
  --syntax-code: #47776e;
  --syntax-list: #987540;
  --syntax-keyword: #865b7f;
  --syntax-string: #5c7b50;
  --syntax-number: #98683b;
  --syntax-function: #376f94;
  --syntax-type: #4d776e;
  --syntax-property: #8a7048;
  --syntax-punctuation: #77766f;
}
`;

export async function buildExportCss(
  needsKatex: boolean,
  syntaxColors = true,
): Promise<string> {
  const katexCss = needsKatex ? await fetchText(katexCssUrl) : '';

  let css = `${EXPORT_BASE_CSS}\n${syntaxColors ? EXPORT_SYNTAX_COLORS : ''}\n${HIGHLIGHT_SYNTAX_CSS}`;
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

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load export asset: ${url}`);
  return response.text();
}

async function assetToDataUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load export asset: ${url}`);
  return blobToDataUrl(await response.blob());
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
