import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CloseDocumentDialog from './CloseDocumentDialog.svelte';

afterEach(() => cleanup());

describe('CloseDocumentDialog', () => {
  it('offers save, discard, and cancel actions', async () => {
    const onsave = vi.fn().mockResolvedValue(undefined);
    const ondiscard = vi.fn();
    const oncancel = vi.fn();

    render(CloseDocumentDialog, {
      props: { documentName: 'draft.md', onsave, ondiscard, oncancel },
    });

    expect(screen.getByText('draft.md')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onsave).toHaveBeenCalledOnce());

    await fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(ondiscard).toHaveBeenCalledOnce();

    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(oncancel).toHaveBeenCalledOnce();
  });

  it('shows save errors without closing', () => {
    render(CloseDocumentDialog, {
      props: {
        documentName: 'draft.md',
        errorMessage: 'Disk full',
        onsave: vi.fn(),
        ondiscard: vi.fn(),
        oncancel: vi.fn(),
      },
    });

    expect(screen.getByRole('alert').textContent).toContain('Disk full');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
