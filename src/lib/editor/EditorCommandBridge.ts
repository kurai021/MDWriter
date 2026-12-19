import { redo, undo } from '@codemirror/commands';
import { openSearchPanel } from '@codemirror/search';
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

  openFind(): boolean {
    return this.view ? openSearchPanel(this.view) : false;
  }

  undo(): boolean {
    return this.view ? undo(this.view) : false;
  }

  redo(): boolean {
    return this.view ? redo(this.view) : false;
  }

  goToPosition(position: number): boolean {
    if (!this.view) return false;

    const boundedPosition = Math.max(
      0,
      Math.min(position, this.view.state.doc.length),
    );
    this.view.dispatch({
      selection: { anchor: boundedPosition },
      effects: EditorView.scrollIntoView(boundedPosition, { y: 'start' }),
    });
    this.view.focus();
    return true;
  }

  openReplace(): boolean {
    if (!this.view) return false;

    const opened = openSearchPanel(this.view);
    const field = this.view.dom.querySelector<HTMLInputElement>(
      '.cm-search input[name="replace"]',
    );
    field?.focus();
    field?.select();
    return opened;
  }
}
