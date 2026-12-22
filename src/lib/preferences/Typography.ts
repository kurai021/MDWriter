export interface TypographyFontOption {
  value: string;
  label: string;
  family: string;
  variationSettings?: string;
}

export const EDITOR_FONT_OPTIONS = [
  {
    value: 'commit-mono',
    label: 'Commit Mono',
    family: "'Commit Mono', monospace",
  },
  {
    value: 'recursive-mono',
    label: 'Recursive Mono',
    family: "'Recursive Mono', monospace",
    variationSettings: "'MONO' 1, 'CASL' 0, 'CRSV' 0",
  },
  {
    value: 'ibm-plex-mono',
    label: 'IBM Plex Mono',
    family: "'IBM Plex Mono', monospace",
  },
  {
    value: 'dm-mono',
    label: 'DM Mono',
    family: "'DM Mono', monospace",
  },
] as const satisfies readonly TypographyFontOption[];

export const READING_FONT_OPTIONS = [
  {
    value: 'literata',
    label: 'Literata',
    family: "'Literata', Georgia, serif",
  },
  {
    value: 'source-serif-4',
    label: 'Source Serif 4',
    family: "'Source Serif 4', Georgia, serif",
  },
  {
    value: 'alegreya',
    label: 'Alegreya',
    family: "'Alegreya', Georgia, serif",
  },
] as const satisfies readonly TypographyFontOption[];
