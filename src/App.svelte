<script lang="ts">
  import { onMount } from 'svelte';
  import CommandPalette from './lib/components/CommandPalette.svelte';
  import {
    attachKeymap,
    CommandRegistry,
    formatKeybinding,
    type KeyBinding,
  } from './lib/commands';

  let paletteOpen = $state(false);
  let ready = $state(true);

  const registry = new CommandRegistry();
  const bindings: KeyBinding[] = [
    { command: 'palette.show', key: 'Mod+Shift+P', context: 'window' },
    { command: 'palette.close', key: 'Escape', context: 'palette' },
  ];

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

  onMount(() =>
    attachKeymap(window, {
      registry,
      bindings,
      getContext: () => (paletteOpen ? 'palette' : 'window'),
      onError: (error, commandId) => {
        console.error(`Command failed: ${commandId}`, error);
      },
    }),
  );
</script>

<main class="shell">
  <section class="welcome" aria-labelledby="product-name">
    <p class="eyebrow">Source-first Markdown</p>
    <h1 id="product-name">MDWriter</h1>
    <p class="summary">A local, keyboard-first writing environment.</p>
    <button
      type="button"
      class="command-button"
      onclick={() => registry.execute('palette.show')}
    >
      <span>Open command palette</span>
      <kbd>{formatKeybinding('Mod+Shift+P', 'linux')}</kbd>
    </button>
    <p class:ready class="status" role="status">
      {ready ? 'Application shell ready' : 'Starting…'}
    </p>
  </section>
</main>

{#if paletteOpen}
  <CommandPalette {registry} {bindings} />
{/if}

<style>
  .shell {
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 2rem;
  }

  .welcome {
    width: min(34rem, 100%);
  }

  .eyebrow {
    margin: 0 0 0.5rem;
    color: var(--muted);
    font-size: 0.75rem;
    font-weight: 650;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    font-size: clamp(2.5rem, 8vw, 4.5rem);
    font-weight: 650;
    letter-spacing: -0.055em;
    line-height: 1;
  }

  .summary {
    margin: 1rem 0 0;
    color: var(--muted);
    font-size: 1.05rem;
  }

  .command-button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 2rem;
    padding: 0.8rem 0.9rem;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    cursor: pointer;
  }

  .command-button:hover {
    background: var(--selection);
  }

  kbd {
    color: var(--muted);
    font-family: inherit;
    font-size: 0.75rem;
  }

  .status {
    margin: 2rem 0 0;
    font-size: 0.85rem;
  }

  .status.ready {
    color: var(--accent);
  }
</style>
