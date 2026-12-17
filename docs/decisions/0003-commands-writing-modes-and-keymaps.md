# ADR 0003: Commands, writing modes, and keymaps

- Status: Accepted
- Date: 2026-12-17

## Context

Keyboard operation is a core product requirement. Users familiar with
VS Code or LazyVim should not need to learn a unique interaction model.
Actions must be reusable from keymaps, the command palette, menus, and future
Vim Ex commands without duplicating behavior.

## Decision

### Central command registry

Every user action is a named command with:

- Stable identifier.
- Title and category.
- Execution handler.
- Availability context.
- Optional arguments.
- Default keybindings by profile and platform.

Supported contexts include window, editor, file tree, tabs, quick open,
command palette, search, and dialog. A global listener must not blindly
capture keys intended for a more specific context.

Keymaps are declarative. User overrides are validated and contain command
references, keys, optional arguments, context, and optional platform; they
cannot execute arbitrary code.

### Conventional profile first

The default profile is VS Code-inspired, not a promise of complete VS Code
compatibility. It ships with the first release. A graphical keybinding
editor is not required for the first release; validated configuration is
sufficient.

The detailed initial contract is in
`docs/quality/keymap-contract.md`.

### Vim is a real modal profile, not a keymap alias

`@replit/codemirror-vim` is the candidate integration because it provides a
Vim engine for CodeMirror 6, visual selection, Ex command APIs, key mapping,
and custom operators.

It is not Neovim or LazyVim:

- It does not load `init.lua`, `.vimrc`, or Neovim plugins.
- It does not provide LSP, Telescope, or a plugin ecosystem.
- MDWriter Ex commands such as write and close must be explicitly connected
  to the command registry.
- Application shortcuts must coexist with normal, insert, and visual modes.

The Vim profile is not a release blocker for the first Linux release. A
technical spike must happen early enough to ensure the architecture does not
prevent it. Its compartment can be disabled without changing the editor
core. Official Vim support is announced only after its own acceptance suite
passes.

### Presentation modes are orthogonal

The writing experience is modeled as independent options:

- Layout: split or editor-only.
- Chrome: normal or Zen.
- Focus: off or active-line dimming.
- Typewriter: off or on.
- Split ratio and editor font settings.

They are not four mutually exclusive editor implementations. The same
`EditorState` and document survive all mode changes.

Zen may be combined with split. It removes application chrome; it does not
silently change the layout. Focus and Typewriter can be combined with either
layout.

### Typewriter behavior

Typewriter scrolling must use CodeMirror measurements and support wrapped
lines. It responds to caret movement and typing, but must not fight manual
scrolling while the user reads. Focus dimming must preserve cursor,
selection, and adequate text contrast.

## Consequences

- Command and mode work begins before content rendering, but is delivered in
  small testable increments.
- Menus and the command palette derive their labels and shortcuts from the
  command registry.
- Vim support can be added or removed without changing document persistence
  or rendering.
