import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './MarkdownRenderer';

function fixture(name: string): string {
  return readFileSync(join(process.cwd(), 'tests', 'fixtures', name), 'utf8');
}

describe('MarkdownRenderer', () => {
  it('renders GFM, emoji, code, tables, and legacy checkbox tokens', () => {
    const html = renderMarkdown(fixture('basic-gfm.md'));

    expect(html).toContain('<table>');
    expect(html).toContain('<s>strikethrough</s>');
    expect(html).toContain('😀');
    expect(html).toContain('class="hljs language-js"');
    expect(html).toContain('mdw-task--checked');
    expect(html).toContain('mdw-task--round');
  });

  it('renders math and Mermaid placeholders from the shared fixture', () => {
    const html = renderMarkdown(fixture('extended-rendering.md'));

    expect(html.match(/class="mermaid"/g)).toHaveLength(3);
    expect(html).toContain('katex');
    expect(html).toContain('language-typescript');
  });

  it('does not execute active HTML or unsafe links', () => {
    const html = renderMarkdown(fixture('malicious.md'));

    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror=');
    expect(html).not.toContain('onclick=');
    expect(html).not.toContain('href="javascript:');
    expect(html).not.toContain('href="data:text/html');
    expect(html).toContain('href="https://example.com"');
  });

  it('does not replace emoji or checkbox tokens inside code', () => {
    const html = renderMarkdown(
      '```text\n:grinning: [x]\n```\n\n`:grinning:` [x]',
    );

    expect(html).toContain(':grinning: [x]');
    expect(html).not.toContain('😀');
    expect(html.match(/<span class="mdw-task/g)).toHaveLength(1);
  });

  it('renders invalid math and Mermaid without throwing', () => {
    const html = renderMarkdown(fixture('rendering-errors.md'));

    expect(html).toContain('class="mermaid"');
    expect(html).toContain('katex-error');
    expect(html).toContain('Valid content after the broken formula.');
  });
});
