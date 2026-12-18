export const HIGHLIGHT_MONOCHROME_CSS = `
.hljs {
  color: var(--text-primary);
  background: transparent;
}

.hljs-comment,
.hljs-quote {
  color: var(--text-muted);
  font-style: italic;
}

.hljs-keyword,
.hljs-selector-tag,
.hljs-literal,
.hljs-doctag,
.hljs-name,
.hljs-strong {
  color: var(--syntax-keyword);
  font-weight: 650;
}

.hljs-title,
.hljs-section {
  color: var(--syntax-heading);
  font-weight: 650;
}

.hljs-string,
.hljs-attr,
.hljs-attribute,
.hljs-template-variable,
.hljs-variable,
.hljs-symbol,
.hljs-bullet,
.hljs-number,
.hljs-regexp {
  color: var(--syntax-string);
}

.hljs-built_in,
.hljs-type,
.hljs-class .hljs-title,
.hljs-params {
  color: var(--syntax-code);
}

.hljs-meta {
  color: var(--text-muted);
}

.hljs-link {
  color: var(--syntax-link);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.hljs-emphasis {
  font-style: italic;
}

.hljs-deletion {
  color: var(--text-muted);
  text-decoration: line-through;
}

.hljs-addition {
  color: var(--text-primary);
}
`;
