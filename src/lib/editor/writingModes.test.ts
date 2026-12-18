import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorState } from '@codemirror/state';
import { EditorView, type BlockInfo } from '@codemirror/view';
import {
  focusModeCompartment,
  focusModeExtension,
  typewriterModeCompartment,
  typewriterModeExtension,
  TYPEWRITER_RECENTER_EVENT,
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

  it('centers the caret line in the typewriter band', async () => {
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

    await vi.waitFor(() => expect(view.scrollDOM.scrollTop).toBe(160));
    expect(lineBlockSpy).toHaveBeenCalled();
  });

  it('uses the visual caret line for wrapped content', async () => {
    const view = createView(
      EditorState.create({
        doc: 'a wrapped line',
        extensions: [
          typewriterModeCompartment.of(typewriterModeExtension(true)),
        ],
      }),
    );
    vi.spyOn(EditorView.prototype, 'coordsAtPos').mockImplementation(() => {
      const scrollTop = view.scrollDOM.scrollTop;
      const top = 520 - (scrollTop - 100);
      return { top, bottom: top + 20, left: 0, right: 8 };
    });
    vi.spyOn(EditorView.prototype, 'lineBlockAt').mockReturnValue({
      from: 0,
      to: 100,
      top: 100,
      bottom: 900,
      height: 800,
      length: 100,
      type: 'text',
    } as unknown as BlockInfo);

    Object.defineProperty(view.scrollDOM, 'clientHeight', {
      configurable: true,
      value: 500,
    });
    vi.spyOn(view.scrollDOM, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 600,
      left: 0,
      right: 800,
      width: 800,
      height: 500,
      x: 0,
      y: 100,
      toJSON: () => ({}),
    });
    view.scrollDOM.scrollTop = 100;

    view.dispatch({ selection: { anchor: 2 } });

    await vi.waitFor(() => expect(view.scrollDOM.scrollTop).toBe(280));
  });

  it('leaves manual scrolling alone until the caret moves', async () => {
    const block = {
      from: 0,
      to: 5,
      top: 400,
      bottom: 420,
      height: 20,
      length: 5,
      type: 'text',
    } as unknown as BlockInfo;
    vi.spyOn(EditorView.prototype, 'lineBlockAt').mockReturnValue(block);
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
    await vi.waitFor(() => expect(view.scrollDOM.scrollTop).toBe(160));

    view.scrollDOM.dispatchEvent(new Event('wheel'));
    view.scrollDOM.scrollTop = 900;
    view.scrollDOM.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(view.scrollDOM.scrollTop).toBe(900);

    view.dispatch({ selection: { anchor: 1 } });
    await vi.waitFor(() => expect(view.scrollDOM.scrollTop).toBe(160));
  });

  it('recenters on demand after a document or mode switch', async () => {
    const block = {
      from: 0,
      to: 5,
      top: 400,
      bottom: 420,
      height: 20,
      length: 5,
      type: 'text',
    } as unknown as BlockInfo;
    vi.spyOn(EditorView.prototype, 'lineBlockAt').mockReturnValue(block);
    const state = EditorState.create({
      doc: 'first\nsecond\nthird',
      extensions: [typewriterModeCompartment.of(typewriterModeExtension(true))],
    });
    const view = createView(state);
    Object.defineProperty(view.scrollDOM, 'clientHeight', {
      configurable: true,
      value: 500,
    });
    view.scrollDOM.dispatchEvent(new Event('wheel'));
    view.scrollDOM.scrollTop = 900;

    view.contentDOM.dispatchEvent(new Event(TYPEWRITER_RECENTER_EVENT));

    await vi.waitFor(() => expect(view.scrollDOM.scrollTop).toBe(160));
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
