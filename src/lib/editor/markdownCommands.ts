import type { ChangeSpec } from '@codemirror/state';
import {
  EditorSelection,
  type EditorState,
  type SelectionRange,
} from '@codemirror/state';
import type { EditorView, KeyBinding } from '@codemirror/view';

export interface MarkdownCommandDefinition {
  id: string;
  title: string;
  defaultKey: string;
}

export const MARKDOWN_COMMANDS: readonly MarkdownCommandDefinition[] = [
  { id: 'markdown.bold', title: 'Toggle Bold', defaultKey: 'Mod+B' },
  { id: 'markdown.italic', title: 'Toggle Italic', defaultKey: 'Mod+I' },
  { id: 'markdown.link', title: 'Insert Link', defaultKey: 'Mod+L' },
  {
    id: 'markdown.strikethrough',
    title: 'Toggle Strikethrough',
    defaultKey: 'Mod+Alt+S',
  },
  {
    id: 'markdown.inlineCode',
    title: 'Toggle Inline Code',
    defaultKey: 'Mod+Alt+K',
  },
  {
    id: 'markdown.codeBlock',
    title: 'Insert Code Block',
    defaultKey: 'Mod+Alt+C',
  },
  {
    id: 'markdown.orderedList',
    title: 'Toggle Ordered List',
    defaultKey: 'Mod+Alt+O',
  },
  {
    id: 'markdown.unorderedList',
    title: 'Toggle Unordered List',
    defaultKey: 'Mod+Alt+U',
  },
  { id: 'markdown.image', title: 'Insert Image', defaultKey: 'Mod+Alt+I' },
  {
    id: 'markdown.blockquote',
    title: 'Toggle Blockquote',
    defaultKey: 'Mod+Alt+B',
  },
  { id: 'markdown.heading1', title: 'Heading 1', defaultKey: 'Mod+Alt+1' },
  { id: 'markdown.heading2', title: 'Heading 2', defaultKey: 'Mod+Alt+2' },
  { id: 'markdown.heading3', title: 'Heading 3', defaultKey: 'Mod+Alt+3' },
  { id: 'markdown.heading4', title: 'Heading 4', defaultKey: 'Mod+Alt+4' },
  { id: 'markdown.heading5', title: 'Heading 5', defaultKey: 'Mod+Alt+5' },
  { id: 'markdown.heading6', title: 'Heading 6', defaultKey: 'Mod+Alt+6' },
];

interface RangeEdit {
  changes?: ChangeSpec | ChangeSpec[];
  range: SelectionRange;
}

export function toCodeMirrorKey(binding: string): string {
  const parts = binding.split('+').filter(Boolean);
  const main = parts.pop();
  if (!main) return binding;
  const normalizedMain = main.length === 1 ? main.toLowerCase() : main;
  return [...parts, normalizedMain].join('-');
}

export const markdownKeymap: KeyBinding[] = MARKDOWN_COMMANDS.map(
  (command) => ({
    key: toCodeMirrorKey(command.defaultKey),
    run: (view) => runMarkdownCommand(command.id, view),
  }),
);

export function runMarkdownCommand(id: string, view: EditorView): boolean {
  switch (id) {
    case 'markdown.bold':
      return toggleInline(view, '**');
    case 'markdown.italic':
      return toggleInline(view, '*');
    case 'markdown.strikethrough':
      return toggleInline(view, '~~');
    case 'markdown.inlineCode':
      return toggleInline(view, '`');
    case 'markdown.link':
      return insertLink(view, false);
    case 'markdown.image':
      return insertLink(view, true);
    case 'markdown.codeBlock':
      return insertCodeBlock(view);
    case 'markdown.orderedList':
      return toggleLinePrefix(view, '1. ');
    case 'markdown.unorderedList':
      return toggleLinePrefix(view, '- ');
    case 'markdown.blockquote':
      return toggleLinePrefix(view, '> ');
    case 'markdown.heading1':
      return toggleLinePrefix(view, '# ', true);
    case 'markdown.heading2':
      return toggleLinePrefix(view, '## ', true);
    case 'markdown.heading3':
      return toggleLinePrefix(view, '### ', true);
    case 'markdown.heading4':
      return toggleLinePrefix(view, '#### ', true);
    case 'markdown.heading5':
      return toggleLinePrefix(view, '##### ', true);
    case 'markdown.heading6':
      return toggleLinePrefix(view, '###### ', true);
    default:
      return false;
  }
}

