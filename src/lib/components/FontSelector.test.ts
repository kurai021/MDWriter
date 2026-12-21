import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import FontSelector from './FontSelector.svelte';
import { EDITOR_FONT_OPTIONS } from '../preferences';

describe('FontSelector', () => {
  it('shows the current choice and reports changes', async () => {
    const onchange = vi.fn();
    render(FontSelector, {
      props: {
        label: 'Editor font',
        value: 'commit-mono',
        options: EDITOR_FONT_OPTIONS,
        sample: 'const note = 42;',
        onchange,
      },
    });

    const select = screen.getByRole('combobox', {
      name: 'Editor font',
    }) as HTMLSelectElement;
    expect(select.value).toBe('commit-mono');
    expect(screen.getByText('const note = 42;')).toBeTruthy();

    await fireEvent.change(select, { target: { value: 'dm-mono' } });
    expect(onchange).toHaveBeenCalledWith('dm-mono');
  });
});
