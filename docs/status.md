# MDWriter rewrite status

- Branch: `rewrite/source-first`
- Status: feature-complete for the first Linux MVP candidate
- Last verified: 2026-12-17

## Implemented

- Tauri 2 desktop shell with Svelte 5 and strict TypeScript.
- CodeMirror 6 source-first editor with per-tab `EditorState`.
- Per-document cursor, selection, undo history, and scroll restoration.
- Tabs, local file tree, CRUD, trash, recents, and Quick Open.
- Open/Save/Save As/Save All with BOM and CRLF preservation.
- Dirty-state tracking, Save/Discard/Cancel close flow, external change
  detection, and session recovery.
- GFM, tables, task lists, emoji, highlighting, KaTeX math, and Mermaid.
- Split preview with adjustable/keyboard-resizable proportions and
  editor-only mode.
- Zen, Focus, and Typewriter modes over the same editor state, with exclusive
  activation and a status-bar mode indicator (including a discreet Zen badge).
- Central command registry, command palette, conventional keymaps, validated
  keymap overrides, and F1 help.
- Active-document search and replacement through CodeMirror's search panel:
  case-sensitive, whole-word, regular-expression, next/previous, replace one,
  and replace all; replacements remain part of the normal undo history.
- Independent, persistent typography selectors for Commit Mono, Recursive Mono, IBM Plex Mono, DM Mono, Literata, and Source Serif 4; font files and licenses are bundled locally for offline use.
- Light/dark/system theme with a visible selector, `Ctrl+Shift+L` toggle,
  themed CodeMirror/dialog/preview surfaces, and configurable editor font size.
- Graphite / Milk Glass material system: subtle ambient background, translucent
  chrome, deep floating surfaces, monochrome syntax, and a 98.5%-opaque
  workspace.
- Self-contained HTML export with embedded local images and offline math
  fonts.
- Print/Save as PDF through the system print flow.
- AppImage and `.deb` bundle configuration for x86_64 and ARM64.
- GitHub Actions matrix for both Linux architectures.

## Deferred or not in the first release

- Official Vim profile. The integration spike passed and the architecture is
  ready, but Neovim/LazyVim compatibility is not promised.
- DOCX export.
- Direct, headless-browser-backed PDF export.
- Email OAuth and publishing integrations.
- macOS and Windows packages.
- Flatpak, Snap, RPM, and AUR packages.
- Folder-wide full-text search.
- Graphical keymap editor.

## Verification

Current automated checks:

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `cargo test --manifest-path src-tauri/Cargo.toml`
- `cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings`
- `npm run tauri build` for the host architecture

Dated evidence-backed test sessions are indexed in [QA history](quality/qa/README.md).

At the time of this status update, 135 frontend tests and 2 Rust tests pass.
Local ARM64 `AppImage` and `.deb` artifacts were generated on Arch Linux ARM.
Native smoke tests were run against the release build and the AppImage under
Hyprland/Wayland: direct file open, recursive folder browsing, nested relative
image export, external file-change detection, recents/scope restoration after
restart, and theme shortcut persistence. CI is configured to build and upload
both x86_64 and ARM64 artifacts on Ubuntu 22.04 runners.

Browser-based UX checks additionally cover light/dark surfaces, long-list
keyboard scrolling, mode exclusivity, the Zen indicator, and Typewriter
centering during continuous typing, wrapped lines, manual scrolling, and tab
switches.

## Native permission notes

- Dialog-granted filesystem scopes are persisted with
  `tauri-plugin-persisted-scope`, so recents and recovery still work after a
  restart.
- Opening a file grants non-recursive access to its parent directory for
  watching and sibling assets. Images referenced by Markdown are authorized
  individually and must resolve inside the document directory.
- Folder selection is recursive so lazy tree expansion and Quick Open can
  traverse the selected folder.
- The native capability set includes the filesystem commands used by the
  platform adapter; a regression test prevents dropping write access again.

## Release caveats

- The full WebKitGTK matrix still requires packaged-application testing on the
  documented Ubuntu, Debian, Fedora, and Arch versions. Wayland and X11 must be
  exercised separately.
- PDF quality has not been signed off against a corpus of real user documents.
  The current command intentionally uses the system print flow.
- HTML export embeds local images and fails explicitly if an image cannot be
  embedded.
- Recovery snapshots are stored in the application data store, not in user
  document folders.
