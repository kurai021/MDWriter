# QA Follow-up: Search and Replace Regressions — 2026-12-18

- Status: **PASS** — both previously reported regressions are fixed and all
  automated gates pass locally and in CI.
- Branch: `rewrite/source-first`
- Verified commit: `682c10559d39d0a092682b50769a0f5a0b8b6137`
- Baseline: [2026-12-18 search and replace QA](2026-12-18-search-replace.md)
  at `eafbebd25dd3b4d4f17a6cab925b310f1dfdf4ac`.
- Scope: targeted follow-up for QA-SEARCH-001 and QA-SEARCH-002, native input
  undo, local quality gates, and the x86_64/ARM64 CI matrix. This was not a
  full repetition of the original 27-scenario exploratory session.
- Environment: [environment.txt](assets/2026-12-18-search-replace-follow-up/environment.txt)
- CI: [run 50438030607](https://github.com/kurai021/MDWriter/actions/runs/50438030607)
  — **success** on `x86_64 / ubuntu-22.04` and `aarch64 / ubuntu-22.04-arm`.

## Executive summary

The two functional defects recorded in the baseline report no longer reproduce
with real focus in the development server, production preview, or the packaged
Tauri application:

1. `Ctrl+B` while typing in Find does not modify the document.
2. Undo and redo work while focus remains on `replace all`; the replacement
   history is not dependent on returning focus to the editor.

The search input also retains its native text undo behavior. The later CI
failures on `a89b6fd` were caused by the regression harness, not by the editor
implementation: one test dispatched a key without focusing the Find field, and
the other dispatched an event from a button that was not attached to the DOM.
Those tests were corrected in `682c105`, along with the outstanding Prettier
changes.

## Changes under validation

- `e88ef87` — expose document undo/redo through `EditorCommandBridge`.
- `00e3ed8` — isolate search-panel shortcuts and history from Markdown editor
  commands.
- `783904e` — align the theme-selector test with the current menu UI.
- `3827f9e`, `658f2c7`, `a89b6fd` — add bridge, shortcut-isolation, and keymap
  regression coverage.
- `682c105` — focus the Find field in the regression test, attach the keymap
  test button to the DOM, and apply Prettier. No editor behavior was changed in
  this final test/format commit.

## Targeted manual results

The browser harness uses real Playwright focus and keyboard input. The native
harness uses AT-SPI to set and verify focus and reads the editor's accessible
text directly, so it does not need to change focus in order to save the file.

| Case | Development | Production | Packaged Tauri | Evidence |
| --- | --- | --- | --- | --- |
| Find has real focus; `Ctrl+B` leaves `alpha beta alpha` unchanged | **PASS** | **PASS** | **PASS** | [development](assets/2026-12-18-search-replace-follow-up/functional-development.txt), [production](assets/2026-12-18-search-replace-follow-up/functional-production.txt), [native](assets/2026-12-18-search-replace-follow-up/native-shortcut.txt) |
| Replace All moves the document to `omega beta omega`; focus remains on `replace all` | **PASS** | **PASS** | **PASS** | [development](assets/2026-12-18-search-replace-follow-up/functional-development.txt), [production](assets/2026-12-18-search-replace-follow-up/functional-production.txt), [native](assets/2026-12-18-search-replace-follow-up/native-history.txt) |
| `Ctrl+Z` with button focus restores `alpha beta alpha` | **PASS** | **PASS** | **PASS** | same as above |
| `Ctrl+Shift+Z` with button focus restores `omega beta omega` | **PASS** | **PASS** | **PASS** | same as above |
| `Ctrl+Y` with button focus redoes the replacement | not required | not required | **PASS** | [native history](assets/2026-12-18-search-replace-follow-up/native-history.txt) |
| `Ctrl+Z` inside the Find text field still uses native input undo | **PASS** | **PASS** | not required | development and production logs |
| No browser page errors during the targeted browser run | **PASS** | **PASS** | not applicable | development and production logs |

Harness sources: [browser](assets/2026-12-18-search-replace-follow-up/browser-regressions.mjs),
[native](assets/2026-12-18-search-replace-follow-up/native-regression-check.py),
and [native launcher](assets/2026-12-18-search-replace-follow-up/run-native-regression.sh).
They are reference artifacts, not part of the application build.

## Automated gates

| Gate | Result | Evidence |
| --- | --- | --- |
| `npm test` | **PASS** | [frontend-tests.txt](assets/2026-12-18-search-replace-follow-up/frontend-tests.txt) — 30 files, 143/143 tests. |
| `npm run lint` | **PASS** | [lint.txt](assets/2026-12-18-search-replace-follow-up/lint.txt) — ESLint and Prettier pass. |
| `npm run typecheck` | **PASS with warnings** | [typecheck.txt](assets/2026-12-18-search-replace-follow-up/typecheck.txt) — 0 errors, 8 existing `ThemeSelector.svelte` warnings. |
| `cargo test` | **PASS** | [cargo-test.txt](assets/2026-12-18-search-replace-follow-up/cargo-test.txt) — 2 tests pass. |
| `cargo clippy -- -D warnings` | **PASS** | [cargo-clippy.txt](assets/2026-12-18-search-replace-follow-up/cargo-clippy.txt). |
| `npm run build` | **PASS** | [frontend-build.txt](assets/2026-12-18-search-replace-follow-up/frontend-build.txt) — non-blocking chunk-size warning. |
| `npm run tauri build` | **PASS** | [tauri-build.txt](assets/2026-12-18-search-replace-follow-up/tauri-build.txt) — ARM64 AppImage and `.deb` generated. |

### GitHub Actions

[CI run 50438030607](https://github.com/kurai021/MDWriter/actions/runs/50438030607)
completed successfully for the verified commit on both architectures. Audit,
typecheck, frontend tests, lint/format, Rust formatting, Clippy, Rust tests,
native build, package generation, and artifact upload passed in both jobs.
See [ci-jobs.json](assets/2026-12-18-search-replace-follow-up/ci-jobs.json) and
[ci-watch.txt](assets/2026-12-18-search-replace-follow-up/ci-watch.txt).

## Scope note

While checking context isolation, `Ctrl+H` invoked from inside a search input
was observed not to move focus to Replace because the input currently resolves
to the `window` context to preserve native text editing. This does not affect
the two requested regression cases, which were verified with real focus in
Find and on the replace buttons. It is recorded as a separate keyboard-UX
decision, not silently treated as a passing Find-to-Replace shortcut.

The historical baseline report remains unchanged and retains its original
**FAIL** status. This follow-up is the closing record for those two defects and
the associated quality gates.
