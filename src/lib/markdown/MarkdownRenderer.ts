import MarkdownIt from 'markdown-it';
import markdownItKatexModule from '@vscode/markdown-it-katex';
import { full as emojiModule } from 'markdown-it-emoji';
import hljs from 'highlight.js/lib/common';
import DOMPurify from 'dompurify';

function unwrapDefault<T>(module: unknown): T {
  let current = module;
  for (let depth = 0; depth < 3; depth += 1) {
    if (typeof current === 'function') return current as T;
    if (
      typeof current !== 'object' ||
      current === null ||
      !('default' in current)
    ) {
      break;
    }
    current = (current as { default: unknown }).default;
  }
  return current as T;
}

const markdownItKatex = unwrapDefault<
  (md: unknown, options?: Record<string, unknown>) => void
>(markdownItKatexModule);
const emoji = unwrapDefault<(md: unknown) => void>(emojiModule);

const MERMAID_START =
  /^(?:sequenceDiagram|graph|flowchart|gantt|classDiagram|stateDiagram(?:-v2)?|erDiagram|journey|pie|gitGraph|mindmap|timeline|quadrantChart|xychart|sankey|block|packet|architecture|radar)\b/;

const markdown = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: false,
  typographer: false,
});

markdown.use(markdownItKatex, {
  enableBareBlocks: false,
  enableMathBlockInHtml: false,
  enableMathInlineInHtml: false,
  enableFencedBlocks: true,
  throwOnError: false,
});
markdown.use(emoji);

markdown.renderer.rules.fence = (tokens, index) => {
  const token = tokens[index];
  const info = token.info.trim();
  const language = info.split(/\s+/)[0]?.toLowerCase() ?? '';
  const code = token.content;

  if (isMermaidBlock(language, code)) {
    return `<div class="mermaid" data-mermaid>${markdown.utils.escapeHtml(code)}</div>`;
  }

  const highlighted = highlightCode(code, language);
  const languageClass = language
    ? ` language-${markdown.utils.escapeHtml(language)}`
    : '';
  return `<pre><code class="hljs${languageClass}">${highlighted}</code></pre>`;
};

function isMermaidBlock(language: string, code: string): boolean {
  if (language === 'mermaid') return true;
  if (language) return false;
  return MERMAID_START.test(code.trimStart());
}

function highlightCode(code: string, language: string): string {
  if (language && hljs.getLanguage(language)) {
    return hljs.highlight(code, { language, ignoreIllegals: true }).value;
  }
  return hljs.highlightAuto(code).value;
}

export function renderMarkdown(source: string): string {
  const rendered = markdown.render(source);
  const withCheckboxes = replaceCheckboxTokens(rendered);
  return DOMPurify.sanitize(withCheckboxes, {
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    ADD_ATTR: ['data-mermaid'],
    FORBID_TAGS: [
      'script',
      'iframe',
      'object',
      'embed',
      'form',
      'input',
      'button',
      'textarea',
      'select',
      'option',
    ],
  });
}

function replaceCheckboxTokens(html: string): string {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const pattern = /\[ \]|\[x\]|\( \)|\(x\)/gi;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];

  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (parent?.closest('pre, code, script, style')) continue;
    if (pattern.test(node.data)) {
      pattern.lastIndex = 0;
      textNodes.push(node);
    }
  }

  for (const node of textNodes) {
    const fragment = document.createDocumentFragment();
    const text = node.data;
    let lastIndex = 0;
    pattern.lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
      const index = match.index ?? 0;
      if (index > lastIndex) {
        fragment.append(document.createTextNode(text.slice(lastIndex, index)));
      }
      const token = match[0].toLowerCase();
      const span = document.createElement('span');
      const classes = ['mdw-task'];
      if (token === '[x]' || token === '(x)') classes.push('mdw-task--checked');
      if (token.startsWith('(')) classes.push('mdw-task--round');
      span.className = classes.join(' ');
      span.setAttribute('aria-hidden', 'true');
      fragment.append(span);
      lastIndex = index + match[0].length;
    }

    if (lastIndex < text.length) {
      fragment.append(document.createTextNode(text.slice(lastIndex)));
    }
    node.replaceWith(fragment);
  }

  return document.body.innerHTML;
}
