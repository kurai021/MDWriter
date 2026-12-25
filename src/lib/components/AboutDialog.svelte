<script lang="ts">
  import { onMount } from 'svelte';
  import { getVersion } from '@tauri-apps/api/app';

  interface Props {
    onclose: () => void;
  }

  let { onclose }: Props = $props();
  let version = $state('…');

  onMount(() => {
    void getVersion()
      .then((value) => (version = value.replace(/\.0$/, '')))
      .catch(() => (version = '26.12.1'));
  });
</script>

<div
  class="about-overlay"
  role="presentation"
  onclick={(event) => {
    if (event.target === event.currentTarget) onclose();
  }}
>
  <section
    class="about-dialog"
    role="dialog"
    aria-modal="true"
    aria-labelledby="about-title"
  >
    <header class="about-header">
      <p class="about-eyebrow">ABOUT</p>
      <button
        type="button"
        class="about-close"
        aria-label="Close About"
        onclick={onclose}
      >
        ×
      </button>
    </header>

    <div class="about-content">
      <img
        class="about-logo about-logo-light"
        src="/brand/imagotipo.svg"
        alt="HANJI"
      />
      <img
        class="about-logo about-logo-dark"
        src="/brand/imagotipo_negativo_paper.svg"
        alt="HANJI"
      />
      <p class="about-tagline">A Markdown editor for the joy of writing.</p>
      <p class="about-description">
        A thoughtful, keyboard-first writing space that keeps Markdown simple
        and the experience out of your way.
      </p>
      <span class="about-version">Version {version}</span>
    </div>

    <footer class="about-footer">
      <span>Made for people who ❤️ to write.</span>
      <a
        href="https://github.com/kurai021/MDWriter"
        target="_blank"
        rel="noreferrer"
      >
        Source code
      </a>
      <span>Apache-2.0</span>
    </footer>
  </section>
</div>

<style>
  .about-overlay {
    position: fixed;
    z-index: 210;
    inset: 0;
    display: grid;
    place-items: center;
    padding: clamp(0.65rem, 3vw, 2rem);
    background: var(--scrim);
    -webkit-backdrop-filter: blur(8px) saturate(115%);
    backdrop-filter: blur(8px) saturate(115%);
  }

  .about-dialog {
    width: min(28rem, 100%);
    overflow: hidden;
    color: var(--text-primary);
    background: var(--surface-floating);
    border: 1px solid var(--border-strong);
    border-radius: calc(var(--radius-control) * 1.6);
    box-shadow: var(--shadow-floating);
  }

  .about-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.9rem 1.1rem;
    background: var(--surface-chrome);
    border-bottom: 1px solid var(--border-subtle);
  }

  .about-eyebrow {
    margin: 0;
    color: var(--text-muted);
    font-size: 0.6rem;
    font-weight: 650;
    letter-spacing: 0.14em;
  }

  .about-close {
    width: 1.9rem;
    height: 1.9rem;
    color: var(--text-secondary);
    background: var(--state-hover);
    border: 1px solid var(--border-subtle);
    border-radius: 50%;
    font: inherit;
    font-size: 1.15rem;
    cursor: pointer;
  }

  .about-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 2rem 2.2rem 1.8rem;
    text-align: center;
  }

  .about-logo {
    display: block;
    width: min(15rem, 82%);
    height: auto;
    margin: 0.65rem 0 0.35rem;
    object-fit: contain;
  }

  .about-logo-dark {
    display: none;
  }
  :global(html[data-theme='dark']) .about-logo-light {
    display: none;
  }
  :global(html[data-theme='dark']) .about-logo-dark {
    display: block;
  }

  .about-tagline {
    margin: 0.45rem 0 0;
    color: var(--text-primary);
    font-size: 0.88rem;
    font-weight: 560;
  }

  .about-description {
    max-width: 22rem;
    margin: 0.65rem 0 0;
    color: var(--text-secondary);
    font-size: 0.76rem;
    line-height: 1.6;
  }

  .about-version {
    margin-top: 1rem;
    color: var(--text-muted);
    font-size: 0.68rem;
    font-variant-numeric: tabular-nums;
  }

  .about-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.5rem 0.85rem;
    padding: 0.75rem 1rem;
    color: var(--text-muted);
    background: var(--surface-chrome);
    border-top: 1px solid var(--border-subtle);
    font-size: 0.66rem;
  }

  .about-footer a {
    color: var(--hanji-terracotta-foreground);
    text-decoration: none;
  }

  .about-footer a:hover {
    text-decoration: underline;
  }

  .about-close:focus-visible,
  .about-footer a:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }
</style>
