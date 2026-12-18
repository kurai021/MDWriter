<script lang="ts">
  import { onMount } from 'svelte';
  import type { EditorView } from '@codemirror/view';
  import type { DocumentId, DocumentManager } from '../documents';
  import { DocumentEditorController } from '../editor/DocumentEditorController';

  interface Props {
    manager: DocumentManager;
    documentId: DocumentId;
    oneditorview?: (view: EditorView | null) => void;
  }

  let { manager, documentId, oneditorview }: Props = $props();
  let host: HTMLDivElement;
  let controller: DocumentEditorController | undefined;

  function activate(id: DocumentId): void {
    if (!controller) return;
    const document = manager.getDocument(id);
    if (!document) return;
    controller.setDocument(
      id,
      manager.getEditorState(id),
      document.scrollTop,
      document.scrollLeft,
    );
  }

  onMount(() => {
    controller = new DocumentEditorController(host, {
      onScrollChange: (id, scrollTop, scrollLeft) =>
        manager.setScroll(id, scrollTop, scrollLeft),
    });
    oneditorview?.(controller.editorView);
    activate(documentId);

    return () => {
      oneditorview?.(null);
      controller?.destroy();
    };
  });

  $effect(() => {
    const id = documentId;
    activate(id);
  });
</script>

<div class="editor-host" bind:this={host}></div>

<style>
  .editor-host {
    height: 100%;
    min-height: 0;
  }

  .editor-host :global(.cm-editor) {
    height: 100%;
    color: var(--text-primary);
    background: var(--surface-workspace);
  }

  .editor-host :global(.cm-scroller) {
    overflow: auto;
    font-family: var(--font-editor);
    font-size: var(--editor-font-size, 16px);
    line-height: 1.7;
  }

  .editor-host :global(.cm-focus-dimmed) {
    opacity: 0.38;
    transition: opacity 120ms ease;
  }

  .editor-host :global(.cm-cursor) {
    border-left-color: var(--text-primary);
  }

  .editor-host :global(.cm-activeLine),
  .editor-host :global(.cm-activeLineGutter) {
    background: var(--active-line);
  }

  .editor-host :global(.cm-selectionBackground),
  .editor-host :global(.cm-content ::selection) {
    background: var(--selection);
  }

  .editor-host :global(.cm-content) {
    max-width: 82ch;
    margin: 0 auto;
    padding: 2rem 2rem 50vh;
    caret-color: var(--text-primary);
  }

  .editor-host :global(.cm-gutters) {
    color: var(--text-muted);
    background: var(--surface-workspace);
    border-right-color: var(--border-subtle);
  }
</style>
