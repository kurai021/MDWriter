import type { DocumentManager } from '../documents';
import { editorContent } from '../editor/editorContent';
import type { Platform } from '../platform';
import { renderMarkdown, renderMermaidIn, embedImages } from '../markdown';
import { buildExportCss } from './ExportAssets';

export type ExportResult = 'saved' | 'cancelled';

export class HtmlExportService {
  constructor(private readonly platform: Platform) {}

  async exportDocument(
    documents: DocumentManager,
    id: string,
    theme: 'light' | 'dark' = 'light',
    syntaxColors = true,
  ): Promise<ExportResult> {
    const documentSnapshot = documents.getDocument(id);
    if (!documentSnapshot) throw new Error(`Unknown document: ${id}`);

    const content = editorContent(documents.getEditorState(id));
    const rendered = renderMarkdown(content);
    const host = documentHost(rendered);
    document.body.append(host);

    try {
      await renderMermaidIn(host, theme);
      const imageErrors = await embedImages(
        host,
        documentSnapshot.path,
        this.platform,
      );
      if (imageErrors.length > 0) {
        throw new Error(`Could not embed images: ${imageErrors.join('; ')}`);
      }

      const css = await buildExportCss(
        rendered.includes('katex'),
        syntaxColors,
      );
      const html = buildHtmlDocument(
        documentSnapshot.name,
        host.innerHTML,
        css,
      );
      const path = await this.platform.saveFileDialog(
        exportedFileName(documentSnapshot.name),
        [{ name: 'HTML', extensions: ['html'] }],
      );
      if (!path) return 'cancelled';

      await this.platform.writeTextFile(path, html, {
        hasBom: false,
        lineEnding: 'LF',
      });
      return 'saved';
    } finally {
      host.remove();
    }
  }
}

function documentHost(rendered: string): HTMLDivElement {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'absolute';
  host.style.left = '-100000px';
  host.style.top = '0';
  host.style.width = '1024px';
  host.innerHTML = rendered;
  return host;
}

function exportedFileName(name: string): string {
  return `${name.replace(/\.[^.]+$/, '') || 'document'}.html`;
}

function buildHtmlDocument(
  title: string,
  content: string,
  css: string,
): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; font-src data:; script-src 'none'">
  <title>${escapeHtml(title)}</title>
  <style>${css}</style>
</head>
<body>
  <main class="markdown-body">
${content}
  </main>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
