export const EXPORT_BASE_CSS = `
:root {
  color-scheme: light;
  --text: #202124;
  --muted: #686b70;
  --accent: #087f5b;
  --surface: #f3f4f1;
  --border: #dedfd9;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  color: var(--text);
  background: #ffffff;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  line-height: 1.7;
}
.markdown-body {
  max-width: 82ch;
  margin: 0 auto;
  padding: 3rem 2rem 5rem;
  overflow-wrap: break-word;
}
.markdown-body h1,
.markdown-body h2,
.markdown-body h3,
.markdown-body h4,
.markdown-body h5,
.markdown-body h6 {
  margin: 1.5em 0 0.55em;
  line-height: 1.25;
}
.markdown-body p,
.markdown-body ul,
.markdown-body ol,
.markdown-body blockquote,
.markdown-body pre,
.markdown-body table {
  margin: 0 0 1em;
}
.markdown-body a { color: var(--accent); }
.markdown-body blockquote {
  padding-left: 1rem;
  color: var(--muted);
  border-left: 3px solid var(--border);
}
.markdown-body pre {
  overflow: auto;
  padding: 0.85rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 0.4rem;
}
.markdown-body code {
  font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  font-size: 0.9em;
}
.markdown-body :not(pre) > code {
  padding: 0.1rem 0.25rem;
  background: var(--surface);
  border-radius: 0.25rem;
}
.markdown-body table {
  width: 100%;
  border-collapse: collapse;
}
.markdown-body th,
.markdown-body td {
  padding: 0.4rem 0.55rem;
  border: 1px solid var(--border);
}
.markdown-body img {
  max-width: 100%;
  height: auto;
}
.markdown-body .mermaid {
  overflow-x: auto;
}
.markdown-body .mermaid svg {
  max-width: 100%;
  height: auto;
}
.markdown-body .mdw-task {
  display: inline-block;
  width: 1em;
  margin-right: 0.25em;
}
.markdown-body .mdw-task::before { content: "☐"; }
.markdown-body .mdw-task--checked::before { content: "☑"; }
.markdown-body .mdw-task--round::before { content: "◯"; }
.markdown-body .mdw-task--checked.mdw-task--round::before { content: "◉"; }
@media print {
  .markdown-body { max-width: none; padding: 0; }
  .markdown-body pre, .markdown-body blockquote, .markdown-body table,
  .markdown-body img, .markdown-body .mermaid {
    break-inside: avoid;
  }
  .markdown-body h1, .markdown-body h2, .markdown-body h3,
  .markdown-body h4, .markdown-body h5, .markdown-body h6 {
    break-after: avoid;
  }
}
`;
