<script lang="ts">
  import { onMount } from 'svelte';
  import type { CommandRegistry } from '../commands/CommandRegistry';
  import {
    formatKeybinding,
    type KeyBinding,
    type TargetOS,
  } from '../commands/keymap';

  interface Props {
    registry: CommandRegistry;
    bindings: readonly KeyBinding[];
    targetOS?: TargetOS;
    onclose: () => void;
  }

  let { registry, bindings, targetOS = 'linux', onclose }: Props = $props();
  let dialog: HTMLDialogElement;

  const commands = $derived(
    registry
      .list()
      .filter((command) => command.showInPalette !== false)
      .sort((left, right) => {
        const category = (left.category ?? '').localeCompare(
          right.category ?? '',
        );
        return category || left.title.localeCompare(right.title);
      }),
  );

  onMount(() => {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  });

  function shortcut(commandId: string): string {
    const binding = bindings.find(
      (candidate) => candidate.command === commandId,
    );
    return binding ? formatKeybinding(binding.key, targetOS) : '';
  }
</script>

<dialog
  bind:this={dialog}
  class="help-dialog"
  aria-labelledby="help-title"
  oncancel={(event) => {
    event.preventDefault();
    onclose();
  }}
>
  <header>
    <h2 id="help-title">Markdown and shortcuts</h2>
    <button type="button" aria-label="Close help" onclick={onclose}>×</button>
  </header>

  <div class="help-content">
    <section>
      <h3>Markdown basics</h3>
      <table>
        <tbody>
          <tr><th>Bold</th><td><code>**text**</code></td></tr>
          <tr><th>Italic</th><td><code>*text*</code></td></tr>
          <tr><th>Link</th><td><code>[title](https://)</code></td></tr>
          <tr><th>Code</th><td><code>`code`</code></td></tr>
          <tr><th>Heading</th><td><code># Heading</code></td></tr>
          <tr>
            <th>List</th><td><code>- item</code> / <code>1. item</code></td>
          </tr>
          <tr><th>Task</th><td><code>- [ ] task</code></td></tr>
          <tr>
            <th>Math</th><td>
              <code>$formula$</code> / <code>$$formula$$</code>
            </td>
          </tr>
          <tr><th>Mermaid</th><td><code>```mermaid</code></td></tr>
        </tbody>
      </table>
    </section>

    <section>
      <h3>Commands</h3>
      <table>
        <tbody>
          {#each commands as command (command.id)}
            <tr>
              <th>
                {#if command.category}
                  <span class="category">{command.category}:</span>
                {/if}
                {command.title}
              </th>
              <td><kbd>{shortcut(command.id)}</kbd></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  </div>
</dialog>

<style>
  .help-dialog {
    width: min(52rem, calc(100vw - 2rem));
    max-height: min(42rem, calc(100vh - 4rem));
    padding: 0;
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

  .help-dialog::backdrop {
    background: var(--scrim);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.8rem 1rem;
    border-bottom: 1px solid var(--border-subtle);
    box-shadow: inset 0 1px 0 var(--glass-highlight);
  }

  h2 {
    margin: 0;
    font-size: 1rem;
  }

  header button {
    color: var(--text-secondary);
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  header button:hover {
    color: var(--text-primary);
  }

  .help-content {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    gap: 1rem;
    max-height: calc(42rem - 4rem);
    padding: 1rem;
    overflow: auto;
  }

  h3 {
    margin: 0 0 0.6rem;
    font-size: 0.85rem;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8rem;
  }

  th,
  td {
    padding: 0.3rem 0.25rem;
    border-bottom: 1px solid var(--border-subtle);
    text-align: left;
    vertical-align: top;
  }

  th {
    font-weight: 500;
  }

  .category {
    color: var(--text-muted);
  }

  code,
  kbd {
    font-family: var(--font-editor);
    font-size: 0.75rem;
  }

  @media (max-width: 700px) {
    .help-content {
      grid-template-columns: 1fr;
    }
  }
</style>
