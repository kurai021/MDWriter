# Vim integration spike

- Date: 2026-12-17
- Candidate: `@replit/codemirror-vim` 6.4.0
- Environment: disposable project under `/tmp/opencode`, Vitest + jsdom
- Result: 7 focused tests passed after adapting the test harness

## What was verified

The spike instantiated CodeMirror 6 with `vim()` before `basicSetup` and
verified:

1. Normal-mode operators across multiple keys: `d` then `w` deletes a word.
2. Visual-mode selection and delete: `v`, movement, then `d`.
3. Entry/exit of insert mode and `<Esc>` handling.
4. Ex command registration through `Vim.defineEx` and invocation through
   `Vim.handleEx`.
5. Custom mappings through `Vim.map`.
6. A custom operator registered with `Vim.defineOperator` and mapped with
   `Vim.mapCommand`.
7. Replacing the active view state after a Vim edit preserves the resulting
   document and selection.

This confirms that the candidate is a real modal editing engine, not just a
collection of keybindings. The core can be integrated through a compartment
without becoming part of document persistence or rendering.

## Integration findings

- The operator API uses the CodeMirror 5 compatibility adapter exposed by the
  package. Range arguments are `anchor`/`head` positions and edits should use
  that adapter (`getRange`, `replaceRange`) rather than dispatching directly
  into an `EditorView`.
- Calling `Vim.handleKey` directly does not reproduce browser text input. The
  spike correctly tested mode transitions and simulated inserted text through
  a normal CodeMirror transaction. Real keyboard input still needs browser or
  WebDriver coverage.
- jsdom required geometry polyfills for CodeMirror measurement. The final
  suite must include a real browser engine for selection, cursor rendering,
  clipboard, and IME behavior.
- Ex commands need an explicit MDWriter adapter. For example, `:w` and `:q`
  must call the command registry, not access filesystem or tab state from
  inside the Vim module.
- Application-level shortcuts must be resolved deliberately against Vim's
  normal/insert/visual key handling. Loading Vim first is necessary but not
  sufficient to define product-wide precedence.

## Scope and cost

The integration is viable, but “Vim support” still requires a dedicated
acceptance suite. The package does not provide LazyVim/Neovim compatibility,
plugin loading, LSP, a file explorer, or a fuzzy finder. Those are explicitly
out of scope.

The first release may therefore keep Vim disabled while retaining:

- A compartment for the Vim extension.
- Command registry routing for future Ex commands.
- Context-aware key dispatch.
- Per-document editor states.

Before enabling Vim publicly, repeat the spike in a real WebView with keyboard
input and add tests for visual selection, clipboard, IME, tab switching,
window-level shortcuts, and the accepted Ex command list.
