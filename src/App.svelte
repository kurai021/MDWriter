<script lang="ts">
  let ready = $state(true);
</script>

<main class="shell">
  <section class="welcome" aria-labelledby="product-name">
    <p class="eyebrow">Source-first Markdown</p>
    <h1 id="product-name">MDWriter</h1>
    <p class="summary">A local, keyboard-first writing environment.</p>
    <p class:ready class="status" role="status">
      {ready ? 'Application shell ready' : 'Starting…'}
    </p>
  </section>
</main>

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

  .status {
    margin: 2rem 0 0;
    font-size: 0.85rem;
  }

  .status.ready {
    color: var(--accent);
  }
</style>
