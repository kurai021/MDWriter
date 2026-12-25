<script lang="ts">
  import { tick } from 'svelte';

  interface Props {
    value: 'en' | 'es';
    disabled?: boolean;
    onchange: (language: 'en' | 'es') => void;
  }

  let { value, disabled = false, onchange }: Props = $props();
  let open = $state(false);
  let root = $state<HTMLDivElement>();
  let trigger = $state<HTMLButtonElement>();
  let menu = $state<HTMLDivElement>();
  let menuPosition = $state('');

  const options = [
    { value: 'es' as const, label: 'Español' },
    { value: 'en' as const, label: 'English (UK)' },
  ];
  const selected = $derived(
    options.find((option) => option.value === value) ?? options[0],
  );

  async function openMenu(): Promise<void> {
    if (disabled) return;
    open = true;
    await tick();
    const bounds = trigger?.getBoundingClientRect();
    if (bounds) {
      const estimatedHeight = 2 * 42 + 8;
      const below = window.innerHeight - bounds.bottom;
      const top =
        below < estimatedHeight + 12
          ? Math.max(8, bounds.top - estimatedHeight - 7)
          : bounds.bottom + 7;
      const right = Math.max(8, window.innerWidth - bounds.right);
      menuPosition = `top: ${top}px; right: ${right}px;`;
    }
    menu?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  }

  async function closeMenu(restoreFocus = false): Promise<void> {
    open = false;
    if (restoreFocus) {
      await tick();
      trigger?.focus();
    }
  }

  function choose(next: 'en' | 'es'): void {
    onchange(next);
    void closeMenu(true);
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        void openMenu();
      }
      return;
    }
    const buttons = [
      ...(menu?.querySelectorAll<HTMLButtonElement>('[data-language-option]') ??
        []),
    ];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      void closeMenu(true);
      return;
    }
    let next: number | null = null;
    if (event.key === 'ArrowDown')
      next = (index + 1 + buttons.length) % buttons.length;
    else if (event.key === 'ArrowUp')
      next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    if (next !== null) {
      event.preventDefault();
      buttons[next]?.focus();
    }
  }

  function onWindowPointerDown(event: PointerEvent): void {
    if (
      open &&
      root &&
      event.target instanceof Node &&
      !root.contains(event.target)
    ) {
      open = false;
    }
  }
</script>

<svelte:window onpointerdown={onWindowPointerDown} />
<div class="language-picker" bind:this={root}>
  <button
    bind:this={trigger}
    type="button"
    class="language-trigger"
    {disabled}
    aria-label={`Spellcheck language: ${selected.label}`}
    aria-haspopup="listbox"
    aria-expanded={open}
    onclick={() => (open ? void closeMenu() : void openMenu())}
    onkeydown={onKeydown}
  >
    <span>{selected.label}</span>
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="m2.5 4.5 3.5 3 3.5-3" />
    </svg>
  </button>
  {#if open}
    <div
      bind:this={menu}
      class="language-menu"
      style={menuPosition}
      role="listbox"
      aria-label="Spellcheck language"
      onkeydown={onKeydown}
    >
      {#each options as option (option.value)}
        <button
          type="button"
          role="option"
          aria-selected={value === option.value}
          data-language-option
          class="language-option"
          onclick={() => choose(option.value)}
        >
          <span class="language-check" aria-hidden="true">
            {#if value === option.value}<svg viewBox="0 0 16 16">
                <path d="m3 8 3.2 3.2L13 4.5" />
              </svg>{/if}
          </span>
          <span>{option.label}</span>
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .language-picker {
    position: relative;
    flex: none;
  }
  .language-trigger {
    width: 10rem;
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
    padding: 0.42rem 0.55rem 0.42rem 0.7rem;
    color: var(--text-primary);
    background: var(--surface-inset);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    font: inherit;
    font-size: 0.78rem;
    cursor: pointer;
    transition:
      color 120ms ease,
      border-color 120ms ease,
      background 120ms ease;
  }
  .language-trigger:hover:not(:disabled),
  .language-trigger[aria-expanded='true'] {
    background: var(--state-hover);
    border-color: var(--border-strong);
  }
  .language-trigger:focus-visible,
  .language-option:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }
  .language-trigger:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }
  .language-trigger svg {
    width: 0.72rem;
    height: 0.72rem;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.35;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.72;
  }
  .language-menu {
    position: fixed;
    z-index: 1000;
    width: 10rem;
    padding: 0.28rem;
    color: var(--text-primary);
    background: var(--surface-floating);
    border: 1px solid var(--border-strong);
    border-radius: 0.72rem;
    box-shadow: var(--shadow-floating);
  }
  .language-option {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.55rem 0.5rem;
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 0.42rem;
    text-align: left;
    font: inherit;
    font-size: 0.78rem;
    cursor: pointer;
  }
  .language-option:hover,
  .language-option:focus-visible,
  .language-option[aria-selected='true'] {
    color: var(--text-primary);
    background: var(--state-hover);
  }
  .language-option[aria-selected='true'] {
    border-color: var(--border-subtle);
  }
  html[data-theme='light'] .language-menu {
    background: rgb(245 235 216 / 96%);
    border-color: rgb(112 83 48 / 22%);
    box-shadow:
      0 14px 34px rgb(83 60 32 / 16%),
      inset 0 1px 0 rgb(255 252 239 / 78%);
  }
  html[data-theme='light'] .language-option:hover,
  html[data-theme='light'] .language-option:focus-visible,
  html[data-theme='light'] .language-option[aria-selected='true'] {
    background: rgb(126 95 58 / 8%);
    border-color: rgb(112 83 48 / 11%);
  }
  .language-check {
    width: 1rem;
    height: 1rem;
    flex: none;
    display: grid;
    place-items: center;
  }
  .language-check svg {
    width: 0.9rem;
    height: 0.9rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  @media (prefers-reduced-motion: reduce) {
    .language-trigger {
      transition: none;
    }
  }
</style>
