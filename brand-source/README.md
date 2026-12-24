# HANJI brand assets

The approved HANJI identity masters are kept under `brand-source/` and expanded
into the runtime asset directories by `scripts/prepare-brand-assets.mjs`.

- `public/brand/`: SVG identity lockups and favicon.
- `src-tauri/icons/`: PNG/ICO application icons used by the Tauri bundle.
- `brand-source/svg/`: canonical SVG masters, stored as deterministic gzip +
  Base64 text so the artwork remains lossless in the repository.
- `brand-source/tauri/`: supplied Tauri raster icon exports in Base64.

The preparation step runs automatically before `npm run dev` and
`npm run build`. The generated files are not the source of truth; update the
canonical files in `brand-source/` when the identity changes.

## Official palette

- Graphite: `#202326`
- Paper: `#F3F0E9`
- Terracotta: `#B65C3C`
- Stone: `#9A9B96`
- Teal: `#087E8B`
- Sage: `#6BA368`

The supplied imagotype's four color deviations were normalized:
`#1E262C` → Graphite, `#0296A2` → Teal, `#FDF1DC` → Paper,
`#E46D3A` → Terracotta.

The favicon and application icon use the approved isotipo. Review the 16 px and
24 px exports in target desktop environments before deciding whether to make a
dedicated micro-icon.
