import { redo, undo } from '@codemirror/commands';
import { openSearchPanel } from '@codemirror/search';
import { EditorView } from '@codemirror/view';
import { runMarkdownCommand } from './markdownCommands';
import { getMisspelledWordAt, refreshSpellcheck } from './spellcheck';

export class EditorCommandBridge {
  private view: EditorView | null = null;
  private contextMenuHandler:
    ((word: string, x: number, y: number) => void) | null = null;
  private readonly handleContextMenu = (event: MouseEvent): void => {
    if (!this.view || !this.contextMenuHandler) return;
    const position = this.view.posAtCoords({
      x: event.clientX,
      y: event.clientY,
    });
    if (position === null) return;
    const range = getMisspelledWordAt(this.view, position);
    if (!range) return;
    event.preventDefault();
    this.contextMenuHandler(range.word, event.clientX, event.clientY);
  };

  setView(view: EditorView | null): void {
    this.view?.dom.removeEventListener('contextmenu', this.handleContextMenu);
    this.view = view;
    this.view?.dom.addEventListener('contextmenu', this.handleContextMenu);
  }

  setContextMenuHandler(
    handler: ((word: string, x: number, y: number) => void) | null,
  ): void {
    this.contextMenuHandler = handler;
  }

  addMisspelledWord(add: (word: string) => Promise<boolean>): Promise<boolean> {
    if (!this.view) return Promise.resolve(false);
    const position = this.view.state.selection.main.head;
    const range = getMisspelledWordAt(this.view, position);
    if (!range) return Promise.resolve(false);
    return add(range.word).then((added) => {
      if (added && this.view) refreshSpellcheck(this.view);
      return added;
    });
  }

  refreshSpellcheckNow(): void {
    if (this.view) refreshSpellcheck(this.view);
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
