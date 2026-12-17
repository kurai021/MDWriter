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
- Zen, Focus, and Typewriter modes over the same editor state.
- Central command registry, command palette, conventional keymaps, validated
  keymap overrides, and F1 help.
- Light/dark/system theme and configurable editor font size.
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

At the time of this status update, 116 frontend tests pass. A local ARM64
`AppImage` and `.deb` were generated successfully on Arch Linux ARM. CI is
configured to build and upload both x86_64 and ARM64 artifacts on Ubuntu
22.04 runners.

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
