<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type {
    CommandDefinition,
    CommandRegistry,
  } from '../commands/CommandRegistry';
  import {
    formatKeybinding,
    type KeyBinding,
    type TargetOS,
  } from '../commands/keymap';
  import { scrollListIndexIntoContainer } from './scrollContainer';

  interface Props {
    registry: CommandRegistry;
    bindings: readonly KeyBinding[];
    targetOS?: TargetOS;
  }

  let { registry, bindings, targetOS = 'linux' }: Props = $props();

  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let results = $state<HTMLUListElement>();
  let query = $state('');
  let selectedIndex = $state(0);
  let errorMessage = $state('');

  const visibleCommands = $derived(
    registry
      .list()
      .filter((command) => command.showInPalette !== false)
      .filter((command) => {
        const haystack =
          `${command.title} ${command.category ?? ''}`.toLowerCase();
        return haystack.includes(query.trim().toLowerCase());
      }),
  );

  onMount(() => {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    input.focus();
  });

  $effect(() => {
    const index = selectedIndex;
    const count = visibleCommands.length;
    if (count === 0) return;
    void tick().then(() => {
      if (index === selectedIndex) {
        scrollListIndexIntoContainer(results, index);
      }
    });
  });

  function shortcutFor(command: CommandDefinition): string {
    const binding = bindings.find(
      (candidate) => candidate.command === command.id,
    );
    return binding ? formatKeybinding(binding.key, targetOS) : '';
  }

  async function execute(
    command: CommandDefinition | undefined,
  ): Promise<void> {
    if (!command) return;
    errorMessage = '';

    try {
      await registry.execute(command.id);
      if (command.id !== 'palette.close') {
        await registry.execute('palette.close');
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
    }
  }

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
      if (visibleCommands.length > 0) {
        selectedIndex = (selectedIndex + 1) % visibleCommands.length;
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (visibleCommands.length > 0) {
        selectedIndex =
          (selectedIndex - 1 + visibleCommands.length) % visibleCommands.length;
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      void execute(visibleCommands[selectedIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      void registry.execute('palette.close');
    }
  }
</script>

<dialog
  bind:this={dialog}
  class="command-palette"
  aria-label="Command palette"
  oncancel={(event) => {
    event.preventDefault();
    void registry.execute('palette.close');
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
      aria-controls="command-results"
      aria-activedescendant={visibleCommands[selectedIndex]
        ? `command-option-${selectedIndex}`
        : undefined}
      aria-label="Search commands"
      placeholder="Type a command…"
      autocomplete="off"
      spellcheck="false"
    />
    <kbd>Esc</kbd>
  </div>

  {#if errorMessage}
    <p class="error" role="alert">{errorMessage}</p>
  {/if}

  <ul
    id="command-results"
    class="results"
    aria-label="Commands"
    bind:this={results}
  >
    {#each visibleCommands as command, index (command.id)}
      <li>
        <button
          id={`command-option-${index}`}
          data-list-index={index}
          type="button"
          class:selected={index === selectedIndex}
          tabindex="-1"
          onmouseenter={() => (selectedIndex = index)}
          onclick={() => void execute(command)}
        >
          <span class="command-title">
            {#if command.category}
              <span class="category">{command.category}:</span>
            {/if}
            {command.title}
          </span>
          {#if shortcutFor(command)}
            <kbd>{shortcutFor(command)}</kbd>
          {/if}
        </button>
      </li>
    {:else}
      <li class="empty">No matching commands</li>
    {/each}
  </ul>
</dialog>

<style>
  .command-palette {
    width: min(40rem, calc(100vw - 2rem));
    max-height: min(30rem, calc(100vh - 4rem));
    margin: 12vh auto auto;
    padding: 0;
    overflow: hidden;
    color: var(--text-primary);
    background: var(--surface-floating);
    background-clip: padding-box;
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-floating);
    box-shadow: var(--shadow-palette);
    -webkit-backdrop-filter: blur(var(--blur-floating)) saturate(135%);
    backdrop-filter: blur(var(--blur-floating)) saturate(135%);
  }

  .command-palette::backdrop {
    background: var(--scrim);
    -webkit-backdrop-filter: blur(var(--blur-floating)) saturate(135%);
    backdrop-filter: blur(var(--blur-floating)) saturate(135%);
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
    max-height: 22rem;
    margin: 0;
    padding: 0.35rem;
    overflow-y: auto;
    scroll-behavior: smooth;
    list-style: none;
  }

  .results button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.65rem 0.75rem;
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

  .command-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .category {
    color: var(--text-muted);
  }

  kbd {
    flex: none;
    color: var(--text-muted);
    font-family: inherit;
    font-size: 0.75rem;
  }

  .empty,
  .error {
    margin: 0;
    padding: 0.85rem 1rem;
    color: var(--text-secondary);
  }

  .error {
    color: var(--error);
  }
</style>
