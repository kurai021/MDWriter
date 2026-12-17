<script lang="ts">
  import { onMount } from 'svelte';
  import CommandPalette from './lib/components/CommandPalette.svelte';
  import DocumentEditor from './lib/components/DocumentEditor.svelte';
  import TabBar from './lib/components/TabBar.svelte';
  import {
    attachKeymap,
    CommandRegistry,
    formatKeybinding,
    type KeyBinding,
  } from './lib/commands';
  import {
    DocumentManager,
    type DocumentId,
    type DocumentManagerSnapshot,
  } from './lib/documents';

  const manager = new DocumentManager();
  manager.createUntitled();

  let snapshot = $state<DocumentManagerSnapshot>(manager.getSnapshot());
  let paletteOpen = $state(false);

  const activeDocument = $derived(
    snapshot.documents.find((document) => document.id === snapshot.activeId),
  );

  const registry = new CommandRegistry();
  const bindings: KeyBinding[] = [
    { command: 'palette.show', key: 'Mod+Shift+P', context: 'window' },
    { command: 'palette.close', key: 'Escape', context: 'palette' },
    { command: 'file.new', key: 'Mod+N', context: 'window' },
    { command: 'tab.close', key: 'Mod+W', context: 'window' },
    { command: 'tabs.next', key: 'Ctrl+Tab', context: 'window' },
    { command: 'tabs.next', key: 'Ctrl+PageDown', context: 'window' },
    { command: 'tabs.previous', key: 'Ctrl+Shift+Tab', context: 'window' },
    { command: 'tabs.previous', key: 'Ctrl+PageUp', context: 'window' },
  ];

  function closeDocument(id: DocumentId): void {
    const document = manager.getDocument(id);
    if (!document) return;

    if (manager.isDirty(id)) {
      const discard = window.confirm(
        `Discard unsaved changes to ${document.name}?`,
      );
      if (!discard) return;
      manager.forceClose(id);
      return;
    }

    manager.close(id);
  }

  function commandDocumentId(args: unknown): DocumentId | null {
    if (typeof args === 'object' && args !== null && 'id' in args) {
      const id = (args as { id: unknown }).id;
      return typeof id === 'string' ? id : null;
    }
    return snapshot.activeId;
  }

  registry.register({
    id: 'palette.show',
    title: 'Show Command Palette',
    category: 'Application',
    handler: () => {
      paletteOpen = true;
    },
  });
  registry.register({
    id: 'palette.close',
    title: 'Close Command Palette',
    category: 'Application',
    contexts: ['palette'],
    showInPalette: false,
    handler: () => {
      paletteOpen = false;
    },
  });
  registry.register({
    id: 'file.new',
    title: 'New Document',
    category: 'File',
    handler: () => {
      manager.createUntitled();
    },
  });
  registry.register({
    id: 'tab.close',
    title: 'Close Document',
    category: 'Tabs',
    handler: (args) => {
      const id = commandDocumentId(args);
      if (id) closeDocument(id);
    },
  });
  registry.register({
    id: 'tabs.next',
    title: 'Next Document',
    category: 'Tabs',
    handler: () => manager.activateNext(),
  });
  registry.register({
    id: 'tabs.previous',
    title: 'Previous Document',
    category: 'Tabs',
    handler: () => manager.activatePrevious(),
  });

  onMount(() => {
    const unsubscribe = manager.subscribe((value) => {
      snapshot = value;
    });
    const detachKeymap = attachKeymap(window, {
      registry,
      bindings,
      getContext: () => (paletteOpen ? 'palette' : 'window'),
      onError: (error, commandId) => {
        console.error(`Command failed: ${commandId}`, error);
      },
    });

    return () => {
      unsubscribe();
      detachKeymap();
    };
  });
</script>

<div class="app-frame">
  <header class="topbar">
    <span class="brand">MDWriter</span>
    <span class="document-title">
      {activeDocument?.name ?? 'No document'}{activeDocument?.dirty ? ' •' : ''}
    </span>
    <button
      type="button"
      class="command-button"
      onclick={() => registry.execute('palette.show')}
    >
      <span>Commands</span>
      <kbd>{formatKeybinding('Mod+Shift+P', 'linux')}</kbd>
    </button>
  </header>

  <TabBar
    documents={snapshot.documents}
    activeId={snapshot.activeId}
    onactivate={(id) => manager.activate(id)}
    onclose={closeDocument}
    onnew={() => registry.execute('file.new')}
  />

  <main class="editor-pane">
    {#if activeDocument}
      <DocumentEditor {manager} documentId={activeDocument.id} />
    {:else}
      <div class="empty-state">
        <p>No open documents</p>
        <button type="button" onclick={() => registry.execute('file.new')}>
          New document
        </button>
      </div>
    {/if}
  </main>

  <footer class="statusbar" role="status">
    <span>{activeDocument?.dirty ? 'Unsaved changes' : 'Saved'}</span>
    <span>Markdown</span>
  </footer>
</div>

{#if paletteOpen}
  <CommandPalette {registry} {bindings} />
{/if}

<style>
  .app-frame {
    height: 100vh;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
    overflow: hidden;
  }

  .topbar {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.55rem 0.8rem;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
  }

  .brand {
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .document-title {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    color: var(--muted);
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .command-button {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.3rem 0.45rem;
    color: var(--muted);
    background: transparent;
    border: 1px solid var(--border);
    border-radius: 0.35rem;
    cursor: pointer;
  }

  .command-button:hover {
    color: var(--text);
    background: var(--selection);
  }

  kbd {
    font-family: inherit;
    font-size: 0.75rem;
  }

  .editor-pane {
    min-height: 0;
    overflow: hidden;
  }

  .empty-state {
    height: 100%;
    display: grid;
    place-content: center;
    gap: 1rem;
    color: var(--muted);
  }

  .empty-state button {
    padding: 0.5rem 0.8rem;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 0.4rem;
    cursor: pointer;
  }

  .statusbar {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.3rem 0.7rem;
    color: var(--muted);
    background: var(--surface);
    border-top: 1px solid var(--border);
    font-size: 0.75rem;
  }
</style>
