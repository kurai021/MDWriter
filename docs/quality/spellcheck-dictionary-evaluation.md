# Spellcheck dictionary evaluation

Status: candidate comparison in progress. This task does not enable or integrate
spellchecking in the editor.

## Scope

Compare five independent rounds of short, attribution-preserving excerpts from
public-domain literature and scientific writing. Each round has the same four
categories (Spanish/English × literary/scientific), with new source passages.
Do not add full books or turn this into a large language corpus.

The samples and their provenance are in
[`tests/fixtures/spellcheck`](../../tests/fixtures/spellcheck/README.md). Round 1
is the initial baseline; round 2 uses distinct source passages copied without
orthographic normalization by this project. The script evaluates both rounds
separately; subsequent rounds will add new passages under `round-3/` through
`round-5/`.

## Candidate dictionaries

### Spanish

RLA-ES release v2.9 (2025-01-01), distributed as LibreOffice/OpenOffice
extensions:

- `es`: general / international Spanish; primary candidate.
- `es_ES`, `es_MX`, `es_PA`: comparison candidates only.

RLA-ES states that its general `es` dictionary represents international
Spanish and maintains regional variants separately. Its dictionary resources
are offered under a disjunctive triple license: GPL-3.0-or-later,
LGPL-3.0-or-later, or MPL-1.1-or-later. The exact redistribution and notice
requirements must be checked before bundling a dictionary.

Sources: [RLA-ES README](https://github.com/sbosio/rla-es),
[RLA-ES v2.9 release](https://github.com/sbosio/rla-es/releases/tag/v2.9),
[RLA-ES license](https://github.com/sbosio/rla-es/blob/master/LICENSE.md).

### English

English Speller Database (ESDB; formerly SCOWL) Hunspell release 2026.02.25:

- `en_US`: standard size 60.
- `en_GB-ise`: British -ise spelling, standard size 60.
- `en_GB-large`: British large dictionary, size 70, with common variants.

ESDB documents that size 60 is the more carefully curated default; size 70
includes more variants and uncommon words but has not been checked as carefully.
The Darwin sample intentionally preserves British forms such as `honoured`.

Sources: [Hunspell dictionary readme](https://wordlist.aspell.net/hunspell-readme/),
[available dictionaries](https://wordlist.aspell.net/dicts/),
[ESDB release](https://github.com/en-wl/wordlist/releases/tag/rel-2026.02.25).

## Method

Run:

```sh
bash scripts/quality/evaluate-spell-dictionaries.sh
```

The script downloads pinned dictionary releases into a temporary directory,
runs Hunspell against every available round, and prints unique tokens marked
as unknown per round and category. It also checks the same small, fixed list
of deliberate spelling errors for each language.

Interpretation rules:

1. Unknown tokens are candidates for manual review, not automatically false
   positives. Names, foreign expressions, initials, and archaic forms are
   reviewed separately. Do not edit source passages or suppress flagged words
   to improve a dictionary's score.
2. Compare the same excerpts within each round across every candidate; compare
   results cumulatively across the five rounds.
3. Check that deliberate errors are actually flagged.
4. Prefer a candidate with fewer legitimate words incorrectly flagged, without
   accepting obvious misspellings or excessive uncommon variants.
5. Do not infer grammar or style quality from a spellchecker result.

The CI workflow
[`spellcheck-dictionary-evaluation.yml`](../../.github/workflows/spellcheck-dictionary-evaluation.yml)
runs this comparison independently from the product build. Results are
uploaded as a workflow artifact.

## Integration gate

No dictionary is selected permanently by this comparison alone. After choosing
the best practical candidate, verify that the exact `.aff` / `.dic` pair is
accepted by Spellbook and that its results match the Hunspell baseline on these
same fixtures. Only then proceed with the experimental checker integration.
