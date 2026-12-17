import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App.svelte';

afterEach(() => cleanup());

describe('MDWriter application shell', () => {
  it('starts with one editable Markdown document', () => {
    render(App);

    expect(screen.getByText('MDWriter')).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Untitled-1/ })).toBeTruthy();
    expect(
      screen.getByRole('textbox', { name: 'Markdown editor' }),
    ).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Saved');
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

    await fireEvent.click(screen.getByRole('button', { name: /Commands/ }));
    expect(await screen.findByRole('dialog')).toBeTruthy();

    await fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
