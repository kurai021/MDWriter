<script lang="ts">
  import { tick } from 'svelte';
  import type { ThemePreference } from '../preferences';

  interface Props {
    value: ThemePreference;
    onchange: (theme: ThemePreference) => void;
  }

  let { value, onchange }: Props = $props();

  let open = $state(false);
  let root = $state<HTMLDivElement>();
  let trigger = $state<HTMLButtonElement>();
  let menu = $state<HTMLDivElement>();

  const options: { value: ThemePreference; label: string; detail: string }[] = [
    { value: 'system', label: 'System', detail: 'Follow desktop appearance' },
    { value: 'light', label: 'Light', detail: 'Washi paper' },
    { value: 'dark', label: 'Dark', detail: 'Graphite' },
  ];

  const selectedLabel = $derived(
    options.find((option) => option.value === value)?.label ?? 'System',
  );

  async function openMenu(): Promise<void> {
    open = true;
    await tick();
    menu
      ?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
      ?.focus();
  }

  async function closeMenu(restoreFocus = false): Promise<void> {
    open = false;
    if (restoreFocus) {
      await tick();
      trigger?.focus();
    }
  }

  function toggleMenu(): void {
    if (open) {
      void closeMenu();
    } else {
      void openMenu();
    }
  }

  function chooseTheme(theme: ThemePreference): void {
    onchange(theme);
    void closeMenu(true);
  }

  function onMenuKeydown(event: KeyboardEvent): void {
    if (!open) return;

    const buttons = [
      ...(menu?.querySelectorAll<HTMLButtonElement>('[data-theme-option]') ?? []),
    ];
    const currentIndex = buttons.indexOf(
      document.activeElement as HTMLButtonElement,
    );

    if (event.key === 'Escape') {
      event.preventDefault();
      void closeMenu(true);
      return;
    }

    if (buttons.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1 + buttons.length) % buttons.length;
    } else if (event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = buttons.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      buttons[nextIndex]?.focus();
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

<div class="theme-picker" bind:this={root}>
  <button
    bind:this={trigger}
    type="button"
    class="theme-trigger"
    aria-label={`Theme: ${selectedLabel}`}
    aria-haspopup="menu"
    aria-expanded={open}
    title="Choose application theme"
    onclick={toggleMenu}
    onkeydown={onMenuKeydown}
  >
    <span>{selectedLabel}</span>
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="m2.5 4.5 3.5 3 3.5-3" />
    </svg>
  </button>

  {#if open}
    <div
      bind:this={menu}
      class="theme-menu"
      role="menu"
      aria-label="Application theme"
      onkeydown={onMenuKeydown}
    >
      {#each options as option (option.value)}
        <button
          type="button"
          role="menuitemradio"
          aria-checked={value === option.value}
          data-theme-option
          class="theme-option"
          onclick={() => chooseTheme(option.value)}
        >
          <span class="option-check" aria-hidden="true">
            {#if value === option.value}
              <svg viewBox="0 0 16 16">
                <path d="m3 8 3.2 3.2L13 4.5" />
              </svg>
            {/if}
          </span>
          <span class="option-copy">
            <span class="option-label">{option.label}</span>
            <span class="option-detail">{option.detail}</span>
          </span>
          {#if option.value === 'system'}
            <span class="option-hint">AUTO</span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .theme-picker {
    position: relative;
    flex: none;
    z-index: 30;
  }

  .theme-trigger {
    display: inline-flex;
    min-width: 6.6rem;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
    padding: 0.34rem 0.55rem 0.34rem 0.7rem;
    color: var(--text-secondary);
    background: var(--surface-floating);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    box-shadow: inset 0 1px 0 var(--glass-highlight);
    font: inherit;
    cursor: pointer;
    transition:
      color 120ms ease,
      border-color 120ms ease,
      background 120ms ease;
  }

  .theme-trigger:hover,
  .theme-trigger[aria-expanded='true'] {
    color: var(--text-primary);
    background: var(--state-hover);
    border-color: var(--border-strong);
  }

  .theme-trigger svg {
    width: 0.72rem;
    height: 0.72rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.35;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.72;
  }

  .theme-menu {
    position: absolute;
    top: calc(100% + 0.45rem);
    right: 0;
    z-index: 100;
    width: 13.5rem;
    padding: 0.32rem;
    color: var(--text-primary);
    background: var(--surface-floating);
    border: 1px solid var(--border-strong);
    border-radius: 0.72rem;
    box-shadow: var(--shadow-floating);
    -webkit-backdrop-filter: blur(18px) saturate(115%);
    backdrop-filter: blur(18px) saturate(115%);
  }

  .theme-option {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.48rem 0.5rem;
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 0.42rem;
    text-align: left;
    font: inherit;
    cursor: pointer;
  }

  .theme-option:hover,
  .theme-option:focus-visible,
  .theme-option[aria-checked='true'] {
    color: var(--text-primary);
    background: var(--state-hover);
  }

  .theme-option[aria-checked='true'] {
    border-color: var(--border-subtle);
  }

  .option-check {
    width: 1rem;
    height: 1rem;
    flex: none;
    display: grid;
    place-items: center;
    color: var(--text-primary);
  }

  .option-check svg {
    width: 0.9rem;
    height: 0.9rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .option-copy {
    min-width: 0;
    flex: 1;
    display: grid;
    gap: 0.08rem;
  }

  .option-label {
    color: inherit;
    font-size: 0.84rem;
    line-height: 1.2;
  }

  .option-detail {
    color: var(--text-muted);
    font-size: 0.68rem;
    line-height: 1.25;
  }

  .option-hint {
    color: var(--text-muted);
    font-size: 0.58rem;
    font-weight: 650;
    letter-spacing: 0.08em;
  }

  html[data-theme='light'] .theme-trigger {
    color: #67583f;
    background: rgb(248 240 224 / 76%);
    border-color: rgb(111 83 49 / 16%);
    box-shadow:
      inset 0 1px 0 rgb(255 252 239 / 76%),
      0 1px 3px rgb(93 67 36 / 5%);
  }

  html[data-theme='light'] .theme-trigger:hover,
  html[data-theme='light'] .theme-trigger[aria-expanded='true'] {
    color: #392f22;
    background: rgb(250 244 231 / 94%);
    border-color: rgb(111 83 49 / 25%);
  }

  html[data-theme='light'] .theme-menu {
    background: rgb(245 235 216 / 96%);
    border-color: rgb(112 83 48 / 22%);
    box-shadow:
      0 14px 34px rgb(83 60 32 / 16%),
      inset 0 1px 0 rgb(255 252 239 / 78%);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
  }

  html[data-theme='light'] .theme-option:hover,
  html[data-theme='light'] .theme-option:focus-visible,
  html[data-theme='light'] .theme-option[aria-checked='true'] {
    background: rgb(126 95 58 / 8%);
    border-color: rgb(112 83 48 / 11%);
  }

  @media (prefers-reduced-motion: reduce) {
    .theme-trigger {
      transition: none;
    }
  }
</style>
