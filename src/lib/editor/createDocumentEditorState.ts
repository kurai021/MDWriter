import { history, historyKeymap } from '@codemirror/commands';
import { EditorState, type Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import type { LineEnding } from '../platform';

export interface DocumentEditorStateOptions {
  content: string;
  lineEnding: LineEnding;
  onUpdate?: (state: EditorState) => void;
}

export function createDocumentEditorState(
  options: DocumentEditorStateOptions,
): EditorState {
  const extensions: Extension[] = [
    history(),
    keymap.of([...historyKeymap]),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({
      'aria-label': 'Markdown editor',
      'aria-multiline': 'true',
    }),
    EditorState.tabSize.of(2),
    EditorState.lineSeparator.of(options.lineEnding === 'CRLF' ? '\r\n' : '\n'),
  ];

  if (options.onUpdate) {
    extensions.push(
      EditorView.updateListener.of((update) =>
        options.onUpdate?.(update.state),
      ),
    );
  }

  return EditorState.create({
    doc: options.content,
    extensions,
  });
}
