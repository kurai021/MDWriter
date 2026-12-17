# Initial keymap contract

Notation: `Mod` is Ctrl on Linux and Command on macOS when that platform is
introduced. Key names are resolved by CodeMirror for editor bindings and by
the application dispatcher elsewhere.

## Precedence

1. An open modal dialog owns keyboard input except for explicitly documented
   global commands.
2. Palette, Quick Open, and search surfaces own their input while focused.
3. Reserved window commands remain available from the editor and file tree.
4. The focused editor, file tree, or tab strip handles its contextual keymap.
5. In the future Vim profile, the Vim engine owns editor-mode keys before the
   conventional editor keymap. Explicitly reserved application commands are
   handled by the command registry.

No command may be executed twice because both a DOM listener and a
CodeMirror keymap processed the same event.

## Window and document commands

| Command | Default binding | Notes |
|---|---|---|
| `palette.show` | `Mod+Shift+P` | Searchable commands |
| `quickOpen.show` | `Mod+P` | Open tabs, recents, and folder files |
| `file.new` | `Mod+N` | New untitled document |
| `file.open` | `Mod+O` | Native file picker |
| `folder.open` | `Mod+Shift+O` | Native folder picker |
| `file.save` | `Mod+S` | Save current document |
| `file.saveAs` | `Mod+Shift+S` | Choose destination |
| `file.saveAll` | `Mod+Alt+S` | Saves all dirty documents |
| `tab.close` | `Mod+W` | Confirms if dirty |
| `tab.next` | `Ctrl+Tab`, `Ctrl+PageDown` | Both bindings |
| `tab.previous` | `Ctrl+Shift+Tab`, `Ctrl+PageUp` | Both bindings |
| `sidebar.toggle` | `Mod+Shift+B` | Available in every context |
| `fileTree.focus` | `Mod+Shift+E` | Shows tree if needed |
| `preview.toggle` | `Mod+Shift+V` | Switches split/editor-only |
| `zen.toggle` | `Mod+Alt+Z` | Does not reload the editor |
| `focusMode.toggle` | `Mod+Alt+F` | Active-line dimming |
| `typewriter.toggle` | `Mod+Alt+T` | Caret-centered scrolling |
| `split.moveDividerLeft` | `Mod+Alt+Left` | Keyboard resizing |
| `split.moveDividerRight` | `Mod+Alt+Right` | Keyboard resizing |
| `font.increase` | `Mod+=` | Persist setting |
| `font.decrease` | `Mod+-` | Persist setting |
| `find.show` | `Mod+F` | Current document |
| `replace.show` | `Mod+H` | Current document |

`Mod+B` means bold when the editor owns the key. Outside an editor-specific
formatting context, `Mod+Shift+B` remains the unambiguous sidebar command.

## Markdown editor commands

The legacy shortcuts remain aliases unless they conflict with a more
specific platform convention:

| Command | Binding |
|---|---|
| `markdown.bold` | `Mod+B` |
| `markdown.italic` | `Mod+I` |
| `markdown.link` | `Mod+L` |
| `markdown.strikethrough` | `Mod+Alt+S` |
| `markdown.inlineCode` | `Mod+Alt+K` |
| `markdown.codeBlock` | `Mod+Alt+C` |
| `markdown.orderedList` | `Mod+Alt+O` |
| `markdown.unorderedList` | `Mod+Alt+U` |
| `markdown.image` | `Mod+Alt+I` |
| `markdown.blockquote` | `Mod+Alt+B` |
| `markdown.heading1` … `markdown.heading6` | `Mod+Alt+1` … `Mod+Alt+6` |

Formatting commands are toggles. They must not produce nested markers when
invoked twice. Enter continues supported Markdown lists; Tab/Shift+Tab
indents and outdents list items where applicable.

## File tree context

| Key | Action |
|---|---|
| Arrow keys | Navigate/expand/collapse |
| `Enter` | Open selected file or toggle directory |
| `F2` | Rename |
| `Delete` | Move to trash after confirmation |
| `Mod+N` | New file in selected directory |
| `Mod+Shift+N` | New directory in selected directory |

## Dialog and transient surfaces

- `Escape` closes the topmost transient surface and returns focus to the
  previous editor or control.
- `Tab` and `Shift+Tab` move through focusable controls.
- Dialogs trap focus while open.
- Destructive confirmations require an explicit choice; dismissal is not
  treated as confirmation.

## Custom overrides

A custom binding contains only:

- Command identifier.
- Key sequence supported by the implementation.
- Optional context.
- Optional command arguments.
- Optional platform.

Invalid command names, malformed keys, and conflicting bindings are reported
without preventing the application from starting. A graphical keybinding
editor is deferred.

## Vim acceptance cases (deferred profile)

Before official Vim support is announced, verify at least:

- Normal/insert/visual transitions and visible selection.
- `hjkl`, word motions, line boundaries, document start/end.
- Insert before/after/open-line operations.
- Delete/change/yank/paste operators with motions.
- Undo/redo and repeat behavior supported by the selected engine.
- Search within the editor.
- `:w` and `:q` mapped to MDWriter commands.
- No conflict with tab/window commands in normal and insert modes.
- Clipboard and IME behavior.
- Switching tabs preserves each document's editor state.
