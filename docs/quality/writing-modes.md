# Writing-mode contract

## State model

Writing modes are independent settings, not separate editor components:

- Layout: `split` or `editor`.
- Chrome: `normal` or `zen`.
- Focus: `off` or `active-line`.
- Typewriter: `off` or `on`.
- Split ratio: bounded numeric value.
- Font family and size.

Default for a new installation: split, normal chrome, focus off, typewriter
off. User choices are persisted. A reset command restores these defaults.

## Invariants

Changing any mode must preserve:

- Markdown content.
- Cursor and selection.
- Per-document undo history.
- Document dirty state.
- Tab identity and order.
- Scroll position, except for the intentional Typewriter adjustment.

No mode is implemented by copying content into another editor or by
reloading the document.

## Split

- Both panes show the active document.
- The editor remains the only editable representation.
- The divider can be moved with pointer and keyboard.
- Ratio is clamped so both panes retain a usable minimum width.
- Hiding the preview returns to editor-only without destroying the rendered
  document state.
- Scroll synchronization is best-effort. It must be possible to disable it
  if it interferes with reading or writing.

## Zen

- Hides sidebar, tabs, status bar, and nonessential controls.
- Does not implicitly change split/editor-only layout.
- Keeps a discoverable keyboard route back to normal chrome.
- Does not hide system accessibility features or make the window impossible
  to close.

## Focus

- Dims inactive lines while keeping the active line and caret visually clear.
- Uses decorations rather than rewriting document content.
- Maintains readable contrast in light and dark themes.
- Does not animate on every keystroke.
- Does not dim the preview.

## Typewriter

- Maintains the caret line within a configurable central vertical band.
- Supports wrapped lines and font changes.
- Acts on typing and caret movement.
- Stops adjusting while the user manually scrolls to read; it resumes on the
  next caret movement or typing action.
- Does not create feedback loops with CodeMirror measurement.

## Required combinations

| Combination | Expected result |
|---|---|
| Split + Focus | Only editor text is dimmed outside active line |
| Split + Typewriter | Editor scrolls around caret; preview remains usable |
| Split + Focus + Typewriter | Both effects combine without document changes |
| Zen + Focus | Chrome hidden and active-line emphasis retained |
| Zen + Typewriter | Chrome hidden and caret band retained |
| Zen + Focus + Typewriter | All three presentation features coexist |
| Zen + Split | Chrome hidden; split remains because Zen does not change layout |

## Acceptance scenarios

1. Toggle each mode while a selection and undo history exist; verify both
   survive.
2. Change tabs in every mode; verify the selected document's cursor and
   scroll are restored.
3. Resize the split by keyboard and pointer; verify bounds and persistence.
4. Use a long wrapped line in Typewriter mode; verify no oscillation.
5. Scroll manually upward in Typewriter mode; verify the view is not pulled
   back until the caret moves or text is entered.
6. Enter and leave Zen with the keyboard only.
7. Repeat the checks with light and dark themes at minimum and maximum
   supported font sizes.
