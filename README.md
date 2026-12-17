# MDWriter

A local, keyboard-first, source-first Markdown editor.

MDWriter is being rewritten from its legacy NW.js/AngularJS/jQuery codebase
to Tauri 2, Svelte 5, CodeMirror 6, and TypeScript. The rewrite is in progress
and is not yet a usable editor.

## Direction

- Markdown source is always visible while writing.
- The Markdown file is the source of truth.
- Split preview is optional and derived from the same renderer used by
  exports.
- Tabs represent open files, not a vault or note database.
- Keyboard operation, focused writing modes, and local files come first.
- Linux x86_64 and ARM64 are the first release targets.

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
```

## Project documentation

- [Implementation roadmap](docs/roadmap.md)
- [Architecture decisions](docs/decisions/)
- [Acceptance criteria](docs/quality/acceptance-criteria.md)
- [Keymap contract](docs/quality/keymap-contract.md)
- [Writing-mode contract](docs/quality/writing-modes.md)

The legacy application is preserved in Git under the
`legacy-nwjs-18.09.1` tag.

## License

Apache-2.0. See [LICENSE](LICENSE).
