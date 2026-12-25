export const HIGHLIGHT_SYNTAX_CSS = `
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
.hljs-section,
.hljs-function .hljs-title {
  color: var(--syntax-function);
  font-weight: 650;
}

.hljs-string,
.hljs-template-tag,
.hljs-template-variable {
  color: var(--syntax-string);
}

.hljs-number,
.hljs-literal,
.hljs-symbol,
.hljs-bullet,
.hljs-regexp {
  color: var(--syntax-number);
}

.hljs-built_in,
.hljs-type,
.hljs-class .hljs-title {
  color: var(--syntax-type);
}

.hljs-attr,
.hljs-attribute,
.hljs-property {
  color: var(--syntax-property);
}

.hljs-variable,
.hljs-params {
  color: var(--text-primary);
}

.hljs-operator,
.hljs-punctuation {
  color: var(--syntax-punctuation);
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
