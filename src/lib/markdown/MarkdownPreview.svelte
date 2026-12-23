<script lang="ts">
  import { onMount, tick } from 'svelte';
  import 'katex/dist/katex.min.css';
  import { HIGHLIGHT_SYNTAX_CSS } from './highlightMonochrome';
  import type { Platform } from '../platform';
  import {
    renderMarkdown,
    renderMermaidIn,
    resolvePreviewImages,
  } from './index';

  interface Props {
    source: string;
    documentPath: string | null;
    platform: Platform;
    onExternalLink?: (url: string) => void;
  }

  let { source, documentPath, platform, onExternalLink }: Props = $props();
  let content: HTMLDivElement;
  let theme = $state<'light' | 'dark'>('light');
  let rendering = $state(false);
  let error = $state('');
  let renderedHtml = $state('');
  let revision = 0;
  let objectUrls: string[] = [];

  onMount(() => {
    const style = document.createElement('style');
    style.dataset.mdwriterHighlight = 'syntax';
    style.textContent = HIGHLIGHT_SYNTAX_CSS;
    document.head.append(style);
    return () => style.remove();
  });

  onMount(() => {
    const applyDocumentTheme = () => {
      const applied = document.documentElement.dataset.theme;
      theme =
        applied === 'dark' || applied === 'light'
          ? applied
          : window.matchMedia?.('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light';
    };

    applyDocumentTheme();
    const observer =
      typeof MutationObserver === 'function'
        ? new MutationObserver(applyDocumentTheme)
        : null;
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    const listener = () => applyDocumentTheme();
    query?.addEventListener?.('change', listener);
    return () => {
      observer?.disconnect();
      query?.removeEventListener?.('change', listener);
    };
  });

  $effect(() => {
    const currentSource = source;
    const currentPath = documentPath;
    const currentPlatform = platform;
    const currentTheme = theme;
    const currentRevision = ++revision;

    const timer = setTimeout(() => {
      void render(
        currentSource,
        currentPath,
        currentPlatform,
        currentTheme,
        currentRevision,
      );
    }, 100);

    return () => {
      clearTimeout(timer);
      if (revision === currentRevision) revision += 1;
      for (const url of objectUrls) URL.revokeObjectURL(url);
      objectUrls = [];
    };
  });

  async function render(
    currentSource: string,
    currentPath: string | null,
    currentPlatform: Platform,
    currentTheme: 'light' | 'dark',
    currentRevision: number,
  ): Promise<void> {
    rendering = true;
    error = '';

    try {
      const html = renderMarkdown(currentSource);
      if (revision !== currentRevision) return;
      renderedHtml = html;
      await tick();
      if (revision !== currentRevision) return;

      await renderMermaidIn(content, currentTheme);
      if (revision !== currentRevision) return;

      const urls = await resolvePreviewImages(
        content,
        currentPath,
        currentPlatform,
      );
      if (revision !== currentRevision) {
        for (const url of urls) URL.revokeObjectURL(url);
        return;
      }

      for (const url of objectUrls) URL.revokeObjectURL(url);
      objectUrls = urls;
    } catch (cause) {
      if (revision === currentRevision) {
        error = cause instanceof Error ? cause.message : String(cause);
      }
    } finally {
      if (revision === currentRevision) rendering = false;
    }
  }

  function onPreviewClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest('a');
    const href = link?.getAttribute('href');
    if (!href || href.startsWith('#')) return;

    if (/^(?:https?:|mailto:)/i.test(href)) {
      event.preventDefault();
      onExternalLink?.(href);
    }
  }
</script>

