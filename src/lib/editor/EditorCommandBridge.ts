import type { EditorView } from '@codemirror/view';
import { runMarkdownCommand } from './markdownCommands';

export class EditorCommandBridge {
  private view: EditorView | null = null;

  setView(view: EditorView | null): void {
    this.view = view;
  }

  run(id: string): boolean {
    if (!this.view) return false;
    return runMarkdownCommand(id, this.view);
  }
}
