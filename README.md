![hanji_isotipo](public/brand/isotipo_nombre.svg)

# HANJI

**Made for people who ♥ to write.**

HANJI is a local, keyboard-first Markdown editor built around a simple idea: writing should feel natural, and your words should remain yours.

It keeps Markdown source at the heart of the experience, with a live preview alongside it. No hidden document structure, no heavyweight workspace, and no unnecessary distractions. Just a focused environment for writing, editing, and shaping ideas.

## Features

- **Source-first editing:** Markdown remains visible and is always the source of truth.
- **Live preview:** A side-by-side reading experience with GitHub Flavored Markdown, tables, task lists, emoji, math, Mermaid diagrams, and syntax highlighting.
- **File management:** Tabs, local file tree, file creation and management, recent files, and Quick Open.
- **Writing modes:** Zen, Focus, and Typewriter modes to adapt the workspace to your writing flow.
- **Typography:** Curated offline typefaces with independent, persistent selectors for the editor and reading preview.
- **Keyboard-first workflow:** Command palette, conventional keybindings, and configurable shortcuts.
- **Editing tools:** In-document search and replace, regular expressions, and replace all.
- **Document safety:** Unsaved-change protection, external file change detection, and session recovery.
- **Export and printing:** Self-contained HTML export and system Print / Save as PDF.
- **Spellbook:** Optional spellchecking for a more confident writing experience.

## Platforms

HANJI currently targets Linux, with packages for:

- x86_64
- ARM64 / aarch64

The application is built with Tauri 2, Svelte 5, CodeMirror 6, and TypeScript.

## Getting started

### Requirements

- Node.js 24
- Rust stable
- [Tauri Linux system dependencies](https://v2.tauri.app/start/prerequisites/)

### Development

```sh
npm ci
npm run tauri dev
```

### Quality checks

```sh
npm run typecheck
npm run lint
npm test
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
```

### Building

Build Linux AppImage and `.deb` packages for the host architecture:

```sh
npm run tauri build
```

## Documentation

- [Project status](docs/status.md)
- [Implementation roadmap](docs/roadmap.md)
- [Architecture decisions](docs/decisions/)
- [Acceptance criteria](docs/quality/acceptance-criteria.md)
- [Keymap contract](docs/quality/keymap-contract.md)
- [Writing-mode contract](docs/quality/writing-modes.md)
- [PDF and print evaluation](docs/quality/pdf-evaluation.md)

The original MDWriter application is preserved in Git under the `legacy-nwjs-18.09.1` tag.

## License

Apache-2.0. See [LICENSE](LICENSE).
