# Spellcheck dictionaries

The dictionaries in this directory are bundled application resources. They are loaded locally by the Rust Spellbook backend; no dictionary download or network access is required at runtime.

## Spanish

- Source: [RLA-ES](https://github.com/sbosio/rla-es)
- Release: v2.9
- Variant: `es_ANY` (general / international Spanish)
- Files: `es.aff`, `es.dic`
- License: GPL-3.0-or-later, LGPL-3.0-or-later, or MPL-1.1-or-later (triple disjunctive licensing). MDWriter redistributes this copy under MPL 1.1; see [RLA-ES-MPL-1.1.txt](./RLA-ES-MPL-1.1.txt).
- Source files: `source-code/hispalabras-0.1/hispalabras/es_ANY.aff` and `es_ANY.dic`, tag `v2.9`.

## English

- Selected candidate: English Speller Database / SCOWL `en_GB-large`
- Release: `rel-2026.02.25`
- Source archive: `hunspell-en_GB-large-2026.02.25.zip`
- Archive SHA-256: `704a49438a3a9d4f11cd76db433a6b230b9ce8770ee13fa28700052c4517ddc1`
- License: SCOWL redistribution terms and the BSD-style license for the modified affix file; copyright and notices must accompany distributions.

The English Hunspell files are still being added. Do not replace them with a different dictionary or generate a substitute word list: the selected release and exact candidate are part of the completed five-round evaluation.