function toggleInline(view: EditorView, marker: string): boolean {
  const { state } = view;
  const transaction = state.changeByRange((range) =>
    inlineEdit(state, range, marker),
  );
  view.dispatch(transaction);
  return true;
}

function inlineEdit(
  state: EditorState,
  range: SelectionRange,
  marker: string,
): RangeEdit {
  const selected = state.sliceDoc(range.from, range.to);
  const before = state.sliceDoc(
    Math.max(0, range.from - marker.length),
    range.from,
  );
  const after = state.sliceDoc(range.to, range.to + marker.length);

  if (range.empty) {
    return {
      changes: { from: range.from, insert: `${marker}${marker}` },
      range: EditorSelection.cursor(range.from + marker.length),
    };
  }

  if (
    selected.length >= marker.length * 2 &&
    selected.startsWith(marker) &&
    selected.endsWith(marker)
  ) {
    return {
      changes: {
        from: range.from,
        to: range.to,
        insert: selected.slice(marker.length, -marker.length),
      },
      range: EditorSelection.range(range.from, range.to - marker.length * 2),
    };
  }

  if (before === marker && after === marker) {
    return {
      changes: [
        { from: range.from - marker.length, to: range.from, insert: '' },
        { from: range.to, to: range.to + marker.length, insert: '' },
      ],
      range: EditorSelection.range(
        range.from - marker.length,
        range.to - marker.length,
      ),
    };
  }

  return {
    changes: {
      from: range.from,
      to: range.to,
      insert: `${marker}${selected}${marker}`,
    },
    range: EditorSelection.range(
      range.from + marker.length,
      range.to + marker.length,
    ),
  };
}

function insertLink(view: EditorView, image: boolean): boolean {
  const { state } = view;
  const prefix = image ? '![' : '[';
  const transaction = state.changeByRange((range) => {
    const selected = state.sliceDoc(range.from, range.to);
    const label = selected || (image ? 'alt' : 'text');
    const inserted = `${prefix}${label}](https://)`;
    const urlStart = range.from + prefix.length + label.length + 2;
    return {
      changes: { from: range.from, to: range.to, insert: inserted },
      range: EditorSelection.range(urlStart, urlStart + 'https://'.length),
    };
  });
  view.dispatch(transaction);
  return true;
}

function insertCodeBlock(view: EditorView): boolean {
  const { state } = view;
  const transaction = state.changeByRange((range) => {
    const selected = state.sliceDoc(range.from, range.to);
    const inserted = `\`\`\`\n${selected}\n\`\`\``;
    const cursor = range.from + 4;
    return {
      changes: { from: range.from, to: range.to, insert: inserted },
      range: EditorSelection.cursor(cursor),
    };
  });
  view.dispatch(transaction);
  return true;
}

function toggleLinePrefix(
  view: EditorView,
  prefix: string,
  replaceHeading = false,
): boolean {
  const { state } = view;
  const line = state.doc.lineAt(state.selection.main.from);
  const indent = line.text.match(/^\s*/)?.[0] ?? '';
  const content = line.text.slice(indent.length);
  let updated: string;
  let cursorDelta: number;

  if (content.startsWith(prefix)) {
    updated = content.slice(prefix.length);
    cursorDelta = -prefix.length;
  } else if (replaceHeading && /^#{1,6}\s+/.test(content)) {
    const previousPrefix = content.match(/^#{1,6}\s+/)?.[0] ?? '';
    updated = content.replace(/^#{1,6}\s+/, prefix);
    cursorDelta = prefix.length - previousPrefix.length;
  } else if (!replaceHeading && /^(?:[-*+]|\d+\.)\s+/.test(content)) {
    const previousPrefix = content.match(/^(?:[-*+]|\d+\.)\s+/)?.[0] ?? '';
    updated = content.replace(/^(?:[-*+]|\d+\.)\s+/, prefix);
    cursorDelta = prefix.length - previousPrefix.length;
  } else {
    updated = `${prefix}${content}`;
    cursorDelta = prefix.length;
  }

  const minimumCursor = line.from + indent.length;
  const maximumCursor = minimumCursor + updated.length;
  const cursor = Math.max(
    minimumCursor,
    Math.min(state.selection.main.from + cursorDelta, maximumCursor),
  );

  view.dispatch({
    changes: { from: line.from, to: line.to, insert: `${indent}${updated}` },
    selection: { anchor: cursor },
  });
  return true;
}
