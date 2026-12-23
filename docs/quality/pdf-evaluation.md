# PDF and print evaluation plan

## Scope

The first Linux release may provide **Print / Save as PDF** through the system
print flow. It does not promise direct `Export PDF`. Direct file export stays
deferred until its output quality and packaging cost are understood.

## Corpus

Use the shared Markdown fixtures plus real user documents covering:

- Long prose and deep heading hierarchies.
- Wide and multi-page tables.
- Long fenced code blocks and inline code.
- Mermaid flowcharts, sequence diagrams, and Gantt charts.
- Inline/display mathematics and both legacy delimiter styles.
- Local PNG/JPEG/SVG images, relative paths, spaces, and Unicode filenames.
- Emoji, task lists, links, blockquotes, and sanitized HTML.
- CJK/accented text where available.
- Headings near page bottoms, large diagrams, long URLs, and other pagination
  stress cases.

Record the application version, WebKitGTK version, fonts, paper size, and
export route for every evaluation.

## Routes to compare

1. System print from the Tauri WebView to PDF.
2. A native/direct route only if a small proof demonstrates a meaningful
   quality or workflow advantage.

A headless-browser or document-generator sidecar is not introduced during the
MVP unless both lighter routes fail and direct PDF is explicitly reprioritized.

## Quality bar

### Content fidelity

- No missing, duplicated, clipped, or overflowing content.
- Text remains selectable and extractable; no full-page rasterization.
- Output uses the same sanitized rendering semantics as the preview.
- Mermaid and mathematics use vector output or sufficiently high-resolution
  images.
- Unavailable resources produce an explicit warning or visible placeholder.

### Typography and resources

- Fonts are embedded or have a documented fallback strategy.
- No missing-glyph boxes for the corpus.
- Offline export works.
- Relative image paths resolve from the document location.

### Pagination

- A4 and Letter are tested.
- No accidental blank pages.
- No isolated heading at the bottom of a page where avoidable.
- Table rows are not split unnecessarily; long tables repeat headers when
  supported.
- Code and diagrams stay inside the printable area.
- Large diagrams scale without obvious pixelation.

### Workflow and reliability

- Output destination and overwrite behavior are explicit.
- Success is reported only after the output exists and is non-empty.
- Export does not block editor input.
- Failures include actionable error information.
- The same corpus is exercised on x86_64 and ARM64.

## Decision record

After evaluation, record:

- Which route passed.
- Visual or pagination differences by WebKitGTK version.
- Known unsupported cases.
- Whether system print is sufficient for the first release.
- Whether direct PDF remains deferred, needs a sidecar, or should be dropped.