<div class="preview-shell">
  <div class="decoration">
    <div class="stain">
      <div class="paper-coffee-stain" aria-hidden="true"></div>
      <div class="paper-coffee-splash" aria-hidden="true"></div>
    </div>
  </div>
  {#if rendering}
    <span class="render-status" aria-live="polite">Rendering…</span>
  {/if}
  {#if error}
    <p class="render-error" role="alert">{error}</p>
  {/if}
  <!-- Link activation is delegated so only safe schemes reach the platform. -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    class="preview markdown-body"
    bind:this={content}
    role="document"
    aria-label="Markdown preview"
    onclick={onPreviewClick}
  >
    <!-- Content is sanitized by MarkdownRenderer before reaching the DOM. -->
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html renderedHtml}
  </div>
</div>

<style>
  .preview-shell {
    position: relative;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    background: var(--surface-preview);
  }

  .preview {
    height: 100%;
    max-width: min(100%, 92ch);
    margin: 0 auto;
    overflow: auto;
    padding: 2rem clamp(1.25rem, 4vw, 3.5rem) 35vh;
    color: var(--text-primary);
    line-height: 1.72;
    font-family: var(--font-reading);
    font-optical-sizing: auto;
    overflow-wrap: break-word;
  }

  .render-status {
    position: absolute;
    z-index: 1;
    top: 0.4rem;
    right: 0.7rem;
    color: var(--text-muted);
    font-size: 0.7rem;
  }

  .render-error {
    position: absolute;
    z-index: 1;
    right: 0.7rem;
    bottom: 0.5rem;
    left: 0.7rem;
    margin: 0;
    padding: 0.5rem;
    color: var(--error);
    background:
      linear-gradient(145deg, var(--glass-sheen), transparent 54%),
      var(--surface-floating);
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-control);
    box-shadow: var(--shadow-floating);
    -webkit-backdrop-filter: blur(var(--blur-floating)) saturate(135%);
    backdrop-filter: blur(var(--blur-floating)) saturate(135%);
  }

  .preview :global(h1),
  .preview :global(h2),
  .preview :global(h3),
  .preview :global(h4),
  .preview :global(h5),
  .preview :global(h6) {
    margin: 1.5em 0 0.55em;
    line-height: 1.25;
  }

  .preview :global(p),
  .preview :global(ul),
  .preview :global(ol),
  .preview :global(blockquote),
  .preview :global(pre),
  .preview :global(table) {
    margin: 0 0 1em;
  }

  .preview :global(a) {
    color: var(--text-primary);
    text-decoration-color: var(--border-strong);
    text-underline-offset: 0.16em;
  }

  .preview :global(blockquote) {
    padding-left: 1rem;
    color: var(--text-secondary);
    border-left: 3px solid var(--border-strong);
  }

  .preview :global(pre) {
    overflow: auto;
    padding: 0.85rem;
    background: var(--surface-inset);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-code);
  }

  .preview :global(code) {
    font-family: var(--font-editor);
    font-size: 0.9em;
  }

  .preview :global(:not(pre) > code) {
    padding: 0.1rem 0.25rem;
    background: var(--surface-inset);
    border-radius: 0.25rem;
  }

  .preview :global(table) {
    width: 100%;
    border-collapse: collapse;
  }

  .preview :global(th),
  .preview :global(td) {
    padding: 0.4rem 0.55rem;
    border: 1px solid var(--border-subtle);
  }

  .preview :global(img) {
    max-width: 100%;
    height: auto;
  }

  .preview :global(img.image-error) {
    min-height: 2rem;
    outline: 1px dashed var(--error);
  }

  .preview :global(.mermaid) {
    overflow-x: auto;
  }

  .preview :global(.mermaid svg) {
    max-width: 100%;
    height: auto;
  }

  .preview :global(.mermaid-error) {
    padding: 0.6rem;
    color: var(--error);
    border: 1px dashed var(--error);
  }

  .preview :global(.mdw-task) {
    display: inline-block;
    width: 1em;
    margin-right: 0.25em;
  }

  .preview :global(.mdw-task::before) {
    content: '☐';
  }

  .preview :global(.mdw-task--checked::before) {
    content: '☑';
  }

  .preview :global(.mdw-task--round::before) {
    content: '◯';
  }

  .preview :global(.mdw-task--checked.mdw-task--round::before) {
    content: '◉';
  }
</style>
