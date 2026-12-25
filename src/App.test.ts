import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorView } from '@codemirror/view';
import App from './App.svelte';
import { MemoryPlatform } from './lib/platform';

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe('HANJI application shell', () => {
  it('starts with one editable Markdown document', () => {
    render(App);

    expect(document.querySelector('.topbar .brand-logo')).not.toBeNull();
    expect(screen.getByRole('tab', { name: /Untitled-1/ })).toBeTruthy();
    expect(
      screen.getByRole('textbox', { name: 'Markdown editor' }),
    ).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Saved');
  });

  it('shows transient Shift and persistent Caps Lock indicators', async () => {
    vi.spyOn(EditorView.prototype, 'coordsAtPos').mockReturnValue({
      left: 100,
      right: 100,
      top: 20,
      bottom: 40,
    });
    render(App);

    await fireEvent.keyDown(window, { key: 'A', shiftKey: true });
    await waitFor(() => {
      expect(
        document.querySelector('.keyboard-case-indicator')?.textContent,
      ).toContain('SHIFT');
    });

    await fireEvent.keyUp(window, { key: 'A', shiftKey: false });
    await waitFor(() => {
      expect(
        document.querySelector('.keyboard-case-indicator'),
      ).toBeNull();
    });

    const capsLockEvent = new KeyboardEvent('keydown', {
      key: 'a',
      bubbles: true,
    });
    Object.defineProperty(capsLockEvent, 'getModifierState', {
      value: (modifier: string) => modifier === 'CapsLock',
    });
    document.body.dispatchEvent(capsLockEvent);

    await waitFor(() => {
      expect(
        document.querySelector('.keyboard-case-indicator')?.textContent,
      ).toContain('CAPS');
    });
  });

  it('formats toolbar shortcut hints for the detected platform', () => {
    render(App);

    expect(
      screen.getByRole('button', { name: 'Open file' }).getAttribute('title'),
    ).toContain('Ctrl+O');
    expect(
      screen.getByRole('button', { name: 'Save file' }).getAttribute('title'),
    ).toContain('Ctrl+S');
  });

  it('starts with the document outline visible and can hide the sidebar', async () => {
    render(App);

    expect(
      screen.getByRole('navigation', { name: 'Document outline' }),
    ).toBeTruthy();

    await fireEvent.keyDown(window, {
      key: 'B',
      ctrlKey: true,
      shiftKey: true,
    });
    await waitFor(() =>
      expect(
        screen.queryByRole('navigation', { name: 'Document outline' }),
      ).toBeNull(),
    );
  });

  it('creates and closes tabs', async () => {
    render(App);

    await fireEvent.click(screen.getByRole('button', { name: 'New document' }));
    expect(screen.getByRole('tab', { name: /Untitled-2/ })).toBeTruthy();

    await fireEvent.click(
      screen.getByRole('button', { name: 'Close Untitled-2' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('tab', { name: /Untitled-2/ })).toBeNull(),
    );
  });

  it('opens and closes the command palette from the UI', async () => {
    render(App);

    await fireEvent.click(
      screen.getByRole('button', { name: 'Open command palette' }),
    );
    expect(await screen.findByRole('dialog')).toBeTruthy();

    await fireEvent.keyDown(
      screen.getByRole('combobox', { name: 'Search commands' }),
      {
        key: 'Escape',
      },
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens the document outline from the command palette', async () => {
    render(App);

    await fireEvent.click(
      screen.getByRole('button', { name: 'Open command palette' }),
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    await fireEvent.input(input, { target: { value: 'document outline' } });
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(
      await screen.findByRole('navigation', { name: 'Document outline' }),
    ).toBeTruthy();
    expect(screen.getByText('No headings yet')).toBeTruthy();
  });

  it('navigates to a heading when its outline entry is clicked', async () => {
    const markdown = '# Introduction\n\n## Target section\n\nSome body text.';
    const platform = new MemoryPlatform({ '/notes/outline.md': markdown });
    platform.openFileQueue.push('/notes/outline.md');
    render(App, { props: { platform } });

    await fireEvent.click(screen.getByRole('button', { name: 'Open file' }));
    await screen.findByRole('tab', { name: /outline\.md/ });

    const editor = screen.getByRole('textbox', { name: 'Markdown editor' });
    const view = EditorView.findFromDOM(editor);
    expect(view).toBeDefined();

    await fireEvent.click(
      screen.getByRole('button', { name: 'Target section' }),
    );

    expect(view?.state.selection.main.head).toBe(
      markdown.indexOf('## Target section'),
    );
    expect(document.activeElement).toBe(view?.contentDOM);
  });

  it('opens a file through the native service path', async () => {
    const platform = new MemoryPlatform({ '/notes/a.md': '# A' });
    platform.openFileQueue.push('/notes/a.md');
    render(App, { props: { platform } });

    await fireEvent.click(screen.getByRole('button', { name: 'Open file' }));
    expect(await screen.findByRole('tab', { name: /a.md/ })).toBeTruthy();
  });

  it('shows file errors in the application shell', async () => {
    const platform = new MemoryPlatform();
    platform.openFileQueue.push('/missing/a.md');
    render(App, { props: { platform } });

    await fireEvent.click(screen.getByRole('button', { name: 'Open file' }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not open /missing/a.md',
      ),
    );
  });

  it('does not apply Markdown shortcuts while typing in the search panel', async () => {
    render(App);
    const editor = screen.getByRole('textbox', { name: 'Markdown editor' });
    editor.focus();

    await fireEvent.keyDown(editor, { key: 'f', ctrlKey: true });
    const findField = await waitFor(() => {
      const field = document.querySelector<HTMLInputElement>(
        '.cm-search input[name="search"]',
      );
      expect(field).not.toBeNull();
      return field as HTMLInputElement;
    });

    findField.focus();
    expect(document.activeElement).toBe(findField);
    await fireEvent.input(findField, { target: { value: 'alpha' } });
    await fireEvent.keyDown(findField, { key: 'b', ctrlKey: true });

    expect(editor.textContent).toBe('');
  });

  it('opens files from persisted recents', async () => {
    const platform = new MemoryPlatform({ '/notes/a.md': '# A' });
    await platform.writeJson('recents', [
      {
        path: '/notes/a.md',
        name: 'a.md',
        kind: 'file',
        lastOpenedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    render(App, { props: { platform } });

    await fireEvent.click(screen.getByRole('tab', { name: 'Recents' }));
    await fireEvent.click(
      await screen.findByRole('button', { name: /^a\.md/ }),
    );

    expect(await screen.findByRole('tab', { name: /a.md/ })).toBeTruthy();
  });

  it('opens a recent document from Quick Open', async () => {
    const platform = new MemoryPlatform({ '/notes/a.md': '# A' });
    await platform.writeJson('recents', [
      {
        path: '/notes/a.md',
        name: 'a.md',
        kind: 'file',
        lastOpenedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    render(App, { props: { platform } });

    await fireEvent.keyDown(window, { key: 'p', ctrlKey: true });
    expect(
      await screen.findByRole('dialog', { name: 'Quick Open' }),
    ).toBeTruthy();

    const input = screen.getByRole('combobox', { name: 'Quick open files' });
    await fireEvent.input(input, { target: { value: 'a.md' } });
    await screen.findByRole('button', { name: /^a\.md/ });
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(await screen.findByRole('tab', { name: /a.md/ })).toBeTruthy();
  });

  it('toggles preview and Zen mode without recreating the editor', async () => {
    render(App);

    expect(
      screen.getByRole('document', { name: 'Markdown preview' }),
    ).toBeTruthy();

    await fireEvent.keyDown(window, {
      key: 'V',
      ctrlKey: true,
      shiftKey: true,
    });
    await waitFor(() =>
      expect(
        screen.queryByRole('document', { name: 'Markdown preview' }),
      ).toBeNull(),
    );

    await fireEvent.keyDown(window, { key: 'z', ctrlKey: true, altKey: true });
    await waitFor(() =>
      expect(document.querySelector('.topbar .brand-logo')).toBeNull(),
    );
    expect(
      screen.getByRole('textbox', { name: 'Markdown editor' }),
    ).toBeTruthy();

    await fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() =>
      expect(document.querySelector('.topbar .brand-logo')).not.toBeNull(),
    );
  });

  it('restores the previous session on startup', async () => {
    const platform = new MemoryPlatform();
    await platform.writeJson('recovery', {
      version: 1,
      savedAt: '2026-01-01T00:00:00.000Z',
      activeId: 'recovered-doc',
      documents: [
        {
          id: 'recovered-doc',
          name: 'Recovered.md',
          path: null,
          content: 'recovered draft',
          savedContent: '',
          hasBom: false,
          lineEnding: 'LF',
          scrollTop: 0,
          scrollLeft: 0,
          externalStatus: 'present',
        },
      ],
    });
    render(App, { props: { platform } });

    expect(
      await screen.findByRole('tab', { name: /Recovered.md/ }),
    ).toBeTruthy();
    expect(screen.queryByRole('tab', { name: /Untitled-1/ })).toBeNull();
    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Markdown editor' }).textContent,
      ).toContain('recovered draft'),
    );
  });

  it('switches themes explicitly from the selector and the shortcut', async () => {
    const platform = new MemoryPlatform();
    render(App, { props: { platform } });
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('light'),
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Preferences' }));
    const selector = screen.getByRole('button', { name: 'Theme: System' });
    await fireEvent.click(selector);
    await fireEvent.click(
      await screen.findByRole('menuitemradio', { name: /Dark/ }),
    );
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('dark'),
    );
    expect(document.documentElement.style.colorScheme).toBe('dark');

    await fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    await fireEvent.keyDown(window, {
      key: 'L',
      ctrlKey: true,
      shiftKey: true,
    });
    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('light'),
    );

    await waitFor(async () => {
      const stored = await platform.readJson<{ theme?: string }>('preferences');
      expect(stored?.theme).toBe('light');
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Preferences' }));
    expect(screen.getByRole('button', { name: 'Theme: Light' })).toBeTruthy();
  });

  it('toggles from System using the currently applied theme', async () => {
    const platform = new MemoryPlatform();
    render(App, { props: { platform } });

    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('light'),
    );

    await fireEvent.keyDown(window, {
      key: 'L',
      ctrlKey: true,
      shiftKey: true,
    });

    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('dark'),
    );
    await waitFor(async () => {
      const stored = await platform.readJson<{ theme?: string }>('preferences');
      expect(stored?.theme).toBe('dark');
    });
  });

  it('keeps writing modes exclusive and shows the Zen indicator', async () => {
    const platform = new MemoryPlatform();
    render(App, { props: { platform } });

    await fireEvent.keyDown(window, {
      key: 't',
      ctrlKey: true,
      altKey: true,
    });
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('TYPEWRITER'),
    );
    expect(screen.getByRole('status').textContent).toContain('Ctrl+Alt+T');

    await fireEvent.keyDown(window, {
      key: 'f',
      ctrlKey: true,
      altKey: true,
    });
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('FOCUS'),
    );
    expect(screen.getByRole('status').textContent).toContain('Ctrl+Alt+F');
    expect(screen.getByRole('status').textContent).not.toContain('TYPEWRITER');

    await fireEvent.keyDown(window, {
      key: 'z',
      ctrlKey: true,
      altKey: true,
    });
    await waitFor(() => expect(screen.queryByText('MDWriter')).toBeNull());

    const zenIndicator = screen.getByRole('status');
    expect(zenIndicator.className).toContain('zen-mode-indicator');
    expect(zenIndicator.textContent).toContain('ZEN');
    expect(zenIndicator.textContent).toContain('Esc');

    await waitFor(async () => {
      const stored = await platform.readJson<{
        zenMode?: boolean;
        focusMode?: boolean;
        typewriterMode?: boolean;
      }>('preferences');
      expect(stored).toMatchObject({
        zenMode: true,
        focusMode: false,
        typewriterMode: false,
      });
    });
  });
});
