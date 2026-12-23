# Acceptance criteria for the first Linux release

These criteria are release gates, not a backlog of optional polish.

## Product boundaries

- The editor always exposes Markdown source. No WYSIWYG or hidden parallel
  rich-text representation is introduced.
- The application has no vault, note graph, global knowledge index, PKM
  metadata, collaboration service, or cloud requirement.
- Tabs represent open files only.

## Documents and tabs

- New, untitled, saved, externally modified, and missing files have distinct
  states.
- Opening the same path twice activates the existing tab.
- Each tab preserves content, cursor, selection, undo history, and horizontal
  and vertical scroll position across tab switches.
- Dirty state is correct after typing and after undoing back to saved
  content.
- Closing a dirty tab requires an explicit save/discard/cancel choice.
- Renaming an open file updates its tab path; deleting it does not silently
  discard the tab.
- External modifications never trigger an automatic overwrite.

## Recovery

- Forced termination followed by restart restores modified saved documents
  and untitled documents from the latest completed snapshot.
- Tab order and active tab are restored.
- Recovery data is stored outside user document folders.
- If the file changed on disk, the user chooses between the recovered and
  on-disk versions; neither is silently destroyed.
- Saved clean documents do not reappear as dirty after recovery.

## Editor, commands, and keyboard

- All primary flows are usable without a pointer.
- Palette, menus, and keymaps invoke the same command implementations.
- Contextual shortcuts do not leak between editor, tree, tabs, palette, and
  dialogs.
- Formatting shortcuts toggle correctly and preserve sensible selection.
- Enter continues supported lists and Tab/Shift+Tab adjusts nesting.
- Invalid custom bindings do not prevent startup.
- A visible shortcut reference matches the active profile.

## Preview and rendering

- Preview output is always derived from the active document's Markdown.
- Editing or loading a file uses the same rendering pipeline.
- GFM, tables, task lists, code highlighting, emoji, math, and Mermaid pass
  the shared fixtures.
- Raw HTML is sanitized; scripts, event handlers, and unsafe URL schemes do
  not execute.
- A stale asynchronous Mermaid render cannot overwrite newer output.
- Preview supports offline use.

## Writing modes

- Split, editor-only, Zen, Focus, and Typewriter satisfy their dedicated
  contract.
- All approved combinations preserve content, cursor, selection, scroll, and
  undo history.
- Split ratio and mode preferences persist.
- Typewriter does not fight manual reading.

## Files, recents, and Quick Open

- The tree lazy-loads directories and does not follow symlinks outside the
  open folder during recursive operations.
- Essential create, rename, and trash operations report errors.
- Filename collisions and platform-invalid names are handled.
- Recents survive restart and tolerate missing paths.
- Quick Open searches open tabs, recents, and current-folder filenames.
- No persistent global index is required.

## HTML and print/PDF

- HTML export is self-contained, sanitized, and usable without network.
- Local images and Unicode filenames are handled or produce an explicit
  error.
- Print/Save as PDF is included only if it passes the real-document corpus.
- Direct PDF export is not implied by a print action and is not required for
  this release.

## Linux distribution

- AppImage and `.deb` artifacts exist for x86_64 and aarch64.
- Packaged artifacts, not only development builds, pass the distro matrix.
- ARM64 is exercised in CI and on a real machine or VM.
- Release notes name exact tested versions and known limitations.

## Automated quality gates

- TypeScript strict type checking passes.
- Lint and formatting checks pass.
- Frontend unit and integration tests pass.
- Rust tests pass.
- End-to-end tests cover the main document, tab, keyboard, and recovery
  flows.
- Tests run against the production build where practical.
