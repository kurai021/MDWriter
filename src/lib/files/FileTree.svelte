<script lang="ts">
  import { onMount } from 'svelte';
  import type { DirectoryEntry } from '../platform';
  import type { FileTreeState } from './FileTreeService';
  import { FileTreeService } from './FileTreeService';
  import { baseName, parentPath } from './paths';
  import { scrollChildIntoContainer } from '../components/scrollContainer';

  interface Props {
    service: FileTreeService;
    onopenfile: (path: string) => void;
    onopenfolder: () => void;
    onerror: (message: string) => void;
    ondelete: (path: string) => void;
    onrenamed: (oldPath: string, newPath: string) => void;
  }

  let {
    service,
    onopenfile,
    onopenfolder,
    onerror,
    ondelete,
    onrenamed,
  }: Props = $props();

  type PendingAction =
    | { type: 'newFile'; parent: string; value: string; error?: string }
    | { type: 'newFolder'; parent: string; value: string; error?: string }
    | { type: 'rename'; target: DirectoryEntry; value: string; error?: string };

  // The service instance belongs to this mounted explorer. App-level replacement
  // remounts the component with the new platform.
  // svelte-ignore state_referenced_locally
  let tree = $state<FileTreeState>(service.getSnapshot());
  let selection = $state<string | null>(null);
  let action = $state<PendingAction | null>(null);
  let deleteCandidate = $state<DirectoryEntry | null>(null);

  onMount(() => service.subscribe((value) => (tree = value)));

  function focusOnMount(node: HTMLInputElement): void {
    node.focus();
    node.select();
  }

  function report(error: unknown): void {
    onerror(error instanceof Error ? error.message : String(error));
  }

  function selectedDirectory(): string | null {
    if (!tree.root) return null;
    if (!selection) return tree.root;
    const selected = findEntry(tree.root, selection);
    if (!selected) return tree.root;
    return selected.kind === 'directory'
      ? selected.path
      : parentPath(selected.path);
  }

  function findEntry(
    directory: string,
    path: string,
  ): DirectoryEntry | undefined {
    for (const entry of tree.entries[directory] ?? []) {
      if (entry.path === path) return entry;
      if (entry.kind === 'directory') {
        const found = findEntry(entry.path, path);
        if (found) return found;
      }
    }
    return undefined;
  }

  function beginNew(type: 'newFile' | 'newFolder'): void {
    const parent = selectedDirectory();
    if (!parent) return;
    action = { type, parent, value: '' };
    deleteCandidate = null;
  }

  function beginRename(): void {
    const selected = selection
      ? findEntry(tree.root ?? '', selection)
      : undefined;
    if (!selected) return;
    action = { type: 'rename', target: selected, value: selected.name };
    deleteCandidate = null;
  }

  async function submitAction(event: Event): Promise<void> {
    event.preventDefault();
    const current = action;
    if (!current) return;

    try {
      if (current.type === 'newFile') {
        const path = await service.createFile(current.parent, current.value);
        action = null;
        onopenfile(path);
      } else if (current.type === 'newFolder') {
        await service.createDirectory(current.parent, current.value);
        action = null;
      } else {
        const newPath = await service.rename(
          current.target.path,
          current.value,
        );
        onrenamed(current.target.path, newPath);
        selection = newPath;
        action = null;
      }
    } catch (error) {
      action = {
        ...current,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleteCandidate) return;
    const candidate = deleteCandidate;

    try {
      await service.moveToTrash(candidate.path);
      ondelete(candidate.path);
      if (selection === candidate.path) selection = null;
      deleteCandidate = null;
    } catch (error) {
      report(error);
    }
  }

  function toggle(entry: DirectoryEntry): void {
    selection = entry.path;
    if (entry.kind === 'directory') {
      void service.toggle(entry.path).catch(report);
    } else {
      onopenfile(entry.path);
    }
  }

  function onTreeKeydown(event: KeyboardEvent): void {
    if (event.key === 'F2') {
      event.preventDefault();
      beginRename();
      return;
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      const selected = selection
        ? findEntry(tree.root ?? '', selection)
        : undefined;
      if (selected) deleteCandidate = selected;
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

    const container = event.currentTarget;
    if (!(container instanceof HTMLElement)) return;
    const nodes = [
      ...container.querySelectorAll<HTMLButtonElement>('[data-tree-node]'),
    ];
    const currentIndex = nodes.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    if (currentIndex < 0) return;

    event.preventDefault();
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    const next =
      nodes[(currentIndex + direction + nodes.length) % nodes.length];
    if (next) {
      next.focus({ preventScroll: true });
      scrollChildIntoContainer(container, next);
    }
  }
</script>

<div class="file-tree" aria-label="File explorer">
  <div class="tree-header">
    <button type="button" class="root-button" onclick={onopenfolder}>
      {tree.root ? baseName(tree.root) : 'Open folder'}
    </button>
    {#if tree.root}
      <button
        type="button"
        aria-label="Refresh folder"
        onclick={() => tree.root && service.refresh(tree.root).catch(report)}
      >
        ↻
      </button>
    {/if}
  </div>

  {#if tree.root}
    <div class="tree-actions">
      <button type="button" onclick={() => beginNew('newFile')}>
        New file
      </button>
      <button type="button" onclick={() => beginNew('newFolder')}>
        New folder
      </button>
      <button type="button" disabled={!selection} onclick={beginRename}>
        Rename
      </button>
      <button
        type="button"
        disabled={!selection}
        onclick={() => {
          const selected = selection
            ? findEntry(tree.root ?? '', selection)
            : undefined;
          if (selected) deleteCandidate = selected;
        }}
      >
        Delete
      </button>
    </div>

    {#if tree.error}
      <p class="inline-error" role="alert">{tree.error}</p>
    {/if}

    {#if action}
      <form class="inline-action" onsubmit={submitAction}>
        <label>
          {action.type === 'newFile'
            ? 'New Markdown file'
            : action.type === 'newFolder'
              ? 'New folder'
              : 'Rename'}
          <input
            use:focusOnMount
            bind:value={action.value}
            placeholder={action.type === 'newFile' ? 'note.md' : 'name'}
            autocomplete="off"
          />
        </label>
        {#if action.error}
          <p class="inline-error" role="alert">{action.error}</p>
        {/if}
        <div class="inline-buttons">
          <button type="submit">Apply</button>
          <button type="button" onclick={() => (action = null)}>Cancel</button>
        </div>
      </form>
    {/if}

    {#if deleteCandidate}
      <div class="inline-action" role="alert">
        <p>Move <strong>{deleteCandidate.name}</strong> to trash?</p>
        <div class="inline-buttons">
          <button type="button" onclick={confirmDelete}>Move to trash</button>
          <button type="button" onclick={() => (deleteCandidate = null)}>
            Cancel
          </button>
        </div>
      </div>
    {/if}

    <div class="tree-scroll" role="tree" tabindex="0" onkeydown={onTreeKeydown}>
      {#each tree.entries[tree.root] ?? [] as entry (entry.path)}
        {@render treeNode(entry, 0)}
      {:else}
        {#if !tree.loading.includes(tree.root)}
          <p class="empty">This folder is empty.</p>
        {/if}
      {/each}
    </div>
  {:else}
    <p class="empty">Open a folder to browse your Markdown files.</p>
  {/if}
</div>

{#snippet treeNode(entry: DirectoryEntry, depth: number)}
  <div class="tree-node">
    <button
      type="button"
      role="treeitem"
      data-tree-node
      class:selected={selection === entry.path}
      class="tree-entry"
      style:padding-left={`${depth * 0.85 + 0.4}rem`}
      aria-selected={selection === entry.path}
      aria-expanded={entry.kind === 'directory'
        ? tree.expanded.includes(entry.path)
        : undefined}
      onclick={() => toggle(entry)}
    >
      <span class="chevron" aria-hidden="true">
        {entry.kind === 'directory'
          ? tree.expanded.includes(entry.path)
            ? '▾'
            : '▸'
          : ''}
      </span>
      <span class="entry-name">{entry.name}</span>
    </button>
    {#if entry.kind === 'directory' && tree.expanded.includes(entry.path)}
      {#each tree.entries[entry.path] ?? [] as child (child.path)}
        {@render treeNode(child, depth + 1)}
      {/each}
    {/if}
  </div>
{/snippet}

<style>
  .file-tree {
    min-height: 0;
    display: flex;
    flex-direction: column;
    color: var(--text-primary);
    background: transparent;
    border-right: 0;
    font-size: 0.85rem;
  }

  .tree-header,
  .tree-actions {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.4rem;
  }

  .tree-header {
    border-bottom: 1px solid var(--border-subtle);
  }

  .tree-header button,
  .tree-actions button,
  .inline-buttons button {
    padding: 0.25rem 0.4rem;
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-control);
    cursor: pointer;
  }

  .tree-header button:hover,
  .tree-actions button:hover:not(:disabled),
  .inline-buttons button:hover {
    color: var(--text-primary);
    background: var(--state-hover);
  }

  .root-button {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    font-weight: 650;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tree-actions {
    flex-wrap: wrap;
    border-bottom: 1px solid var(--border-subtle);
  }

  .tree-actions button:disabled {
    cursor: default;
    opacity: 0.45;
  }

  .tree-scroll {
    min-height: 0;
    flex: 1;
    overflow: auto;
    scroll-behavior: smooth;
    padding: 0.25rem 0;
    outline: none;
  }

  .tree-entry {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding-top: 0.25rem;
    padding-right: 0.4rem;
    padding-bottom: 0.25rem;
    color: var(--text-primary);
    background: transparent;
    border: 0;
    text-align: left;
    cursor: pointer;
  }

  .tree-entry:hover,
  .tree-entry.selected {
    background: var(--state-hover);
  }

  .tree-entry.selected {
    background: var(--state-active);
    box-shadow: inset 2px 0 0 var(--text-primary);
  }

  .chevron {
    width: 0.8rem;
    flex: none;
    color: var(--text-muted);
  }

  .entry-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .inline-action {
    margin: 0.4rem;
    padding: 0.5rem;
    background: var(--surface-inset);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
  }

  .inline-action label {
    display: grid;
    gap: 0.35rem;
  }

  .inline-action input {
    width: 100%;
    padding: 0.3rem;
    color: var(--text-primary);
    background: var(--surface-workspace);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
  }

  .inline-buttons {
    display: flex;
    gap: 0.35rem;
    margin-top: 0.4rem;
  }

  .inline-error,
  .empty {
    margin: 0.4rem;
    color: var(--text-muted);
    font-size: 0.8rem;
  }

  .inline-error {
    color: var(--error);
  }
</style>
