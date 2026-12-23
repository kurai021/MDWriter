<script lang="ts">
  import { scrollChildIntoContainer } from './scrollContainer';
  import type { MarkdownHeading } from '../editor/markdownOutline';

  interface Props {
    headings: readonly MarkdownHeading[];
    activeHeadingFrom: number | null;
    onselect: (position: number) => void;
  }

  let { headings, activeHeadingFrom, onselect }: Props = $props();
  let scrollContainer: HTMLDivElement;

  function onListKeydown(event: KeyboardEvent): void {
    if (
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowUp' &&
      event.key !== 'Home' &&
      event.key !== 'End'
    ) {
      return;
    }

    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;

    const buttons = [
      ...(scrollContainer?.querySelectorAll<HTMLButtonElement>(
        '[data-outline-item]',
      ) ?? []),
    ];
    const currentIndex = buttons.indexOf(target);
    if (currentIndex < 0 || buttons.length === 0) return;

    let nextIndex = currentIndex;
    if (event.key === 'ArrowDown') {
      nextIndex = Math.min(buttons.length - 1, currentIndex + 1);
    } else if (event.key === 'ArrowUp') {
      nextIndex = Math.max(0, currentIndex - 1);
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = buttons.length - 1;
    }

    if (nextIndex === currentIndex) return;
    event.preventDefault();
    const next = buttons[nextIndex];
    next?.focus({ preventScroll: true });
    if (next) scrollChildIntoContainer(scrollContainer, next);
  }
</script>

<nav class="document-outline" aria-label="Document outline">
  <div class="outline-header">
    <span>On this page</span>
    <span class="outline-count">
      {headings.length}
      {headings.length === 1 ? 'heading' : 'headings'}
    </span>
  </div>

  {#if headings.length > 0}
    <div
      class="outline-scroll"
      bind:this={scrollContainer}
      onkeydown={onListKeydown}
    >
      {#each headings as heading (heading.from)}
        <button
          type="button"
          class="outline-entry"
          class:active={heading.from === activeHeadingFrom}
          data-outline-item
          aria-current={heading.from === activeHeadingFrom
            ? 'location'
            : undefined}
          title={heading.title}
          style:padding-left={`${(heading.level - 1) * 0.75 + 0.65}rem`}
          onclick={() => onselect(heading.from)}
        >
          <span class="outline-level" aria-hidden="true">H{heading.level}</span>
          <span class="outline-title">{heading.title}</span>
        </button>
      {/each}
    </div>
  {:else}
    <div class="outline-empty">
      <span class="empty-title">No headings yet</span>
      <span>Add a Markdown heading to navigate this document.</span>
    </div>
  {/if}
</nav>

<style>
  .document-outline {
    min-height: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    color: var(--text-primary);
    background: transparent;
    font-size: 0.85rem;
  }

  .outline-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.55rem 0.7rem;
    color: var(--text-secondary);
    border-bottom: 1px solid var(--border-subtle);
    font-size: 0.75rem;
  }

  .outline-count {
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }

  .outline-scroll {
    min-height: 0;
    flex: 1;
    overflow: auto;
    scroll-behavior: smooth;
    padding: 0.35rem 0;
  }

  .outline-entry {
    width: 100%;
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    padding-top: 0.34rem;
    padding-right: 0.55rem;
    padding-bottom: 0.34rem;
    color: var(--text-secondary);
    background: transparent;
    border: 0;
    border-left: 2px solid transparent;
    text-align: left;
    cursor: pointer;
    transition:
      color 100ms ease,
      background 100ms ease;
  }

  .outline-entry:hover,
  .outline-entry:focus-visible {
    color: var(--text-primary);
    background: var(--state-hover);
    outline: none;
  }

  .outline-entry.active {
    color: var(--text-primary);
    background: var(--state-active);
    border-left-color: var(--text-primary);
  }

  .outline-level {
    min-width: 1.15rem;
    flex: none;
    color: var(--text-muted);
    font-size: 0.62rem;
    font-variant-numeric: tabular-nums;
  }

  .outline-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .outline-empty {
    display: grid;
    gap: 0.35rem;
    margin: 0.75rem;
    color: var(--text-muted);
    font-size: 0.78rem;
    line-height: 1.5;
  }

  .empty-title {
    color: var(--text-secondary);
    font-size: 0.85rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .outline-entry {
      transition: none;
    }
  }
</style>
