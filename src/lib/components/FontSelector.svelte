<script lang="ts">
  import type { TypographyFontOption } from '../preferences';

  interface Props {
    label: string;
    kind: 'editor' | 'preview';
    value: string;
    options: readonly TypographyFontOption[];
    sample: string;
    onchange: (value: string) => void;
  }

  let { label, kind, value, options, sample, onchange }: Props = $props();
</script>

<section class="font-comparison" aria-label={label}>
  <h3>{label}</h3>
  <div class="font-options" role="group" aria-label={label + ' font choices'}>
    {#each options as option (option.value)}
      <button
        type="button"
        class="font-option"
        class:selected={value === option.value}
        aria-pressed={value === option.value}
        onclick={() => onchange(option.value)}
      >
        <span class="font-option-name">{option.label}</span>
        <span
          class="font-option-sample"
          style:font-family={option.family}
          style:font-variation-settings={option.variationSettings ?? 'normal'}
        >
          {#if kind === 'editor'}
            <span class="editor-glyphs">Aa 0O · ñ</span>
            <span>{sample}</span>
          {:else}
            <span class="preview-glyphs">Una página en blanco</span>
            <span>también es pensar.</span>
          {/if}
        </span>
        {#if value === option.value}<span
            class="font-selected-mark"
            aria-label="Selected"
          >
            ✓
          </span>{/if}
      </button>
    {/each}
  </div>
</section>

<style>
  .font-comparison {
    display: grid;
    gap: 0.4rem;
  }
  h3 {
    margin: 0;
    color: var(--text-secondary);
    font-size: 0.76rem;
    font-weight: 620;
  }
  .font-options {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.4rem;
  }
  .font-option {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.2rem 0.55rem;
    min-width: 0;
    min-height: 3.5rem;
    padding: 0.48rem 0.6rem;
    color: var(--text-primary);
    text-align: left;
    background: var(--surface-chrome);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    cursor: pointer;
    transition:
      background 120ms ease,
      border-color 120ms ease;
  }
  .font-option:hover {
    border-color: var(--border-strong);
  }
  .font-option.selected {
    background: var(--hanji-terracotta-subtle);
    border-color: var(--hanji-terracotta-foreground);
  }
  .font-option:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }
  .font-option-name {
    grid-column: 1;
    grid-row: 1;
    min-width: 0;
    font-size: 0.72rem;
    font-weight: 620;
  }
  .font-option-sample {
    grid-column: 1;
    grid-row: 2;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 0.45rem;
    min-width: 0;
    overflow: hidden;
    color: var(--text-secondary);
    font-size: 0.76rem;
    line-height: 1.25;
  }
  .font-option-sample > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .editor-glyphs {
    color: var(--text-primary);
    font-size: 0.85rem;
  }
  .preview-glyphs {
    color: var(--text-primary);
    font-size: 0.92rem;
    font-weight: 650;
  }
  .font-selected-mark {
    grid-column: 2;
    grid-row: 1 / span 2;
    color: var(--hanji-terracotta-foreground);
    font-size: 0.75rem;
  }
</style>
