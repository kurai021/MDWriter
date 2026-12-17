import DOMPurify from 'dompurify';

let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;
let renderCounter = 0;

async function loadMermaid(theme: 'light' | 'dark') {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((module) => module.default);
  }
  const mermaid = await mermaidPromise;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: theme === 'dark' ? 'dark' : 'default',
  });
  return mermaid;
}

export async function renderMermaidIn(
  container: HTMLElement,
  theme: 'light' | 'dark' = 'light',
): Promise<void> {
  const nodes = [
    ...container.querySelectorAll<HTMLElement>('.mermaid[data-mermaid]'),
  ];
  if (nodes.length === 0) return;

  const mermaid = await loadMermaid(theme);

  for (const node of nodes) {
    const source = node.textContent ?? '';
    const id = `mdwriter-mermaid-${++renderCounter}`;
    try {
      const { svg } = await mermaid.render(id, source);
      node.innerHTML = DOMPurify.sanitize(svg, {
        USE_PROFILES: { svg: true, svgFilters: true },
      });
      node.classList.add('mermaid-rendered');
      node.removeAttribute('data-mermaid');
    } catch (error) {
      node.classList.add('mermaid-error');
      node.setAttribute(
        'data-error',
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
