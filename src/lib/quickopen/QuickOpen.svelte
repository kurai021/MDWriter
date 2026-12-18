<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fuzzyFilter, type QuickOpenItem } from './index';
  import { scrollListIndexIntoContainer } from '../components/scrollContainer';

  interface Props {
    items: readonly QuickOpenItem[];
    loading?: boolean;
    onselect: (item: QuickOpenItem) => void;
    onclose: () => void;
  }

  let { items, loading = false, onselect, onclose }: Props = $props();
  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let results = $state<HTMLUListElement>();
  let query = $state('');
  let selectedIndex = $state(0);

  const filtered = $derived(
    fuzzyFilter(items, query, (item) => `${item.title} ${item.subtitle}`),
  );

  $effect(() => {
    if (selectedIndex >= filtered.length) selectedIndex = 0;
  });

  $effect(() => {
    const index = selectedIndex;
    const count = filtered.length;
    if (count === 0) return;
    void tick().then(() => {
      if (index === selectedIndex) {
        scrollListIndexIntoContainer(results, index);
      }
    });
  });

  onMount(() => {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    input.focus();
  });

  function onInput(event: Event): void {
    query =
      event.currentTarget instanceof HTMLInputElement
        ? event.currentTarget.value
        : '';
    selectedIndex = 0;
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filtered.length > 0)
        selectedIndex = (selectedIndex + 1) % filtered.length;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length > 0) {
        selectedIndex = (selectedIndex - 1 + filtered.length) % filtered.length;
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = filtered[selectedIndex];
      if (item) onselect(item);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onclose();
    }
  }

  function kindLabel(kind: QuickOpenItem['kind']): string {
    if (kind === 'tab') return 'Open tab';
    if (kind === 'recent-folder') return 'Folder';
    if (kind === 'recent-file') return 'Recent';
    return 'File';
  }
</script>

<dialog
  bind:this={dialog}
  class="quick-open"
  aria-label="Quick Open"
  oncancel={(event) => {
    event.preventDefault();
    onclose();
  }}
>
  <div class="search-row">
    <input
      bind:this={input}
      value={query}
      oninput={onInput}
      onkeydown={onKeydown}
      type="text"
      role="combobox"
      aria-expanded="true"
      aria-controls="quick-open-results"
      aria-label="Quick open files"
      placeholder="Go to file…"
      autocomplete="off"
      spellcheck="false"
    />
    <kbd>Esc</kbd>
  </div>

  <ul
    id="quick-open-results"
    class="results"
    aria-label="Documents"
    bind:this={results}
  >
    {#if loading}
      <li class="empty">Loading documents…</li>
    {:else}
      {#each filtered as item, index (item.id)}
        <li>
          <button
            type="button"
            data-list-index={index}
            class:selected={index === selectedIndex}
            tabindex="-1"
            onmouseenter={() => (selectedIndex = index)}
            onclick={() => onselect(item)}
          >
            <span class="details">
              <span class="title">{item.title}</span>
              <span class="subtitle">{item.subtitle}</span>
            </span>
            <span class="kind">{kindLabel(item.kind)}</span>
          </button>
        </li>
      {:else}
        <li class="empty">No matching documents</li>
      {/each}
    {/if}
  </ul>
</dialog>

<style>
  .quick-open {
    width: min(42rem, calc(100vw - 2rem));
    max-height: min(32rem, calc(100vh - 4rem));
    margin: 10vh auto auto;
    padding: 0;
    overflow: hidden;
    color: var(--text-primary);
    background:
      linear-gradient(145deg, var(--glass-sheen), transparent 54%),
      var(--surface-floating);
    background-clip: padding-box;
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-floating);
    box-shadow: var(--shadow-floating);
    -webkit-backdrop-filter: blur(var(--blur-floating)) saturate(135%);
    backdrop-filter: blur(var(--blur-floating)) saturate(135%);
  }

  .quick-open::backdrop {
    background: var(--scrim);
  }

  .search-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.85rem 1rem;
    border-bottom: 1px solid var(--border-subtle);
    box-shadow: inset 0 1px 0 var(--glass-highlight);
  }

  input {
    min-width: 0;
    flex: 1;
    color: inherit;
    background: transparent;
    border: 0;
    outline: 0;
    caret-color: var(--text-primary);
    font-size: 1rem;
  }

  .results {
    max-height: 24rem;
    margin: 0;
    padding: 0.35rem;
    overflow-y: auto;
    list-style: none;
  }

  .results button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.55rem 0.7rem;
    color: var(--text-primary);
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: 7px;
    cursor: pointer;
    transition: background 100ms ease;
  }

  .results button:hover {
    background: var(--state-hover);
  }

  .results button.selected {
    background: var(--state-active);
  }

  .details {
    min-width: 0;
    display: grid;
  }

  .title,
  .subtitle {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .subtitle,
  .kind,
  kbd,
  .empty {
    color: var(--text-muted);
    font-size: 0.75rem;
  }

  .kind,
  kbd {
    flex: none;
  }

  .empty {
    margin: 0;
    padding: 0.85rem 1rem;
  }
</style>
