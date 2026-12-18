<script lang="ts">
  import { tick } from 'svelte';
  import type { DocumentId, DocumentSnapshot } from '../documents';
  import { scrollChildIntoContainer } from './scrollContainer';

  interface Props {
    documents: readonly DocumentSnapshot[];
    activeId: DocumentId | null;
    onactivate: (id: DocumentId) => void;
    onclose: (id: DocumentId) => void;
    onnew: () => void;
  }

  let { documents, activeId, onactivate, onclose, onnew }: Props = $props();
  let tabs = $state<HTMLDivElement>();

  $effect(() => {
    const id = activeId;
    const count = documents.length;
    if (count === 0) return;
    void tick().then(() => {
      if (id !== activeId || !tabs) return;
      const activeTab = tabs.querySelector<HTMLElement>(
        '[data-active-tab="true"]',
      );
      if (activeTab) scrollChildIntoContainer(tabs, activeTab);
    });
  });

  function onTabKeydown(event: KeyboardEvent, index: number): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (index + direction + documents.length) % documents.length;
    onactivate(documents[nextIndex].id);
  }
</script>

<div class="tabbar" role="tablist" aria-label="Open documents">
  <div class="tabs" bind:this={tabs}>
    {#each documents as document, index (document.id)}
      <div class="tab" class:active={document.id === activeId}>
        <button
          type="button"
          role="tab"
          class="tab-label"
          aria-selected={document.id === activeId}
          tabindex={document.id === activeId ? 0 : -1}
          data-active-tab={document.id === activeId ? 'true' : undefined}
          onclick={() => onactivate(document.id)}
          onkeydown={(event) => onTabKeydown(event, index)}
        >
          <span class="name">{document.name}</span>
          {#if document.dirty}
            <span class="dirty" aria-label="Unsaved changes">●</span>
          {/if}
        </button>
        <button
          type="button"
          class="close"
          aria-label={`Close ${document.name}${document.dirty ? ' (unsaved)' : ''}`}
          onclick={() => onclose(document.id)}
        >
          ×
        </button>
      </div>
    {/each}
  </div>
  <button
    type="button"
    class="new-tab"
    aria-label="New document"
    onclick={onnew}
  >
    +
  </button>
</div>

<style>
  .tabbar {
    min-width: 0;
    display: flex;
    align-items: stretch;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
  }

  .tabs {
    min-width: 0;
    display: flex;
    overflow-x: auto;
    scrollbar-width: thin;
  }

  .tab {
    min-width: 0;
    display: flex;
    align-items: center;
    border-right: 1px solid var(--border);
  }

  .tab.active {
    background: var(--editor-background);
  }

  .tab-label {
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.55rem 0.35rem 0.55rem 0.8rem;
    color: var(--muted);
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  .tab.active .tab-label {
    color: var(--text);
  }

  .name {
    max-width: 14rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dirty {
    color: var(--accent);
    font-size: 0.65rem;
  }

  .close,
  .new-tab {
    flex: none;
    padding: 0 0.45rem;
    color: var(--muted);
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  .close:hover,
  .new-tab:hover {
    color: var(--text);
  }

  .new-tab {
    margin-left: auto;
    padding: 0 0.8rem;
    font-size: 1.1rem;
  }
</style>
