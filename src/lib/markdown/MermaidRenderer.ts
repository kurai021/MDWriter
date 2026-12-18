import DOMPurify from 'dompurify';

let mermaidPromise: Promise<typeof import('mermaid').default> | null = null;
let renderCounter = 0;

const monochromeThemes = {
  light: {
    darkMode: false,
    background: 'transparent',
    primaryColor: '#f2f1ed',
    primaryTextColor: '#242522',
    primaryBorderColor: '#a8aaa4',
    secondaryColor: '#e7e5e0',
    tertiaryColor: '#faf9f6',
    lineColor: '#686b65',
    textColor: '#242522',
    mainBkg: '#f2f1ed',
    nodeBorder: '#a8aaa4',
    clusterBkg: '#f2f1ed',
    clusterBorder: '#c4c3bd',
    titleColor: '#242522',
    edgeLabelBackground: '#f9f8f5',
    noteBkgColor: '#f2f1ed',
    noteTextColor: '#242522',
    noteBorderColor: '#c4c3bd',
    pie1: '#242522',
    pie2: '#3f413d',
    pie3: '#555750',
    pie4: '#686b65',
    pie5: '#858781',
    pie6: '#a3a59f',
    pie7: '#c4c3bd',
    pie8: '#333530',
    pie9: '#4a4c47',
    pie10: '#5b5d58',
    pie11: '#73766f',
    pie12: '#babbb5',
  },
  dark: {
    darkMode: true,
    background: 'transparent',
    primaryColor: '#1e1f20',
    primaryTextColor: '#e8e9e6',
    primaryBorderColor: '#4a4c48',
    secondaryColor: '#171819',
    tertiaryColor: '#141516',
    lineColor: '#848782',
    textColor: '#e8e9e6',
    mainBkg: '#1e1f20',
    nodeBorder: '#4a4c48',
    clusterBkg: '#171819',
    clusterBorder: '#363836',
    titleColor: '#e8e9e6',
    edgeLabelBackground: '#141516',
    noteBkgColor: '#1e1f20',
    noteTextColor: '#e8e9e6',
    noteBorderColor: '#4a4c48',
    pie1: '#e8e9e6',
    pie2: '#c4c6c1',
    pie3: '#a6a8a3',
    pie4: '#848782',
    pie5: '#686b65',
    pie6: '#4a4c48',
    pie7: '#363836',
    pie8: '#d4d6d1',
    pie9: '#babcb7',
    pie10: '#969893',
    pie11: '#73766f',
    pie12: '#555750',
  },
} as const;

async function loadMermaid(theme: 'light' | 'dark') {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((module) => module.default);
  }
  const mermaid = await mermaidPromise;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: {
      ...monochromeThemes[theme],
      fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    },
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
