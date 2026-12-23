<script lang="ts">
  import { onMount } from 'svelte';
  import type {
    RecentsService,
    RecentEntry,
    RecentsState,
  } from './RecentsService';

  interface Props {
    service: RecentsService;
    onopen: (entry: RecentEntry) => void;
    onerror: (message: string) => void;
  }

  let { service, onopen, onerror }: Props = $props();
  // The service instance is owned by the app and intentionally captured for the
  // lifetime of this panel.
  // svelte-ignore state_referenced_locally
  let recents = $state<RecentsState>(service.getSnapshot());
  let confirmClear = $state(false);

  onMount(() => service.subscribe((value) => (recents = value)));

  function report(error: unknown): void {
    onerror(error instanceof Error ? error.message : String(error));
  }

  async function remove(path: string): Promise<void> {
    try {
      await service.remove(path);
    } catch (error) {
      report(error);
    }
  }

  async function clear(): Promise<void> {
    try {
      await service.clear();
      confirmClear = false;
    } catch (error) {
      report(error);
    }
  }
</script>

<div class="recents-panel">
  <div class="recents-header">
    <span>Recent</span>
    {#if recents.entries.length > 0}
      <button type="button" onclick={() => (confirmClear = true)}>Clear</button>
    {/if}
  </div>

  {#if confirmClear}
    <div class="confirm" role="alert">
      <p>Clear all recent files and folders?</p>
      <div>
        <button type="button" onclick={clear}>Clear</button>
        <button type="button" onclick={() => (confirmClear = false)}>
          Cancel
        </button>
      </div>
    </div>
  {/if}

  {#if !recents.loaded}
    <p class="empty">Loading…</p>
  {:else if recents.entries.length === 0}
    <p class="empty">No recent files or folders.</p>
  {:else}
    <ul class="recent-list">
      {#each recents.entries as entry (`${entry.kind}:${entry.path}`)}
        <li>
          <button
            type="button"
            class="recent-item"
            onclick={() => onopen(entry)}
          >
            <span class="kind" aria-hidden="true">
              {entry.kind === 'folder' ? '▸' : '·'}
            </span>
            <span class="details">
              <span class="name">{entry.name}</span>
              <span class="path" title={entry.path}>{entry.path}</span>
            </span>
          </button>
          <button
            type="button"
            class="remove"
            aria-label={`Remove ${entry.name} from recents`}
            onclick={() => remove(entry.path)}
          >
            ×
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .recents-panel {
    min-height: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    color: var(--text-primary);
    background: transparent;
    font-size: 0.85rem;
  }

  .recents-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.45rem 0.55rem;
    color: var(--text-secondary);
    border-bottom: 1px solid var(--border-subtle);
    font-weight: 650;
  }

  .recents-header button,
  .confirm button {
    padding: 0.2rem 0.35rem;
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-control);
    cursor: pointer;
  }

  .recents-header button:hover,
  .confirm button:hover {
    color: var(--text-primary);
    background: var(--state-hover);
  }

  .recent-list {
    min-height: 0;
    flex: 1;
    margin: 0;
    padding: 0.25rem 0;
    overflow: auto;
    scroll-behavior: smooth;
    list-style: none;
  }

  .recent-list li {
    display: flex;
    align-items: center;
  }

  .recent-item {
    min-width: 0;
    flex: 1;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.4rem 0.55rem;
    color: var(--text-primary);
    background: transparent;
    border: 0;
    text-align: left;
    cursor: pointer;
  }

  .recent-item:hover {
    background: var(--state-hover);
  }

  .kind {
    width: 0.8rem;
    flex: none;
    color: var(--text-muted);
  }

  .details {
    min-width: 0;
    display: grid;
  }

  .name,
  .path {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .path {
    color: var(--text-muted);
    font-size: 0.72rem;
  }

  .remove {
    flex: none;
    padding: 0 0.45rem;
    color: var(--text-muted);
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  .remove:hover {
    color: var(--error);
  }

  .empty,
  .confirm {
    margin: 0;
    padding: 0.7rem;
    color: var(--text-muted);
  }

  .confirm {
    border-bottom: 1px solid var(--border-subtle);
  }

  .confirm p {
    margin: 0 0 0.4rem;
  }

  .confirm div {
    display: flex;
    gap: 0.35rem;
  }
</style>
