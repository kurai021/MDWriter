import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MarkdownPreview from './MarkdownPreview.svelte';
import { MemoryPlatform } from '../platform';

afterEach(() => cleanup());

describe('MarkdownPreview', () => {
  it('renders sanitized Markdown into the preview', async () => {
    const { container } = render(MarkdownPreview, {
      props: {
        source: '# Hello\n\n**world**',
        documentPath: null,
        platform: new MemoryPlatform(),
      },
    });

    await waitFor(() =>
      expect(container.querySelector('h1')?.textContent).toBe('Hello'),
    );
    expect(container.querySelector('strong')?.textContent).toBe('world');
    expect(
      document.head.querySelector('style[data-mdwriter-highlight]')
        ?.textContent,
    ).toContain('.hljs-keyword');
  });

  it('opens external links through the callback', async () => {
    const onExternalLink = vi.fn();
    const { container } = render(MarkdownPreview, {
      props: {
        source: '[site](https://example.com)',
        documentPath: null,
        platform: new MemoryPlatform(),
        onExternalLink,
      },
    });

    await waitFor(() =>
      expect(container.querySelector('a')?.textContent).toBe('site'),
    );
    const link = container.querySelector('a');
    if (!link) throw new Error('Link not rendered');
    await fireEvent.click(link);

    expect(onExternalLink).toHaveBeenCalledWith('https://example.com');
  });
});
