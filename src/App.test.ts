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
  it('renders the product identity', () => {
    render(App);

    expect(screen.getByRole('heading', { name: 'MDWriter' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain(
      'Application shell ready',
    );
  });

  it('opens and closes the command palette from the UI', async () => {
    render(App);

    await fireEvent.click(
      screen.getByRole('button', { name: /Open command palette/ }),
    );
    expect(await screen.findByRole('dialog')).toBeTruthy();

    await fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
