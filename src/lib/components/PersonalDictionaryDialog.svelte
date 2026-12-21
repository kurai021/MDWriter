<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    words: readonly string[];
    onremove: (word: string) => Promise<boolean>;
    onclose: () => void;
  }

  let { words, onremove, onclose }: Props = $props();
  let dialog: HTMLDialogElement;
  let query = $state('');
  let removing = $state<string | null>(null);

  const filteredWords = $derived(
    words.filter((word) =>
      word.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
    ),
  );

  onMount(() => {
    dialog.showModal();
  });

  async function remove(word: string): Promise<void> {
    removing = word;
    try {
      await onremove(word);
    } finally {
      removing = null;
    }
  }
</script>

<dialog
  bind:this={dialog}
  class="dictionary-dialog"
  aria-labelledby="dictionary-title"
  oncancel={(event) => {
    event.preventDefault();
    onclose();
  }}
>
  <header>
    <div>
      <h2 id="dictionary-title">Personal Dictionary</h2>
      <p>
        {words.length}
        {words.length === 1 ? 'word' : 'words'} · shared across languages
      </p>
    </div>
    <button type="button" class="close" aria-label="Close" onclick={onclose}>
      ×
    </button>
  </header>
  <input
    class="search"
    type="search"
    bind:value={query}
    placeholder="Find a word…"
    aria-label="Find a word"
  />
  <ul>
    {#each filteredWords as word (word)}
      <li>
        <span>{word}</span>
        <button
          type="button"
          aria-label={`Remove ${word}`}
          disabled={removing === word}
          onclick={() => void remove(word)}
        >
          ×
        </button>
      </li>
    {:else}
      <li class="empty">
        {query
          ? 'No matching words.'
          : 'Your personal dictionary is empty. Add words from the editor using the context menu or keyboard shortcut.'}
      </li>
    {/each}
  </ul>
  <footer>
    <span>Words added here apply to English and Spanish.</span><button
      type="button"
      onclick={onclose}
    >
      Done
    </button>
  </footer>
</dialog>

<style>
  .dictionary-dialog {
    width: min(27rem, calc(100vw - 2rem));
    max-height: min(34rem, calc(100vh - 3rem));
    padding: 1.1rem;
    overflow: hidden;
    color: var(--text-primary);
    background: var(--surface-floating);
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-floating);
    box-shadow: var(--shadow-floating);
  }
  .dictionary-dialog::backdrop {
    background: var(--scrim);
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }
  h2 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 620;
  }
  p {
    margin: 0.25rem 0 0;
    color: var(--text-muted);
    font-size: 0.78rem;
  }
  button {
    color: var(--text-primary);
    background: transparent;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    cursor: pointer;
  }
  .close {
    width: 1.8rem;
    height: 1.8rem;
    font-size: 1.1rem;
  }
  .search {
    box-sizing: border-box;
    width: 100%;
    padding: 0.55rem 0.65rem;
    color: inherit;
    background: var(--surface-workspace);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
  }
  ul {
    max-height: min(20rem, 48vh);
    overflow-y: auto;
    margin: 0.75rem 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.35rem 0.4rem;
    border-bottom: 1px solid var(--border-subtle);
    font-size: 0.86rem;
  }
  li button {
    width: 1.65rem;
    height: 1.65rem;
    color: var(--text-muted);
  }
  li button:disabled {
    opacity: 0.45;
  }
  .empty {
    display: block;
    padding: 1rem 0.4rem;
    color: var(--text-muted);
    line-height: 1.5;
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    color: var(--text-muted);
    font-size: 0.7rem;
  }
  footer button {
    flex: none;
    padding: 0.4rem 0.75rem;
  }
</style>
