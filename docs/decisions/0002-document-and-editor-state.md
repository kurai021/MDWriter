# ADR 0002: Document tabs, editor state, and recovery

- Status: Accepted
- Date: 2026-12-17

## Context

MDWriter must support multiple open documents while preserving each
document's editing state. CodeMirror 6 separates immutable editor state from
the imperative editor view. Scroll offsets are view state and are not stored
in `EditorState`.

## Decision

### One view, one state per document

- Maintain one active `EditorView`.
- Maintain one CodeMirror `EditorState` per open document.
- Store editor states in a document manager keyed by a stable internal
  document identifier.
- Switch the active view to the selected document's state rather than
  creating a new editor for every tab.
- Preserve document content, selection, cursor, undo history, and extension
  state in the per-document `EditorState`.
- Capture and restore `scrollTop` and `scrollLeft` explicitly for each
  document when switching tabs. Restore after the new state is installed and
  the view has measured its layout.
- Apply global presentation options through CodeMirror compartments so mode
  changes do not recreate state or clear undo history.

### Canonical content

- The Markdown string is the only authoritative document content.
- The renderer consumes the Markdown string and produces derived output.
- No HTML/WYSIWYG representation is written back into the Markdown document.
- Save and export never depend on reading the preview DOM.

### Document identity and dirty state

Each document record contains:

- Internal identifier.
- Filesystem path, or `null` for an untitled document.
- Display name.
- Current content and relevant encoding/line-ending metadata.
- Last saved content revision or equivalent comparison value.
- Dirty state.
- Cursor/selection and scroll position.
- External-file status: present, changed, missing, or inaccessible.
- Open and recently closed ordering metadata.

Opening a path that is already open activates its existing tab. Dirty state
is derived from content comparison, not only from a flag set by input
events.

### External changes and filesystem operations

- Never overwrite an externally modified or deleted file without an explicit
  user decision.
- Renaming an open file updates its document path.
- Renaming a directory updates paths of open documents below it.
- Deleting an open file marks the tab as missing; it does not silently close
  or recreate the file.
- Self-originated watcher events must not be treated as external changes.

### Recovery

- Store recovery snapshots in the application's private data directory,
  never inside the user's document folder.
- Include modified saved documents and untitled documents.
- Persist content, path, cursor, scroll, tab order, and enough metadata to
  detect conflicts.
- Writes must be atomic and coalesced. A successful save updates or removes
  the corresponding recovery snapshot.
- Undo history is memory-only and is not required to survive a process
  restart.
- Recovery never silently overwrites a file whose on-disk content changed.

## Consequences

- Document management is implemented before the full editor feature set.
- The first CodeMirror integration must support switching states and saving
  per-document scroll positions; it is not a disposable prototype.
- Preview rendering is active-document-only and revision-aware so stale
  asynchronous Mermaid results cannot replace newer output.
