#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FIXTURES="$ROOT/tests/fixtures/spellcheck"
WORK="$(mktemp -d)"
DICT_DIR="$WORK/dictionaries"
mkdir -p "$DICT_DIR"
trap 'rm -rf "$WORK"' EXIT

command -v curl >/dev/null || { echo "curl is required" >&2; exit 1; }
command -v unzip >/dev/null || { echo "unzip is required" >&2; exit 1; }
command -v hunspell >/dev/null || { echo "hunspell is required (install the Hunspell CLI)" >&2; exit 1; }

download() {
  local url="$1" destination="$2"
  curl --fail --location --silent --show-error "$url" --output "$destination"
}

install_dictionary() {
  local label="$1" url="$2" expected="$3"
  local archive="$WORK/$label.zip" unpacked="$WORK/$label"
  mkdir -p "$unpacked"
  download "$url" "$archive"
  unzip -q "$archive" -d "$unpacked"

  local dic aff
  dic="$(find "$unpacked" -type f -name "$expected.dic" -print -quit)"
  aff="$(find "$unpacked" -type f -name "$expected.aff" -print -quit)"
  if [[ -z "$dic" || -z "$aff" ]]; then
    echo "Could not find $expected.dic and $expected.aff in $label archive" >&2
    exit 1
  fi

  cp "$dic" "$DICT_DIR/$label.dic"
  cp "$aff" "$DICT_DIR/$label.aff"
}

# RLA-ES v2.9 (released 2025-01-01). Regional variants are comparison
# candidates only; the product UI remains simply Español.
RLA_BASE="https://github.com/sbosio/rla-es/releases/download/v2.9"
for variant in es es_ES es_MX es_PA; do
  install_dictionary "rla-$variant" "$RLA_BASE/$variant.oxt" "$variant"
done

# English Speller Database / SCOWL release 2026.02.25.
ESDB_BASE="https://github.com/en-wl/wordlist/releases/download/rel-2026.02.25"
install_dictionary "en-US" "$ESDB_BASE/hunspell-en_US-2026.02.25.zip" "en_US"
install_dictionary "en-GB-ise" "$ESDB_BASE/hunspell-en_GB-ise-2026.02.25.zip" "en_GB-ise"
install_dictionary "en-GB-large" "$ESDB_BASE/hunspell-en_GB-large-2026.02.25.zip" "en_GB-large"

check_sample() {
  local label="$1" dictionary="$2" sample="$3"
  local base="$DICT_DIR/$dictionary"
  local output="$WORK/$label-$dictionary.txt"

  hunspell -d "$base" -l "$sample" | LC_ALL=C sort -fu > "$output"
  printf '\n[%s / %s] unique flagged tokens: %s\n' "$label" "$dictionary" "$(wc -l < "$output" | tr -d ' ')"
  if [[ -s "$output" ]]; then
    sed 's/^/  /' "$output"
  fi
}

check_typos() {
  local label="$1" dictionary="$2" controls="$3"
  local base="$DICT_DIR/$dictionary"
  local output="$WORK/$label-$dictionary-typos.txt"
  local total
  total="$(grep -cve '^[[:space:]]*$' "$controls" || true)"
  hunspell -d "$base" -l "$controls" | LC_ALL=C sort -fu > "$output"
  printf '\n[%s / %s] typo controls flagged: %s/%s\n' "$label" "$dictionary" "$(wc -l < "$output" | tr -d ' ')" "$total"
  if [[ -s "$output" ]]; then
    sed 's/^/  /' "$output"
  fi
}

echo "Dictionary evaluation (rounds 1-2 of 5; short public-domain source excerpts)"
echo "Spanish candidates: RLA-ES general, Spain, Mexico, Panama"
echo "English candidates: ESDB/SCOWL US, GB -ise, GB large"
echo "Review proper names, foreign expressions, and historical variants manually."
echo "A token flagged in a source excerpt is not automatically a false positive."

for dictionary in rla-es rla-es_ES rla-es_MX rla-es_PA; do
  for round in 1 2; do
    if [[ "$round" == "1" ]]; then
      round_dir="$FIXTURES"
    else
      round_dir="$FIXTURES/round-$round"
    fi
    check_sample "round-$round-es-literary" "$dictionary" "$round_dir/es-literary.txt"
    check_sample "round-$round-es-scientific" "$dictionary" "$round_dir/es-scientific.txt"
  done
  check_typos "es" "$dictionary" "$FIXTURES/es-typos.txt"
done

for dictionary in en-US en-GB-ise en-GB-large; do
  for round in 1 2; do
    if [[ "$round" == "1" ]]; then
      round_dir="$FIXTURES"
    else
      round_dir="$FIXTURES/round-$round"
    fi
    check_sample "round-$round-en-literary" "$dictionary" "$round_dir/en-literary.txt"
    check_sample "round-$round-en-scientific" "$dictionary" "$round_dir/en-scientific.txt"
  done
  check_typos "en" "$dictionary" "$FIXTURES/en-typos.txt"
done
