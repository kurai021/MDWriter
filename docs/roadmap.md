# Revised implementation roadmap

Each phase ends with a working, tested increment and one or more focused
commits. A later phase must not begin while the previous phase's acceptance
checks are failing.

## Phase 0 — Contracts and corpus

- Record accepted architecture and product decisions.
- Define command, keymap, mode-combination, and acceptance contracts.
- Create representative Markdown fixtures and malicious-input fixtures.
- Define PDF/print evaluation criteria and Linux packaging baseline.
- Perform a disposable Vim integration spike and record actual scope,
  conflicts, and cost.

Exit gate: decisions are reviewable, fixtures cover legacy features, and no
new runtime dependency or product scaffolding has been introduced.

## Phase 1 — Secure shell, platform boundary, and commands

Small deliverables:

1. Tauri/Svelte/TypeScript application shell with strict quality checks.
2. Typed platform adapter for dialogs, files, notifications, and window
   operations, with a browser test implementation.
3. Central command registry, context-aware dispatcher, and conventional
   keymap.
4. Minimal command palette backed by the same registry.
5. Restrictive CSP/capabilities and initial tests.

Exit gate: typecheck, lint, unit/integration tests, and Rust tests pass; the
same command can be invoked from a shortcut and the palette; CI can build the
shell for both Linux architectures.

## Phase 2 — Documents, tabs, minimal CodeMirror, and recovery

Small deliverables:

1. Document manager and tab model, including untitled documents.
2. Minimal CodeMirror 6 integration with one `EditorState` per document.
3. Tab switching that preserves content, selection, cursor, undo history, and
   explicit scroll offsets.
4. Dirty-state tracking and safe close behavior.
5. Native open/save/save-as through the platform adapter.
6. Optional file tree with lazy loading and essential CRUD.
7. Recent files/folders and Quick Open.
8. External-change detection and path updates after rename/delete.
9. Atomic session snapshots and recovery UI.

Exit gate: multi-document editing survives tab switches and forced restarts;
no external change causes silent data loss; unit/integration tests cover
document identity, dirty state, scroll restoration, and recovery.

## Phase 3 — Complete source editor and preview

Small deliverables:

1. Markdown language configuration, formatting commands, list continuation,
   wrapping, active line, and configurable typography.
2. Safe common Markdown pipeline using sanitized output.
3. GFM/tables/task lists, highlighting, emoji tokens, mathematics, and
   Mermaid.
4. Split layout with keyboard-resizable proportions and editor-only layout.
5. Revision-aware preview with stale asynchronous render protection.
6. Basic scroll synchronization.

Exit gate: source is always authoritative; preview and export share the same
renderer; fixtures pass; typing remains responsive and stale Mermaid output
is not displayed.

## Phase 4 — Writing modes and custom keymaps

Small deliverables:

1. Zen chrome mode.
2. Focus active-line dimming.
3. Typewriter scrolling that respects manual reading.
4. Combined-mode presets using the same editor instance.
5. Persistent layout/mode preferences.
6. Validated custom keymap overrides and shortcut help.

Exit gate: all approved mode combinations preserve document state, cursor,
selection, scroll, and undo history; shortcuts do not leak across contexts.

## Phase 5 — Export and content quality

Small deliverables:

1. Self-contained offline HTML export.
2. Real-document print/Save as PDF evaluation.
3. Print stylesheet and fixes required by the agreed quality bar.
4. Security tests with malicious Markdown and URL schemes.
5. Large-document and rapid-edit performance tests.

Exit gate: HTML export is self-contained; the PDF/print decision is recorded
from evidence; sanitization and performance acceptance checks pass.

## Phase 6 — Linux packaging and release

Small deliverables:

1. Reproducible x86_64 and ARM64 builds.
2. AppImage and `.deb` artifacts for both architectures.
3. Packaged-application smoke tests on the documented distro matrix.
4. ARM64 machine or VM verification.
5. Installation, release, and known-limitation documentation.

Exit gate: the exact artifacts intended for release pass the acceptance
matrix; release notes list the tested platforms honestly.

## Deferred

- Officially supported Vim profile.
- Graphical keymap editor.
- DOCX export.
- Direct PDF export unless separately approved after evaluation.
- OAuth email.
- Folder-wide content search.
- Full legacy theme catalog.
- macOS, Windows, auto-update, and non-Linux package formats.
