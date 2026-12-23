<script lang="ts">
  import { tick } from 'svelte';
  import type { ThemeTransitionPreference } from '../preferences';
  interface Props {
    value: ThemeTransitionPreference;
    onchange: (transition: ThemeTransitionPreference) => void;
  }
  let { value, onchange }: Props = $props();
  let open = $state(false);
  let root = $state<HTMLDivElement>();
  let trigger = $state<HTMLButtonElement>();
  let menu = $state<HTMLDivElement>();
  let menuPosition = $state('');
  const options: {
    value: ThemeTransitionPreference;
    label: string;
    detail: string;
  }[] = [
    { value: 'simple', label: 'Simple', detail: 'No animation' },
    { value: 'soft', label: 'Soft', detail: 'Gentle color transition' },
    {
      value: 'crossfade',
      label: 'Crossfade',
      detail: 'Dissolve between views',
    },
    {
      value: 'circular',
      label: 'Circular',
      detail: 'Expand from the theme selector',
    },
    {
      value: 'circular-top-right',
      label: 'Circular · Corner',
      detail: 'Expand from the upper-right corner',
    },
    {
      value: 'layered',
      label: 'Layered',
      detail: 'Surfaces transition in sequence',
    },
  ];
  const selected = $derived(
    options.find((option) => option.value === value) ?? options[0],
  );
  async function openMenu(): Promise<void> {
    open = true;
    await tick();
    const bounds = trigger?.getBoundingClientRect();
    if (bounds) {
      const top = bounds.bottom + 7;
      const right = Math.max(8, window.innerWidth - bounds.right);
      const maxHeight = Math.max(120, window.innerHeight - top - 12);
      menuPosition = `top: ${top}px; right: ${right}px; max-height: ${maxHeight}px;`;
    }
    menu?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
  }
  async function closeMenu(restoreFocus = false): Promise<void> {
    open = false;
    if (restoreFocus) {
      await tick();
      trigger?.focus();
    }
  }
  function toggleMenu(): void {
    if (open) void closeMenu();
    else void openMenu();
  }
  function choose(next: ThemeTransitionPreference): void {
    onchange(next);
    void closeMenu(true);
  }
  function onMenuKeydown(event: KeyboardEvent): void {
    if (!open) return;
    const buttons = [
      ...(menu?.querySelectorAll<HTMLButtonElement>(
        '[data-transition-option]',
      ) ?? []),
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
    )
      open = false;
  }
</script>

<svelte:window onpointerdown={onWindowPointerDown} />
<div class="transition-picker" bind:this={root}>
  <button
    bind:this={trigger}
    type="button"
    class="transition-trigger"
    aria-label={`Theme transition: ${selected.label}`}
    aria-haspopup="menu"
    aria-expanded={open}
    title="Choose theme transition"
    onclick={toggleMenu}
    onkeydown={onMenuKeydown}
  >
    <span>{selected.label}</span>
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="m2.5 4.5 3.5 3 3.5-3" />
    </svg>
  </button>
  {#if open}
    <div
      bind:this={menu}
      class="transition-menu"
      style={menuPosition}
      role="menu"
      aria-label="Theme transition"
      onkeydown={onMenuKeydown}
    >
      {#each options as option (option.value)}
        <button
          type="button"
          role="menuitemradio"
          aria-checked={value === option.value}
          data-transition-option
          class="transition-option"
          onclick={() => choose(option.value)}
        >
          <span class="transition-check" aria-hidden="true">
            {#if value === option.value}<svg viewBox="0 0 16 16">
                <path d="m3 8 3.2 3.2L13 4.5" />
              </svg>{/if}
          </span>
          <span class="transition-copy">
            <span class="transition-label">{option.label}</span><span
              class="transition-detail"
            >
              {option.detail}
            </span>
          </span>
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .transition-picker {
    position: relative;
    flex: none;
    z-index: 20;
  }
  .transition-trigger {
    display: inline-flex;
    min-width: 13.5rem;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
    padding: 0.34rem 0.55rem 0.34rem 0.7rem;
    color: var(--text-secondary);
    background: var(--surface-floating);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    box-shadow: inset 0 1px 0 var(--glass-highlight);
    -webkit-backdrop-filter: blur(12px) saturate(110%);
    backdrop-filter: blur(12px) saturate(110%);
    font: inherit;
    cursor: pointer;
    transition:
      color 120ms ease,
      border-color 120ms ease,
      background 120ms ease;
  }
  .transition-trigger:hover,
  .transition-trigger[aria-expanded='true'] {
    color: var(--text-primary);
    background: var(--state-hover);
    border-color: var(--border-strong);
  }
  .transition-trigger svg {
    width: 0.72rem;
    height: 0.72rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.35;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.72;
  }
  .transition-menu {
    position: fixed;
    z-index: 1000;
    width: 16rem;
    max-height: 19rem;
    overflow-y: auto;
    padding: 0.32rem;
    color: var(--text-primary);
    background: var(--surface-floating);
    border: 1px solid var(--border-strong);
    border-radius: 0.72rem;
    box-shadow: var(--shadow-floating);
    -webkit-backdrop-filter: blur(18px) saturate(115%);
    backdrop-filter: blur(18px) saturate(115%);
  }
  .transition-option {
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
  .transition-option:hover,
  .transition-option:focus-visible,
  .transition-option[aria-checked='true'] {
    color: var(--text-primary);
    background: var(--state-hover);
  }
  .transition-option[aria-checked='true'] {
    border-color: var(--border-subtle);
  }
  .transition-check {
    width: 1rem;
    height: 1rem;
    flex: none;
    display: grid;
    place-items: center;
    color: var(--text-primary);
  }
  .transition-check svg {
    width: 0.9rem;
    height: 0.9rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .transition-copy {
    min-width: 0;
    flex: 1;
    display: grid;
    gap: 0.08rem;
  }
  .transition-label {
    color: inherit;
    font-size: 0.84rem;
    line-height: 1.2;
  }
  .transition-detail {
    color: var(--text-muted);
    font-size: 0.68rem;
    line-height: 1.25;
  }
  html[data-theme='light'] .transition-trigger {
    color: #67583f;
    background: rgb(248 240 224 / 76%);
    border-color: rgb(111 83 49 / 16%);
    box-shadow:
      inset 0 1px 0 rgb(255 252 239 / 76%),
      0 1px 3px rgb(93 67 36 / 5%);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
  }
  html[data-theme='light'] .transition-trigger:hover,
  html[data-theme='light'] .transition-trigger[aria-expanded='true'] {
    color: #392f22;
    background: rgb(250 244 231 / 82%);
    border-color: rgb(111 83 49 / 25%);
  }
  html[data-theme='light'] .transition-menu {
    background: rgb(245 235 216 / 96%);
    border-color: rgb(112 83 48 / 22%);
    box-shadow:
      0 14px 34px rgb(83 60 32 / 16%),
      inset 0 1px 0 rgb(255 252 239 / 78%);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
  }
  html[data-theme='light'] .transition-option:hover,
  html[data-theme='light'] .transition-option:focus-visible,
  html[data-theme='light'] .transition-option[aria-checked='true'] {
    background: rgb(126 95 58 / 8%);
    border-color: rgb(112 83 48 / 11%);
  }
  @media (prefers-reduced-motion: reduce) {
    .transition-trigger {
      transition: none;
    }
  }
</style>
