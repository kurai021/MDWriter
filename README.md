# MDWriter

A local, keyboard-first, source-first Markdown editor.

MDWriter is being rewritten from its legacy NW.js/AngularJS/jQuery codebase
to Tauri 2, Svelte 5, CodeMirror 6, and TypeScript. The first Linux MVP
candidate is implemented; see [rewrite status](docs/status.md) for the exact
scope and release caveats.

## Highlights

- Markdown source is always visible while writing.
- The Markdown file is the source of truth.
- Split preview with GFM, tables, tasks, emoji, math, Mermaid, and code
  highlighting.
- Tabs, local file tree, CRUD, recents, and Quick Open.
- Zen, Focus, and Typewriter writing modes.
- Curated, offline editor and reading typefaces with persistent independent selectors.
- Command palette, conventional keymaps, and configurable keymap overrides.
- In-document search and replace, including regular expressions and replace all.
- Dirty-state protection, external change detection, and session recovery.
- Self-contained HTML export and system Print/Save as PDF.
- Linux x86_64 and ARM64 packages.

## Development

Prerequisites: Node.js 24, Rust stable, and the
[Tauri Linux system dependencies](https://v2.tauri.app/start/prerequisites/).

```sh
npm ci
npm run tauri dev
```

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
```

Build Linux AppImage and `.deb` packages for the host architecture:

```sh
npm run tauri build
```

## Project documentation

- [Rewrite status](docs/status.md)
- [Implementation roadmap](docs/roadmap.md)
- [Architecture decisions](docs/decisions/)
- [Acceptance criteria](docs/quality/acceptance-criteria.md)
- [Keymap contract](docs/quality/keymap-contract.md)
- [Writing-mode contract](docs/quality/writing-modes.md)
- [PDF and print evaluation](docs/quality/pdf-evaluation.md)

The legacy application is preserved in Git under the
`legacy-nwjs-18.09.1` tag.

## License

Apache-2.0. See [LICENSE](LICENSE).
