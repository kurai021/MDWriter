# ADR 0001: Product direction and application stack

- Status: Accepted
- Date: 2026-12-17

## Context

MDWriter 18.09.1 is an NW.js application built with AngularJS, jQuery,
Foundation and plain JavaScript. AngularJS has no meaningful application
logic. Most behavior is coupled to global browser state, mutable DOM nodes
and NW.js-specific APIs.

The product direction is a local, keyboard-first Markdown editor. It is not
an IDE, a personal knowledge management system, or a WYSIWYG word processor.

## Decision

- Use Tauri 2 for the desktop shell and native integration.
- Use Svelte 5 with Vite for the application UI.
- Use TypeScript in strict mode for all new application code.
- Use CodeMirror 6 as the only editor engine.
- Keep Markdown source visible while editing. Do not add Milkdown,
  ProseMirror, or another parallel rich-text document representation.
- Keep the Markdown text as the source of truth. Preview and exports are
  derived artifacts.
- Use npm and commit a single root lockfile. Do not retain the legacy nested
  NW.js package layout.
- Release Linux x86_64 and ARM64 first. macOS is deferred. Windows is not a
  committed target.
- Keep Blogger, Tumblr, legacy password SMTP, and the NW.js renderer out of
  the new application.

## Consequences

- A clean rewrite is preferred over an incremental migration of the legacy
  scripts. The legacy source remains available in Git and under the
  `legacy-nwjs-18.09.1` tag.
- The UI must not reproduce the Foundation/Material interface. The visual
  design follows the writing experience rather than the old menu structure.
- Native APIs are exposed through a small typed platform boundary. UI
  components do not call Tauri directly.
- Export and email integrations must consume the same sanitized rendering
  pipeline as the preview.

## Quality baseline

- Type checking, linting, unit tests, integration tests, Rust tests, and
  relevant end-to-end tests must pass before a phase is considered complete.
- Dependencies must be pinned by the lockfile. Wildcard dependency ranges are
  not acceptable in the new manifests.
- No phase is complete merely because a feature can be demonstrated once.
