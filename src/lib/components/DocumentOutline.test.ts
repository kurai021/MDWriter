import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DocumentOutline from './DocumentOutline.svelte';
import type { MarkdownHeading } from '../editor/markdownOutline';

afterEach(() => cleanup());

const headings: MarkdownHeading[] = [
  { level: 1, title: 'Introduction', from: 0, line: 1 },
  { level: 2, title: 'Research', from: 20, line: 4 },
  { level: 3, title: 'Findings', from: 48, line: 8 },
];

describe('DocumentOutline', () => {
  it('shows heading hierarchy and marks the current section', () => {
    render(DocumentOutline, {
      props: {
        headings,
        activeHeadingFrom: 20,
        onselect: vi.fn(),
      },
    });

    expect(screen.getByText('3 headings')).toBeTruthy();
    expect(
      screen
        .getByRole('button', { name: 'Research' })
        .getAttribute('aria-current'),
    ).toBe('location');
    expect(screen.getByText('H1')).toBeTruthy();
    expect(screen.getByText('H2')).toBeTruthy();
    expect(screen.getByText('H3')).toBeTruthy();
  });

  it('navigates to a heading when selected', async () => {
    const onselect = vi.fn();
    render(DocumentOutline, {
      props: { headings, activeHeadingFrom: null, onselect },
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Findings' }));
    expect(onselect).toHaveBeenCalledWith(48);
  });

  it('moves focus through headings with the arrow keys', async () => {
    render(DocumentOutline, {
      props: { headings, activeHeadingFrom: null, onselect: vi.fn() },
    });

    const first = screen.getByRole('button', { name: 'Introduction' });
    const second = screen.getByRole('button', { name: 'Research' });
    first.focus();
    await fireEvent.keyDown(first, { key: 'ArrowDown' });

    expect(document.activeElement).toBe(second);
    await fireEvent.keyDown(second, { key: 'End' });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Findings' }),
    );
  });

  it('explains how to populate an empty outline', () => {
    render(DocumentOutline, {
      props: { headings: [], activeHeadingFrom: null, onselect: vi.fn() },
    });

    expect(screen.getByText('No headings yet')).toBeTruthy();
  });
});
