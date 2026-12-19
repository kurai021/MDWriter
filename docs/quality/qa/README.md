# QA history

This directory stores dated, evidence-backed QA reports for critical MDWriter
changes. These reports are historical records; they are not part of the build
and do not replace the living [acceptance criteria](../acceptance-criteria.md).

## Conventions

- One report per validation session: `YYYY-MM-DD-<slug>.md`.
- Evidence lives in `assets/YYYY-MM-DD-<slug>/`.
- Record the exact branch and commit, environment, commands, results, and
  reproduction steps for every failure.
- Use `PASS`, `FAIL`, and `BLOCKED` for manual checks.
- Keep screenshots, logs, and small result files that support the findings.
  Avoid build artifacts and dependencies.
- Do not rewrite old reports. Add a new dated report for follow-up validation
  and link it from the previous entry.

## Reports

| Date | Scope | Commit | Result | Report |
| --- | --- | --- | --- | --- |
| 2026-12-18 | Search and replace | `eafbebd25dd3b4d4f17a6cab925b310f1dfdf4ac` | **FAIL** — 2 functional defects; lint gate also fails | [Search and replace](2026-12-18-search-replace.md) |
| 2026-12-18 | Search and replace regression follow-up | `682c10559d39d0a092682b50769a0f5a0b8b6137` | **PASS** — both regressions and all local/CI gates | [Follow-up](2026-12-18-search-replace-follow-up.md) |
