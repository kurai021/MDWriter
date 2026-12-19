import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';
import type { EditorState } from '@codemirror/state';

export interface MarkdownHeading {
  level: number;
  title: string;
  from: number;
  line: number;
}

/**
 * Extracts Markdown headings from CodeMirror's parsed syntax tree. This keeps
 * fenced code, indented code, and other non-heading Markdown content out of
 * the outline instead of trying to infer structure from every source line.
 */
export function getMarkdownHeadings(
  state: EditorState,
): MarkdownHeading[] {
  const tree =
    ensureSyntaxTree(state, state.doc.length, 500) ?? syntaxTree(state);
  const headings: MarkdownHeading[] = [];

  tree.iterate({
    enter(node) {
      const match = /^(?:ATX|Setext)Heading([1-6])$/.exec(node.name);
      if (!match) return;

      const line = state.doc.lineAt(node.from);
      const title = extractHeadingTitle(
        line.text,
        node.name.startsWith('ATX'),
      );
      if (!title) return;

      headings.push({
        level: Number(match[1]),
        title,
        from: line.from,
        line: line.number,
      });
    },
  });

  return headings;
}

export function getActiveHeadingPosition(
  headings: readonly MarkdownHeading[],
  position: number,
): number | null {
  let active: number | null = null;

  for (const heading of headings) {
    if (heading.from > position) break;
    active = heading.from;
  }

  return active;
}

function extractHeadingTitle(line: string, atx: boolean): string {
  let title = line.replace(/^\s{0,3}(?:>\s*)*/, '');
  title = title.replace(/^(?:(?:[-+*]|\d+[.)])\s+)/, '');

  if (atx) {
    title = title
      .replace(/^#{1,6}(?:[\t ]+|$)/, '')
      .replace(/[\t ]+#+[\t ]*$/, '');
  }

  return title.trim();
}
