import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorState } from '@codemirror/state';
import { EditorView, type BlockInfo } from '@codemirror/view';
import {
  focusModeCompartment,
  focusModeExtension,
  typewriterModeCompartment,
  typewriterModeExtension,
} from './writingModes';

const views: EditorView[] = [];

afterEach(() => {
  for (const view of views.splice(0)) view.destroy();
  vi.restoreAllMocks();
});

function createView(state: EditorState): EditorView {
  const parent = document.createElement('div');
  document.body.append(parent);
  const view = new EditorView({ state, parent });
  views.push(view);
  return view;
}

describe('writing mode extensions', () => {
  it('dims inactive lines in focus mode without changing content', () => {
    const state = EditorState.create({
      doc: 'first\nsecond\nthird',
      selection: { anchor: 6 },
      extensions: [focusModeCompartment.of(focusModeExtension(true))],
    });
    const view = createView(state);

    expect(
      view.dom.querySelectorAll('.cm-focus-dimmed').length,
    ).toBeGreaterThan(0);
    expect(view.state.doc.toString()).toBe('first\nsecond\nthird');
  });

  it('scrolls the caret line toward the typewriter band', async () => {
    const block = {
      from: 0,
      to: 5,
      top: 400,
      bottom: 420,
      height: 20,
      length: 5,
      type: 'text',
    } as unknown as BlockInfo;
    const lineBlockSpy = vi
      .spyOn(EditorView.prototype, 'lineBlockAt')
      .mockReturnValue(block);

    const state = EditorState.create({
      doc: 'first\nsecond\nthird',
      extensions: [typewriterModeCompartment.of(typewriterModeExtension(true))],
    });
    const view = createView(state);
    Object.defineProperty(view.scrollDOM, 'clientHeight', {
      configurable: true,
      value: 500,
    });

    view.dispatch({ selection: { anchor: 7 } });

    await vi.waitFor(() => expect(view.scrollDOM.scrollTop).toBe(185));
    expect(lineBlockSpy).toHaveBeenCalled();
  });

  it('does not enable effects when compartments are empty', () => {
    const state = EditorState.create({
      doc: 'first\nsecond',
      extensions: [
        focusModeCompartment.of(focusModeExtension(false)),
        typewriterModeCompartment.of(typewriterModeExtension(false)),
      ],
    });
    const view = createView(state);

    expect(view.dom.querySelectorAll('.cm-focus-dimmed')).toHaveLength(0);
  });
});
