import {
  Compartment,
  RangeSetBuilder,
  StateEffect,
} from '@codemirror/state';
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view';

export type SpellcheckLanguage = 'en' | 'es';
export type SpellcheckWordChecker = (
  words: readonly string[],
  language: SpellcheckLanguage,
) => Promise<readonly boolean[]>;

export const spellcheckCompartment = new Compartment();
const spellcheckRefresh = StateEffect.define<DecorationSet | null>();

const misspelledMark = Decoration.mark({
  class: 'cm-spellcheck-misspelled',
  attributes: { 'aria-label': 'Possible spelling mistake' },
});
const wordPattern =
  /[\p{L}]+(?:['’][\p{L}]+)*(?:-[\p{L}]+(?:['’][\p{L}]+)*)*/gu;
const urlPattern = /(?:https?:\/\/|www\.)\S+/giu;
const markdownLinkTarget = /!?\[[^\]]*\]\(([^)]+)\)/gu;

export interface SpellcheckOptions {
  language: SpellcheckLanguage;
  checkWords: SpellcheckWordChecker;
}

export function spellcheckExtension(options: SpellcheckOptions) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet = Decoration.none;
      private generation = 0;
      private destroyed = false;

      constructor(private readonly view: EditorView) {
        void this.refresh();
      }

      update(update: ViewUpdate): void {
        for (const transaction of update.transactions) {
          for (const effect of transaction.effects) {
            if (effect.is(spellcheckRefresh)) {
              if (effect.value === null) void this.refresh();
              else this.decorations = effect.value;
            }
          }
        }
        if (update.docChanged || update.viewportChanged) {
          void this.refresh();
        }
      }

      destroy(): void {
        this.destroyed = true;
        this.generation += 1;
      }

      private async refresh(): Promise<void> {
        const generation = ++this.generation;
        const doc = this.view.state.doc;
        const candidates = collectSpellcheckWords(
          doc.toString(),
          this.view.viewport.from,
          this.view.viewport.to,
        );
        if (!candidates.length) {
          this.decorations = Decoration.none;
          return;
        }

        try {
          const words = candidates.map((item) => item.word);
          const valid = await options.checkWords(words, options.language);
          if (
            !Array.isArray(valid) ||
            valid.length !== words.length ||
            valid.some((result) => typeof result !== 'boolean')
          ) {
            throw new Error(
              `Spellcheck backend returned an invalid response for ${options.language}: expected ${words.length} booleans, received ${Array.isArray(valid) ? valid.length : typeof valid}`,
            );
          }
          if (
            this.destroyed ||
            generation !== this.generation ||
            this.view.state.doc !== doc
          ) {
            return;
          }
          const builder = new RangeSetBuilder<Decoration>();
          candidates.forEach((candidate, index) => {
            if (valid[index] === false) {
              builder.add(candidate.from, candidate.to, misspelledMark);
            }
          });
          this.view.dispatch({
            effects: spellcheckRefresh.of(builder.finish()),
          });
        } catch (error) {
          if (this.destroyed || generation !== this.generation) return;
          console.error(
            `[MDWriter spellcheck] Failed to check ${candidates.length} words (${options.language}).`,
            error,
          );
          this.view.dispatch({ effects: spellcheckRefresh.of(Decoration.none) });
        }
      }
    },
    { decorations: (plugin) => plugin.decorations },
  );
}

export interface SpellcheckWordRange {
  word: string;
  from: number;
  to: number;
}

/**
 * Extract prose words while excluding fenced/inline code, URLs, link
 * destinations and HTML tags.
 */
export function collectSpellcheckWords(
  text: string,
  from = 0,
  to = text.length,
): SpellcheckWordRange[] {
  const ranges: SpellcheckWordRange[] = [];
  let offset = 0;
  let fenced = false;

  for (const line of text.split(/\n/)) {
    const lineStart = offset;
    const lineEnd = lineStart + line.length;
    offset = lineEnd + 1;
    if (/^\s{0,3}(`{3,}|~{3,})/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced || lineEnd < from || lineStart > to) continue;

    const ignored: Array<[number, number]> = [];
    for (const pattern of [urlPattern, markdownLinkTarget, /<[^>]*>/gu]) {
      pattern.lastIndex = 0;
      for (const match of line.matchAll(pattern)) {
        const start = match.index ?? 0;
        const value = match[0];
        const target =
          pattern === markdownLinkTarget
            ? value.slice(value.indexOf('(') + 1, -1)
            : value;
        if (pattern === markdownLinkTarget) {
          const targetStart = start + value.indexOf('(') + 1;
          ignored.push([targetStart, targetStart + target.length]);
        } else ignored.push([start, start + value.length]);
      }
    }

    let inlineCodeStart = -1;
    for (let index = 0; index < line.length; index += 1) {
      if (line[index] !== '`') continue;
      if (inlineCodeStart < 0) inlineCodeStart = index;
      else {
        ignored.push([inlineCodeStart, index + 1]);
        inlineCodeStart = -1;
      }
    }
    if (inlineCodeStart >= 0) ignored.push([inlineCodeStart, line.length]);

    wordPattern.lastIndex = 0;
    for (const match of line.matchAll(wordPattern)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (lineStart + end < from || lineStart + start > to) continue;
      if (ignored.some(([a, b]) => start < b && end > a)) continue;
      // Markdown link labels and emphasis markers are prose. Punctuation is
      // excluded by the token pattern.
      ranges.push({
        word: match[0],
        from: lineStart + start,
        to: lineStart + end,
      });
    }
  }
  return ranges;
}


/** Return the misspelled token containing a document position, if any. */
export function getMisspelledWordAt(
  view: EditorView,
  position: number,
): SpellcheckWordRange | null {
  const marks = view.dom.querySelectorAll<HTMLElement>('.cm-spellcheck-misspelled');
  for (const mark of marks) {
    const textNode = mark.firstChild;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) continue;
    try {
      const from = view.posAtDOM(textNode, 0);
      const to = view.posAtDOM(textNode, textNode.textContent?.length ?? 0);
      if (from <= position && position < to) {
        return { word: view.state.sliceDoc(from, to), from, to };
      }
    } catch {
      // Ignore marks that CodeMirror is replacing during a view update.
    }
  }
  return null;
}

/** Re-run the async checker after the personal dictionary changes. */
export function refreshSpellcheck(view: EditorView): void {
  view.dispatch({ effects: spellcheckRefresh.of(null) });
}
