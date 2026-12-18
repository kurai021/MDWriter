<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    documentName: string;
    errorMessage?: string;
    oncancel: () => void;
    ondiscard: () => void;
    onsave: () => Promise<void>;
  }

  let {
    documentName,
    errorMessage = '',
    oncancel,
    ondiscard,
    onsave,
  }: Props = $props();
  let dialog: HTMLDialogElement;
  let cancelButton: HTMLButtonElement;
  let saving = $state(false);

  onMount(() => {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    cancelButton.focus();
  });

  async function save(): Promise<void> {
    saving = true;
    try {
      await onsave();
    } finally {
      saving = false;
    }
  }
</script>

<dialog
  bind:this={dialog}
  class="close-dialog"
  aria-labelledby="close-dialog-title"
  oncancel={(event) => {
    event.preventDefault();
    oncancel();
  }}
>
  <h2 id="close-dialog-title">Unsaved changes</h2>
  <p>
    Save changes to <strong>{documentName}</strong> before closing?
  </p>
  {#if errorMessage}
    <p class="error" role="alert">{errorMessage}</p>
  {/if}
  <div class="actions">
    <button type="button" class="save" disabled={saving} onclick={save}>
      {saving ? 'Saving…' : 'Save'}
    </button>
    <button type="button" class="discard" disabled={saving} onclick={ondiscard}>
      Discard
    </button>
    <button
      type="button"
      bind:this={cancelButton}
      disabled={saving}
      onclick={oncancel}
    >
      Cancel
    </button>
  </div>
</dialog>

<style>
  .close-dialog {
    width: min(28rem, calc(100vw - 2rem));
    padding: 1.25rem;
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

  .close-dialog::backdrop {
    background: var(--scrim);
  }

  h2 {
    margin: 0 0 0.75rem;
    font-size: 1.1rem;
  }

  p {
    margin: 0 0 1rem;
    color: var(--text-secondary);
    line-height: 1.5;
  }

  .error {
    color: var(--error);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
  }

  .actions button {
    padding: 0.45rem 0.75rem;
    color: var(--text-primary);
    background: transparent;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    cursor: pointer;
    transition:
      background 120ms ease,
      border-color 120ms ease;
  }

  .actions button:hover:not(:disabled) {
    background: var(--state-hover);
    border-color: var(--border-strong);
  }

  .actions .save {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .actions .discard {
    color: var(--error);
  }

  .actions button:disabled {
    cursor: wait;
    opacity: 0.6;
  }
</style>
