import { afterEach, describe, expect, it } from 'vitest';
import { history } from '@codemirror/commands';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { runMarkdownCommand, toCodeMirrorKey } from './markdownCommands';

const views: EditorView[] = [];

afterEach(() => {
  for (const view of views.splice(0)) view.destroy();
});

function createEditor(doc: string, anchor = 0, head = anchor): EditorView {
  const parent = document.createElement('div');
  document.body.append(parent);
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      selection: { anchor, head },
      extensions: [history()],
    }),
  });
  views.push(view);
  return view;
}

function content(view: EditorView): string {
  return view.state.doc.toString();
}

describe('Markdown commands', () => {
  it('wraps a selection in bold and toggles it off', () => {
    const view = createEditor('hello', 0, 5);

    expect(runMarkdownCommand('markdown.bold', view)).toBe(true);
    expect(content(view)).toBe('**hello**');

    view.dispatch({ selection: { anchor: 2, head: 7 } });
    runMarkdownCommand('markdown.bold', view);
    expect(content(view)).toBe('hello');
  });

  it('inserts paired markers for an empty selection', () => {
    const view = createEditor('', 0);

    runMarkdownCommand('markdown.italic', view);

    expect(content(view)).toBe('**');
    expect(view.state.selection.main.head).toBe(1);
  });

  it('toggles heading and list prefixes on the current line', () => {
    const heading = createEditor('Title', 0);
    runMarkdownCommand('markdown.heading2', heading);
    expect(content(heading)).toBe('## Title');
    runMarkdownCommand('markdown.heading3', heading);
    expect(content(heading)).toBe('### Title');
    runMarkdownCommand('markdown.heading3', heading);
    expect(content(heading)).toBe('Title');

    const list = createEditor('item', 0);
    runMarkdownCommand('markdown.unorderedList', list);
    expect(content(list)).toBe('- item');
    runMarkdownCommand('markdown.orderedList', list);
    expect(content(list)).toBe('1. item');
  });

  it('inserts links and code blocks', () => {
    const link = createEditor('site', 0, 4);
    runMarkdownCommand('markdown.link', link);
    expect(content(link)).toBe('[site](https://)');

    const code = createEditor('const a = 1;', 0, 12);
    runMarkdownCommand('markdown.codeBlock', code);
    expect(content(code)).toBe('```\nconst a = 1;\n```');
  });

  it('converts conventional key names to CodeMirror key names', () => {
    expect(toCodeMirrorKey('Mod+B')).toBe('Mod-b');
    expect(toCodeMirrorKey('Mod+Alt+1')).toBe('Mod-Alt-1');
    expect(toCodeMirrorKey('Mod+Shift+P')).toBe('Mod-Shift-p');
  });
});
