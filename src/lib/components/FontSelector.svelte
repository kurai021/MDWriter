<script lang="ts">
  import type { TypographyFontOption } from '../preferences';

  interface Props {
    label: string;
    value: string;
    options: readonly TypographyFontOption[];
    sample: string;
    onchange: (value: string) => void;
  }

  let { label, value, options, sample, onchange }: Props = $props();
  const selected = $derived(
    options.find((option) => option.value === value) ?? options[0],
  );
</script>

<label class="font-field">
  <span class="font-copy">
    <span>{label}</span>
    <small style:font-family={selected?.family ?? 'inherit'}>{sample}</small>
  </span>
  <select
    aria-label={label}
    {value}
    onchange={(event) => onchange(event.currentTarget.value)}
  >
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
</label>

<style>
  .font-field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
    color: var(--text-secondary);
    font-size: 0.82rem;
  }

  .font-copy {
    min-width: 0;
    flex: 1;
    display: grid;
    gap: 0.22rem;
  }

  .font-copy small {
    overflow: hidden;
    color: var(--text-muted);
    font-size: 0.7rem;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  select {
    min-width: 8.5rem;
    max-width: 9rem;
    padding: 0.3rem 0.4rem;
    color: var(--text-primary);
    background: var(--surface-workspace);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
  }

  @media (max-width: 420px) {
    .font-field {
      align-items: flex-start;
      flex-direction: column;
    }

    select {
      width: 100%;
      max-width: none;
    }
  }
</style>
