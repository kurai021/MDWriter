import type { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type { DocumentId } from '../documents/DocumentManager';
import { TYPEWRITER_RECENTER_EVENT } from './writingModes';

export interface DocumentEditorControllerOptions {
  onScrollChange?: (
    id: DocumentId,
    scrollTop: number,
    scrollLeft: number,
  ) => void;
}

/**
 * Owns the single CodeMirror EditorView. Per-document EditorState objects are
 * supplied by DocumentManager when the active tab changes.
 */
export class DocumentEditorController {
  private readonly view: EditorView;
  private currentId: DocumentId | null = null;
  private restoreFrame: number | null = null;
  private readonly onScrollChange?: DocumentEditorControllerOptions['onScrollChange'];

  constructor(
    parent: HTMLElement,
    options: DocumentEditorControllerOptions = {},
  ) {
    this.onScrollChange = options.onScrollChange;
    this.view = new EditorView({ parent });
    this.view.scrollDOM.addEventListener('scroll', this.handleScroll, {
      passive: true,
    });
  }

  get editorView(): EditorView {
    return this.view;
  }

  get activeDocumentId(): DocumentId | null {
    return this.currentId;
  }

  setDocument(
    id: DocumentId,
    state: EditorState,
    scrollTop = 0,
    scrollLeft = 0,
  ): void {
    if (this.currentId === id && this.view.state === state) {
      return;
    }

    if (this.restoreFrame !== null) {
      cancelAnimationFrame(this.restoreFrame);
      this.restoreFrame = null;
    }

    this.currentId = id;
    this.view.setState(state);

    const restore = () => {
      this.view.scrollDOM.scrollTop = scrollTop;
      this.view.scrollDOM.scrollLeft = scrollLeft;
      this.restoreFrame = null;
      this.view.contentDOM.dispatchEvent(new Event(TYPEWRITER_RECENTER_EVENT));
    };

    if (typeof requestAnimationFrame === 'function') {
      this.restoreFrame = requestAnimationFrame(restore);
    } else {
      restore();
    }
  }

  destroy(): void {
    if (this.restoreFrame !== null) {
      cancelAnimationFrame(this.restoreFrame);
    }
    this.view.scrollDOM.removeEventListener('scroll', this.handleScroll);
    this.view.destroy();
  }

  private readonly handleScroll = (): void => {
    if (!this.currentId || !this.onScrollChange) return;
    this.onScrollChange(
      this.currentId,
      this.view.scrollDOM.scrollTop,
      this.view.scrollDOM.scrollLeft,
    );
  };
}
