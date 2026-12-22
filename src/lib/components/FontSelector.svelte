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
  const lines = $derived(sample.split('\n'));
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
        <span class="font-option-heading">
          <strong>{option.label}</strong>
          {#if value === option.value}<span class="selected-mark" aria-label="Selected">✓</span>{/if}
        </span>
        <span
          class="font-sample"
          class:editor-sample={kind === 'editor'}
          style:font-family={option.family}
          style:font-variation-settings={option.variationSettings ?? 'normal'}
        >
          {#if kind === 'editor'}
            <span class="source-lines">{#each lines as line}<span>{line || ' '}</span>{/each}</span>
          {:else}
            <span class="preview-sample">
              <strong class="sample-title">Una página en blanco</strong>
              <span>Escribir también es <b>pensar</b>.</span>
              <span class="sample-list">• Ideas claras　 • Palabras precisas</span>
              <code>una frase</code>
            </span>
          {/if}
        </span>
      </button>
    {/each}
  </div>
</section>

<style>
  .font-comparison { display: grid; gap: 0.45rem; }
  h3 { margin: 0; color: var(--text-secondary); font-size: 0.78rem; font-weight: 600; }
  .font-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.45rem; }
  .font-option {
    min-width: 0; display: grid; gap: 0.45rem; padding: 0.55rem;
    color: var(--text-primary); text-align: left; background: var(--surface-workspace);
    border: 1px solid var(--border-subtle); border-radius: var(--radius-control);
    cursor: pointer; transition: border-color 120ms ease, background 120ms ease;
  }
  .font-option:hover { border-color: var(--border-strong); }
  .font-option.selected { background: var(--hanji-terracotta-subtle); border-color: var(--hanji-terracotta-foreground); }
  .font-option:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
  .font-option-heading { display: flex; align-items: center; justify-content: space-between; gap: 0.3rem; font-family: var(--font-ui); font-size: 0.72rem; }
  .selected-mark { color: var(--hanji-terracotta-foreground); }
  .font-sample { min-width: 0; min-height: 5.7rem; display: flex; align-items: center; overflow: hidden; color: var(--text-primary); font-size: 0.77rem; line-height: 1.42; }
  .editor-sample { font-size: 0.67rem; line-height: 1.55; }
  .source-lines, .preview-sample { min-width: 0; display: grid; gap: 0.14rem; }
  .source-lines > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .preview-sample .sample-title { font-size: 1.15em; line-height: 1.15; }
  .preview-sample .sample-list { font-size: 0.82em; }
  .preview-sample code { width: fit-content; padding: 0.08rem 0.2rem; background: var(--surface-inset); border-radius: 3px; font-family: var(--font-editor); font-size: 0.82em; }
  @media (max-width: 420px) { .font-options { grid-template-columns: 1fr; } }
</style>
