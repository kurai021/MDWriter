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
      private programmaticScroll = false;
      private readonly markUserScroll = () => {
        this.userScrolling = true;
      };
      private readonly handleScroll = () => {
        if (!this.programmaticScroll) this.userScrolling = true;
      };

      constructor(private readonly view: EditorView) {
        view.scrollDOM.addEventListener('wheel', this.markUserScroll, {
          passive: true,
        });
        view.scrollDOM.addEventListener('touchstart', this.markUserScroll, {
          passive: true,
        });
        view.scrollDOM.addEventListener('scroll', this.handleScroll, {
          passive: true,
        });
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
        this.view.scrollDOM.removeEventListener('scroll', this.handleScroll);
      }

      private scheduleScroll(): void {
        this.view.requestMeasure({
          read: () => undefined,
          write: () => {
            if (this.userScrolling) return;
            const block = this.view.lineBlockAt(
              this.view.state.selection.main.head,
            );
            const target =
              block.top +
              block.height / 2 -
              this.view.scrollDOM.clientHeight * 0.45;
            this.programmaticScroll = true;
            this.view.scrollDOM.scrollTop = Math.max(0, target);
            if (typeof requestAnimationFrame === 'function') {
              requestAnimationFrame(() => {
                this.programmaticScroll = false;
              });
            } else {
              this.programmaticScroll = false;
            }
          },
        });
      }
    },
  );
}
