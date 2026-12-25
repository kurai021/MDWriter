<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    onclose: () => void;
  }

  let { onclose }: Props = $props();
  let dialog: HTMLDialogElement;
  let activeHelpSection = $state('help-blocks');

  onMount(() => {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  });
</script>

<dialog
  bind:this={dialog}
  class="help-dialog"
  aria-labelledby="help-title"
  oncancel={(event) => {
    event.preventDefault();
    onclose();
  }}
>
  <header>
    <div>
      <p class="eyebrow">HANJI REFERENCE</p>
      <h2 id="help-title">Markdown guide</h2>
    </div>
    <button type="button" aria-label="Close help" onclick={onclose}>×</button>
  </header>

  <nav class="help-nav" aria-label="Markdown guide sections">
    <a
      href="#help-blocks"
      class:active={activeHelpSection === 'help-blocks'}
      aria-current={activeHelpSection === 'help-blocks'
        ? 'location'
        : undefined}
      onclick={() => (activeHelpSection = 'help-blocks')}
    >
      Structure
    </a>
    <a
      href="#help-inline"
      class:active={activeHelpSection === 'help-inline'}
      aria-current={activeHelpSection === 'help-inline'
        ? 'location'
        : undefined}
      onclick={() => (activeHelpSection = 'help-inline')}
    >
      Formatting
    </a>
    <a
      href="#help-lists"
      class:active={activeHelpSection === 'help-lists'}
      aria-current={activeHelpSection === 'help-lists' ? 'location' : undefined}
      onclick={() => (activeHelpSection = 'help-lists')}
    >
      Lists
    </a>
    <a
      href="#help-tables"
      class:active={activeHelpSection === 'help-tables'}
      aria-current={activeHelpSection === 'help-tables'
        ? 'location'
        : undefined}
      onclick={() => (activeHelpSection = 'help-tables')}
    >
      Tables
    </a>
    <a
      href="#help-links"
      class:active={activeHelpSection === 'help-links'}
      aria-current={activeHelpSection === 'help-links' ? 'location' : undefined}
      onclick={() => (activeHelpSection = 'help-links')}
    >
      Links and images
    </a>
    <a
      href="#help-code"
      class:active={activeHelpSection === 'help-code'}
      aria-current={activeHelpSection === 'help-code' ? 'location' : undefined}
      onclick={() => (activeHelpSection = 'help-code')}
    >
      Code
    </a>
    <a
      href="#help-extended"
      class:active={activeHelpSection === 'help-extended'}
      aria-current={activeHelpSection === 'help-extended'
        ? 'location'
        : undefined}
      onclick={() => (activeHelpSection = 'help-extended')}
    >
      Extensions
    </a>
  </nav>

  <div class="help-content">
    <section id="help-blocks">
      <h3>Document structure</h3>
      <p>
        Use headings to organize a document. ATX headings use one to six number
        signs; Setext headings use an underline.
      </p>
      <pre><code
          ># Heading 1
## Heading 2
### Heading 3

A paragraph.

Heading 1
=========

Heading 2
---------</code
        ></pre>
      <p>
        Separate paragraphs with a blank line. End a line with two spaces or a
        backslash to force a line break. Three or more hyphens, asterisks, or
        underscores create a thematic break.
      </p>
      <pre><code
          >First line··
Second line

---

Another section</code
        ></pre>
      <p>Blockquotes can contain paragraphs and other Markdown blocks.</p>
      <pre><code
          >&gt; A quoted paragraph.
&gt;
&gt; &gt; A nested quotation.</code
        ></pre>
    </section>

    <section id="help-inline">
      <h3>Inline formatting</h3>
      <table>
        <tbody>
          <tr><th>Bold</th><td><code>**strong**</code></td></tr>
          <tr><th>Italic</th><td><code>*emphasis*</code></td></tr>
          <tr><th>Bold and italic</th><td><code>***both***</code></td></tr>
          <tr><th>Strikethrough</th><td><code>~~deleted~~</code></td></tr>
          <tr><th>Inline code</th><td><code>`code`</code></td></tr>
          <tr>
            <th>Escape syntax</th><td><code>\*literal asterisks\*</code></td>
          </tr>
        </tbody>
      </table>
      <p>
        Inline code displays Markdown characters literally. Backslash escapes
        let you display punctuation that would otherwise be interpreted as
        formatting.
      </p>
    </section>

    <section id="help-lists">
      <h3>Lists and task lists</h3>
      <p>
        Unordered lists accept hyphens, asterisks, or plus signs. Ordered lists
        use numbers followed by a period. Indent nested items beneath their
        parent.
      </p>
      <pre><code
          >- First item
- Second item
  - Nested item
  - Another nested item

1. First step
2. Second step</code
        ></pre>
      <p>
        GFM task-list markers are rendered as visual checkboxes in the preview.
        They are not interactive controls.
      </p>
      <pre><code
          >- [x] Completed
- [ ] Still to do</code
        ></pre>
    </section>

    <section id="help-tables">
      <h3>Tables</h3>
      <p>
        Separate columns with pipes and add a delimiter row. Colons set
        alignment: left, center, or right.
      </p>
      <pre><code
          >| Left | Center | Right |
