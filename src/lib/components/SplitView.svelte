<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    ratio: number;
    showPreview?: boolean;
    onRatioChange: (ratio: number) => void;
    editor: Snippet;
    preview: Snippet;
  }

  let {
    ratio,
    showPreview = true,
    onRatioChange,
    editor,
    preview,
  }: Props = $props();
  let container: HTMLDivElement;
  let dragging = false;

  function clamp(ratio: number): number {
    return Math.min(0.8, Math.max(0.2, ratio));
  }

  function updateFromPointer(event: PointerEvent): void {
    if (!dragging) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    onRatioChange(clamp((event.clientX - rect.left) / rect.width));
  }

  function onPointerDown(event: PointerEvent): void {
    dragging = true;
    if (event.currentTarget instanceof Element) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function onPointerUp(event: PointerEvent): void {
    dragging = false;
    if (event.currentTarget instanceof Element) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onRatioChange(clamp(ratio - 0.025));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onRatioChange(clamp(ratio + 0.025));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onRatioChange(0.5);
    }
  }
</script>

<div
  class="split-view"
  bind:this={container}
  style:grid-template-columns={showPreview
    ? `minmax(0, ${ratio}fr) 6px minmax(0, ${1 - ratio}fr)`
    : 'minmax(0, 1fr)'}
>
  <div class="split-pane">{@render editor()}</div>
  {#if showPreview}
    <!-- The separator is intentionally focusable for keyboard resizing. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="divider"
      role="separator"
      tabindex="0"
      aria-label="Resize editor and preview"
      aria-orientation="vertical"
      aria-valuemin="20"
      aria-valuemax="80"
      aria-valuenow={Math.round(ratio * 100)}
      onpointerdown={onPointerDown}
      onpointermove={updateFromPointer}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
      onkeydown={onKeydown}
    ></div>
    <div class="split-pane">{@render preview()}</div>
  {/if}
</div>

<style>
  .split-view {
    height: 100%;
    min-height: 0;
    display: grid;
    overflow: hidden;
    background: transparent;
  }

  .split-pane {
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: transparent;
  }

  .divider {
    position: relative;
    z-index: 1;
    width: 6px;
    background: transparent;
    box-shadow:
      inset 1px 0 0 var(--border-subtle),
      inset 2px 0 0 var(--glass-highlight);
    cursor: col-resize;
    outline: none;
    border: 0;
  }

  .divider:hover,
  .divider:focus-visible {
    background: var(--state-hover);
    box-shadow: inset 1px 0 0 var(--border-strong);
  }
</style>
