# QA: Search and Replace — 2026-12-18

- Status: **FAIL** — two functional defects found; no fixes applied.
- Branch: `rewrite/source-first`
- Commit: `eafbebd25dd3b4d4f17a6cab925b310f1dfdf4ac`
- Scope: in-document search/replace, keyboard integration, document integrity,
  visual appearance, performance, and packaged Tauri behavior.
- Environment: [environment.txt](assets/2026-12-18-search-replace/environment.txt)

## Executive summary

The core search/replace functionality works in development, production, and
the packaged Tauri build. Search navigation, replacement, options, Unicode,
Markdown-structure preservation, CRLF/BOM handling, and large-document
performance passed.

Two keyboard/integrity defects were reproduced in all three environments:

1. Markdown shortcuts execute while focus is inside the search panel.
2. Undo does not run while focus remains on the `replace` or `replace all`
   button.

The automated gates also show one known theme-selector test failure and a
Prettier failure. The theme test failure was explicitly excluded from this
QA's search assessment, but it remains a failing test in the suite.

**Recommendation:** do not integrate the search changes into the MVP until
the two functional defects and the formatting gate are addressed.

## Automated gates

| Gate | Result | Evidence |
| --- | --- | --- |
| `npm run typecheck` | **PASS with warnings** | [typecheck.txt](assets/2026-12-18-search-replace/typecheck.txt) — 0 errors, 8 warnings in `ThemeSelector.svelte` (menu `tabindex` and unused CSS selectors). |
| `npm test` | **FAIL (known)** | [frontend-tests.txt](assets/2026-12-18-search-replace/frontend-tests.txt) — 139/140 pass. The failure is the pre-existing theme combobox lookup in `App.test.ts`; the 3 search tests pass. |
| `npm run lint` | **FAIL** | [lint.txt](assets/2026-12-18-search-replace/lint.txt) — Prettier reports `src/app.css`, `src/App.svelte`, `src/lib/components/ThemeSelector.svelte`, `src/lib/editor/search.test.ts`, and `src/lib/export/HtmlExportService.ts`. |
| `cargo test` | **PASS** | [cargo-test.txt](assets/2026-12-18-search-replace/cargo-test.txt) — 2 tests pass. |
| `cargo clippy -- -D warnings` | **PASS** | [cargo-clippy.txt](assets/2026-12-18-search-replace/cargo-clippy.txt) |
| `npm run build` | **PASS** | Production build completed; non-blocking chunk-size warnings. |
| `npm run tauri build` | **PASS** | ARM64 AppImage and `.deb` generated. See [native results](assets/2026-12-18-search-replace/native-results.txt). |

## Functional results

The same Playwright harness was run against the development server and the
production preview. Each run executed 27 scenarios: 25 passed and 2 failed.
Full logs:

- [Development functional log](assets/2026-12-18-search-replace/functional-development.txt)
- [Production functional log](assets/2026-12-18-search-replace/functional-production.txt)
- [Harness source](assets/2026-12-18-search-replace/qa-functional.mjs) — standalone reference, not wired into the build.

| Area | Case | Result |
| --- | --- | --- |
| Search | `Ctrl+F` opens the panel and focuses Find | PASS |
| Search | Matches are highlighted while typing | PASS |
| Search | `Enter` advances and `Shift+Enter` goes back | PASS |
| Search | `F3` / `Shift+F3`, with focus in the panel and in the editor | PASS |
| Search | Full traversal and wrap after the last match | PASS |
| Search | `Escape` closes the panel and restores editor focus | PASS |
| Replace | `Ctrl+H` opens the panel and focuses Replace | PASS |
| Replace | Replace one selected match only | PASS |
| Replace | Replace All | PASS |
| Replace | `Enter` from the Replace field | PASS |
| Replace | Content survives switching tabs | PASS |
| Options | Match Case | PASS |
| Options | Whole Word | PASS |
| Options | Regular expressions | PASS |
| Options | `Chapter (\d)` → `Part $1` capture replacement | PASS |
| Options | No matches | PASS |
| Options | Invalid regular expression without crash or document change | PASS |
| Options | Unicode, accents, and `ñ` | PASS |
| Integrity | Undo a single replacement | PASS |
| Integrity | Undo Replace All with editor focus | PASS |
| Integrity | Redo with `Ctrl+Y` and `Ctrl+Shift+Z` | PASS |
| Integrity | Dirty clears when undo returns to saved content | PASS |
| Integrity | Lists, tables, links, code, and Mermaid blocks remain untouched | PASS |
| Integrity | CRLF and BOM survive replace-and-save in Tauri | PASS |
| Keyboard | Find/Replace commands from the Command Palette | PASS |
| Keyboard | Quick Open, Command Palette, and Help do not open search accidentally | PASS |
| Keyboard | Normal Markdown shortcuts still work in the editor | PASS |
| Keyboard | Markdown shortcuts while focus is in the search panel | **FAIL** |
| Keyboard | `Escape` closes search in Zen without leaving Zen | PASS |
| Integrity | Undo while focus remains on `replace` / `replace all` | **FAIL** |
| Performance | 2,500-line document, 250 matches, replace-all, undo | PASS |