| :--- | :----: | ----: |
| Text | Text   |  123  |
| More | More   |   45  |</code
        ></pre>
    </section>

    <section id="help-links">
      <h3>Links and images</h3>
      <pre><code
          >[Link text](https://example.com)
[Link with title](https://example.com "A title")

![Description](images/photo.png)</code
        ></pre>
      <p>Reference-style links are also supported:</p>
      <pre><code
          >[Read the guide][guide]

[guide]: https://example.com/guide</code
        ></pre>
      <p>
        HTTP(S) URLs and email addresses can be written directly and are
        recognized as links. Images can use remote URLs or paths relative to the
        Markdown document.
      </p>
    </section>

    <section id="help-code">
      <h3>Code blocks</h3>
      <p>
        Use backticks for inline code and fenced blocks for multiline code. Add
        a language after the opening fence to request syntax highlighting.
      </p>
      <pre><code
          >```ts
function greet(name: string) &#123;
  return `Hello, $&#123;name}`;
&#125;
```</code
        ></pre>
      <p>
        Indented code blocks are supported too. Unknown or omitted languages use
        automatic highlighting when possible.
      </p>
    </section>

    <section id="help-extended">
      <h3>Additional extensions</h3>
      <p>
        These features go beyond the GFM specification but are available in
        HANJI's preview.
      </p>
      <table>
        <tbody>
          <tr>
            <th>Emoji</th>
            <td><code>:smile:</code> renders as an emoji.</td>
          </tr>
          <tr>
            <th>Inline math</th>
            <td><code>$E = mc^2$</code> or <code>\(a^2+b^2\)</code></td>
          </tr>
          <tr>
            <th>Display math</th>
            <td>
              <code>$$...$$</code> or <code>\[...\]</code> on separate lines.
            </td>
          </tr>
        </tbody>
      </table>
      <p>
        Math is rendered with KaTeX. Mermaid diagrams and automatic tables of
        contents are not part of this reference because their support is not
        currently considered complete.
      </p>
    </section>
  </div>
</dialog>

<style>
  .help-dialog {
    width: min(58rem, calc(100vw - 2rem));
    max-height: min(46rem, calc(100vh - 4rem));
    padding: 0;
    color: var(--text-primary);
    background: var(--surface-floating);
    background-clip: padding-box;
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-floating);
    box-shadow: var(--shadow-floating);
    -webkit-backdrop-filter: blur(var(--blur-floating)) saturate(135%);
    backdrop-filter: blur(var(--blur-floating)) saturate(135%);
  }

  .help-dialog::backdrop {
    background: var(--scrim);
    -webkit-backdrop-filter: blur(8px) saturate(115%);
    backdrop-filter: blur(8px) saturate(115%);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.8rem 1rem;
    border-bottom: 1px solid var(--border-subtle);
    box-shadow: inset 0 1px 0 var(--glass-highlight);
  }

  .eyebrow {
    margin: 0 0 0.2rem;
    color: var(--text-muted);
    font-size: 0.62rem;
    letter-spacing: 0.12em;
  }

  h2 {
    margin: 0;
    font-size: 1rem;
  }

  header button {
    color: var(--text-secondary);
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  header button:hover {
    color: var(--text-primary);
  }

  .help-nav {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    gap: 0.2rem;
    padding: 0.45rem 1.1rem 0;
    background: var(--surface-chrome);
    border-bottom: 1px solid var(--border-subtle);
    font-size: 0.78rem;
  }

  .help-nav a {
    position: relative;
    padding: 0.55rem 0.8rem 0.65rem;
    color: var(--text-muted);
    text-decoration: none;
    border-bottom: 2px solid transparent;
  }

  .help-nav a:hover {
    color: var(--text-primary);
  }

  .help-nav a.active {
    color: var(--text-primary);
    border-bottom-color: var(--hanji-terracotta-foreground);
  }

  .help-nav a:focus-visible {
    outline: 2px solid var(--hanji-terracotta-foreground);
    outline-offset: -2px;
    border-radius: 3px;
  }

  .help-content {
    display: grid;
    gap: 1.4rem 1.8rem;
    max-height: calc(46rem - 7.2rem);
    padding: 1.1rem;
    overflow: auto;
  }

  .help-content section {
    min-width: 0;
    scroll-margin-top: 0.8rem;
  }

  h3 {
    margin: 0 0 0.55rem;
    font-size: 0.88rem;
  }

  p {
    margin: 0 0 0.65rem;
    color: var(--text-secondary);
    font-size: 0.78rem;
    line-height: 1.55;
  }

  pre {
    overflow: auto;
    margin: 0.55rem 0 0.8rem;
    padding: 0.7rem;
    background: var(--surface-inset);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-code);
  }

  code {
    font-family: var(--font-editor);
    font-size: 0.76rem;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.78rem;
  }

  th,
  td {
    padding: 0.38rem 0.3rem;
    border-bottom: 1px solid var(--border-subtle);
    text-align: left;
    vertical-align: top;
  }

  th {
    width: 34%;
    font-weight: 500;
  }

  @media (max-width: 700px) {
    .help-content {
      grid-template-columns: 1fr;
    }
  }
</style>
