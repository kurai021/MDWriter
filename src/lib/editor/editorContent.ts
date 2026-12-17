import type { EditorState } from '@codemirror/state';

/**
 * Returns the document text with the configured line separator. CodeMirror's
 * Text.toString() always joins lines with LF, so it cannot be used for save or
 * dirty comparisons when preserving CRLF.
 */
export function editorContent(state: EditorState): string {
  return state.sliceDoc(0);
}