### Performance

- Development: Replace All ≈39 ms; undo ≈219 ms.
- Production: Replace All ≈38 ms; undo ≈216 ms.
- No browser page errors or UI freezes were recorded.

## Defects

### QA-SEARCH-001 — Markdown shortcuts leak into the search panel

**Reproduction**

1. Open a document containing `alpha beta`.
2. Press `Ctrl+F`.
3. Type `alpha` in Find.
4. Press `Ctrl+B` without leaving the search field.

**Expected:** the document remains `alpha beta`.

**Observed:**

- Development/production browser: `alpha beta****`.
- Packaged Tauri: `****alpha beta` (the insertion point depends on the current
  editor cursor).

**Likely cause:** `getCommandContext()` classifies any active element inside
`.cm-editor` as editor context, including the `.cm-search` panel. The
application keymap therefore executes Markdown commands against the editor
while the user is interacting with search controls.

**Evidence**

- [Development screenshot](assets/2026-12-18-search-replace/markdown-shortcut-leak-development.png)
- [Production screenshot](assets/2026-12-18-search-replace/markdown-shortcut-leak-production.png)
- [Native file after the operation](assets/2026-12-18-search-replace/native-shortcut-result.md)

### QA-SEARCH-002 — Undo does not run while a replace button has focus

**Reproduction**

1. Open `alpha beta alpha`.
2. Open `Ctrl+H`, search `alpha`, replace with `omega`.
3. Click `replace` or `replace all`.
4. Without clicking the editor, press `Ctrl+Z`.

**Expected:** the replacement is undone.

**Observed:** the document remains `omega beta omega` (or `omega beta alpha`
for a single replacement). Returning focus to the editor makes undo work.
Redo also works once the editor has focus.

**Likely cause:** clicking a search-panel button leaves focus on that button;
the document history keymap is attached to the editor content, not to the
panel controls.

**Evidence**

- [Development screenshot](assets/2026-12-18-search-replace/undo-button-focus-development.png)
- [Production screenshot](assets/2026-12-18-search-replace/undo-button-focus-production.png)
- [Native file after the operation](assets/2026-12-18-search-replace/native-undo-result.md)

## Visual checks

Washi/light and Meteorite/dark were exercised in Chromium and in the packaged
Tauri app. No panel overflow or document overflow was found, including at
1024×768. Fields, buttons, selection, and match highlights remained legible.

- [Washi search panel](assets/2026-12-18-search-replace/search-washi.png)
- [Meteorite search panel](assets/2026-12-18-search-replace/search-meteorite.png)
- [Meteorite at 1024×768](assets/2026-12-18-search-replace/search-meteorite-1024.png)
- [Native Washi search panel](assets/2026-12-18-search-replace/native-search-washi.png)
- [Native Meteorite search panel](assets/2026-12-18-search-replace/native-search-meteorite.png)

## Development vs packaged build

No differences were found in the main search/replace paths. The packaged
WebKitGTK build also passed:

- single replacement and Replace All;
- undo/redo with editor focus;
- Unicode replacement (`ñandú`);
- BOM/CRLF preservation after save.

Native outputs are recorded in
[native-results.txt](assets/2026-12-18-search-replace/native-results.txt).
The [CRLF/BOM file after save](assets/2026-12-18-search-replace/crlf-bom-after-save.md)
and the [Unicode file after save](assets/2026-12-18-search-replace/native-unicode-result.md)
are preserved byte-for-byte as evidence.

## Recommendation

Do not integrate the search changes into the MVP yet. Re-run this QA after:

1. separating search-panel controls from the editor command context;
2. restoring editor focus or handling history shortcuts from the search panel;
3. fixing the Prettier gate, including `src/lib/editor/search.test.ts`;
4. addressing or explicitly accepting the already-known theme-selector test
   failure and the ThemeSelector warnings.

No source files, tests, or build configuration were changed during this QA
session.
