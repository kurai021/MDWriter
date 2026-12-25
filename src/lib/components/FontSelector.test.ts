import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import FontSelector from './FontSelector.svelte';
import { EDITOR_FONT_OPTIONS } from '../preferences';

describe('FontSelector', () => {
  it('compares available families and applies a selected choice', async () => {
    const onchange = vi.fn();
    render(FontSelector, {
      props: {
        label: 'Editor',
        kind: 'editor',
        value: 'commit-mono',
        options: EDITOR_FONT_OPTIONS,
        sample: '# Una página en blanco\nEscribir también es **pensar**.',
        onchange,
      },
    });

    expect(screen.getByText('Commit Mono')).toBeTruthy();
    expect(screen.getByText('Recursive Mono')).toBeTruthy();
    expect(
      screen
        .getByRole('button', { name: /Commit Mono/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getAllByText('Aa 0O · ñ')).toHaveLength(4);

    await fireEvent.click(screen.getByRole('button', { name: /DM Mono/ }));
    expect(onchange).toHaveBeenCalledWith('dm-mono');
  });
});
