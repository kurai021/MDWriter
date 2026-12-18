import { Compartment, type Extension, type Range } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from '@codemirror/view';

export const focusModeCompartment = new Compartment();
export const typewriterModeCompartment = new Compartment();
export const TYPEWRITER_RECENTER_EVENT = 'mdwriter:typewriter-recenter';

const dimmedLine = Decoration.line({ class: 'cm-focus-dimmed' });

export function focusModeExtension(enabled: boolean): Extension {
  if (!enabled) return [];

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = buildFocusDecorations(view);
      }

      update(update: ViewUpdate): void {
        if (
          update.docChanged ||
          update.selectionSet ||
          update.viewportChanged
        ) {
          this.decorations = buildFocusDecorations(update.view);
        }
      }
    },
    { decorations: (plugin) => plugin.decorations },
  );
}

function buildFocusDecorations(view: EditorView): DecorationSet {
  const activeLine = view.state.doc.lineAt(
    view.state.selection.main.head,
  ).number;
  const decorations: Range<Decoration>[] = [];

  for (const range of view.visibleRanges) {
    let position = range.from;
    while (position <= range.to) {
      const line = view.state.doc.lineAt(position);
      if (line.number !== activeLine) {
        decorations.push(dimmedLine.range(line.from));
      }
      if (line.to >= range.to) break;
      position = line.to + 1;
    }
  }

  return Decoration.set(decorations, true);
}

export function typewriterModeExtension(enabled: boolean): Extension {
  if (!enabled) return [];

  return ViewPlugin.fromClass(
    class {
      private userScrolling = false;
      private ignoreScrollEvents = false;
      private programmaticScrollTop: number | null = null;
      private centerFrame: number | null = null;
      private readonly markUserScroll = () => {
        this.userScrolling = true;
        this.ignoreScrollEvents = false;
        this.programmaticScrollTop = null;
      };
      private readonly handleScroll = () => {
        if (this.ignoreScrollEvents) return;
        const scrollTop = this.view.scrollDOM.scrollTop;
        if (
          this.programmaticScrollTop !== null &&
          Math.abs(scrollTop - this.programmaticScrollTop) <= 1
        ) {
          this.programmaticScrollTop = null;
          return;
        }
        this.programmaticScrollTop = null;
        this.userScrolling = true;
      };
      private readonly handleRecenter = () => {
        this.userScrolling = false;
        this.programmaticScrollTop = this.view.scrollDOM.scrollTop;
        this.scheduleScroll();
      };

      constructor(private readonly view: EditorView) {
        view.scrollDOM.addEventListener('wheel', this.markUserScroll, {
          passive: true,
        });
        view.scrollDOM.addEventListener('touchstart', this.markUserScroll, {
          passive: true,
        });
        view.scrollDOM.addEventListener('pointerdown', this.markUserScroll, {
          passive: true,
        });
        view.scrollDOM.addEventListener('scroll', this.handleScroll, {
          passive: true,
        });
        view.contentDOM.addEventListener(
          TYPEWRITER_RECENTER_EVENT,
          this.handleRecenter,
        );
        this.scheduleScroll();
      }

      update(update: ViewUpdate): void {
        const caretMoved = update.selectionSet || update.docChanged;
        const reconfigured = update.transactions.some(
          (transaction) => transaction.reconfigured,
        );
        if (!caretMoved && !reconfigured) return;

        this.userScrolling = false;
        this.scheduleScroll();
      }

      destroy(): void {
        this.view.scrollDOM.removeEventListener('wheel', this.markUserScroll);
        this.view.scrollDOM.removeEventListener(
          'touchstart',
          this.markUserScroll,
        );
        this.view.scrollDOM.removeEventListener(
          'pointerdown',
          this.markUserScroll,
        );
        this.view.scrollDOM.removeEventListener('scroll', this.handleScroll);
        this.view.contentDOM.removeEventListener(
          TYPEWRITER_RECENTER_EVENT,
          this.handleRecenter,
        );
        if (this.centerFrame !== null) {
          cancelAnimationFrame(this.centerFrame);
          this.centerFrame = null;
        }
      }

      private scheduleScroll(): void {
        this.programmaticScrollTop = this.view.scrollDOM.scrollTop;
        this.view.requestMeasure({
          read: () => (this.userScrolling ? null : this.centerCaret()),
          write: (target) => {
            if (target === null || this.userScrolling) return;
            this.applyScroll(target);
            this.scheduleFinalCenter();
          },
        });
      }

      private scheduleFinalCenter(): void {
        if (typeof requestAnimationFrame !== 'function') return;
        if (this.centerFrame !== null) {
          cancelAnimationFrame(this.centerFrame);
        }

        let remainingFrames = 2;
        this.ignoreScrollEvents = true;
        const center = () => {
          if (this.userScrolling) {
            this.centerFrame = null;
            this.ignoreScrollEvents = false;
            return;
          }
          this.applyScroll(this.centerCaret());
          remainingFrames -= 1;
          if (remainingFrames > 0) {
            this.centerFrame = requestAnimationFrame(center);
          } else {
            this.centerFrame = null;
            this.ignoreScrollEvents = false;
          }
        };
        this.centerFrame = requestAnimationFrame(center);
      }

      private applyScroll(target: number): void {
        this.programmaticScrollTop = target;
        this.view.scrollDOM.scrollTop = target;
        this.programmaticScrollTop = this.view.scrollDOM.scrollTop;
      }

      private centerCaret(): number {
        const { scrollDOM } = this.view;
        const clientHeight = scrollDOM.clientHeight;
        const maxScroll = scrollDOM.scrollHeight - clientHeight;
        const clamp = (value: number) => {
          const positive = Math.max(0, value);
          return maxScroll > 0 ? Math.min(positive, maxScroll) : positive;
        };

        const caret = this.view.coordsAtPos(
          this.view.state.selection.main.head,
        );
        if (caret) {
          const viewport = scrollDOM.getBoundingClientRect();
          const caretCenter = (caret.top + caret.bottom) / 2;
          const targetCenter = viewport.top + clientHeight / 2;
          return clamp(scrollDOM.scrollTop + caretCenter - targetCenter);
        }

        const block = this.view.lineBlockAt(
          this.view.state.selection.main.head,
        );
        return clamp(block.top + block.height / 2 - clientHeight / 2);
      }
    },
  );
}
