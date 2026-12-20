import { history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { search, searchKeymap } from '@codemirror/search';
import { EditorState, type Extension } from '@codemirror/state';
import { EditorView, highlightActiveLine, keymap } from '@codemirror/view';
import type { LineEnding } from '../platform';
import { markdownKeymap } from './markdownCommands';
import { editorTheme } from './editorTheme';
import { spellcheckCompartment, type SpellcheckLanguage, type SpellcheckWordChecker } from './spellcheck';
import {
  focusModeCompartment,
  focusModeExtension,
  typewriterModeCompartment,
  typewriterModeExtension,
} from './writingModes';

export interface DocumentEditorStateOptions {
  content: string;
  lineEnding: LineEnding;
  focusMode?: boolean;
  typewriterMode?: boolean;
  spellcheck?: Extension;
  onUpdate?: (state: EditorState) => void;
}

export function createDocumentEditorState(
  options: DocumentEditorStateOptions,
): EditorState {
  const extensions: Extension[] = [
    history(),
    search({ top: true }),
    markdown({ base: markdownLanguage, codeLanguages: languages }),
    editorTheme,
    highlightActiveLine(),
    keymap.of([...markdownKeymap, ...historyKeymap, ...searchKeymap]),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({
      'aria-label': 'Markdown editor',
      'aria-multiline': 'true',
    }),
    EditorState.tabSize.of(2),
    EditorState.lineSeparator.of(options.lineEnding === 'CRLF' ? '\r\n' : '\n'),
    focusModeCompartment.of(focusModeExtension(options.focusMode ?? false)),
    typewriterModeCompartment.of(
      typewriterModeExtension(options.typewriterMode ?? false),
    ),
    spellcheckCompartment.of(options.spellcheck ?? []),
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
