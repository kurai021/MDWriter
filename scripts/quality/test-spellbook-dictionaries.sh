#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FIXTURES="$ROOT/tests/fixtures/spellcheck"
WORK="$(mktemp -d)"
DICT_DIR="$WORK/dictionaries"
ROUND="${1:-}"

if [[ ! "$ROUND" =~ ^[1-5]$ ]]; then
  echo "Usage: $0 <round 1-5>" >&2
  exit 2
fi

mkdir -p "$DICT_DIR"
trap 'rm -rf "$WORK"' EXIT

command -v curl >/dev/null || { echo "curl is required" >&2; exit 1; }
command -v unzip >/dev/null || { echo "unzip is required" >&2; exit 1; }
command -v cargo >/dev/null || { echo "Rust/Cargo is required" >&2; exit 1; }

download() {
  local url="$1" destination="$2"
  curl --fail --location --retry 3 --silent --show-error "$url" --output "$destination"
}

install_dictionary() {
  local label="$1" url="$2" expected="$3"
  local archive="$WORK/$label.archive" unpacked="$WORK/$label"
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
  printf 'Downloaded %s\n' "$label"
}

# Spanish: LibreOffice RLA-ES v2.9.
RLA_BASE="https://github.com/sbosio/rla-es/releases/download/v2.9"
for variant in es es_ES es_MX es_PA; do
  install_dictionary "rla-$variant" "$RLA_BASE/$variant.oxt" "$variant"
done

# English: English Speller Database / SCOWL rel-2026.02.25.
ESDB_BASE="https://github.com/en-wl/wordlist/releases/download/rel-2026.02.25"
install_dictionary "en-US" "$ESDB_BASE/hunspell-en_US-2026.02.25.zip" "en_US"
install_dictionary "en-GB-ise" "$ESDB_BASE/hunspell-en_GB-ise-2026.02.25.zip" "en_GB-ise"
install_dictionary "en-GB-large" "$ESDB_BASE/hunspell-en_GB-large-2026.02.25.zip" "en_GB-large"

echo
echo "Spellbook dictionary evaluation — round $ROUND of 5"
echo "Spellbook version: 0.4.2 (exact dependency pin)"
echo "Spanish candidates are checked only against Spanish samples."
echo "English candidates are checked only against English samples."
echo "Flagged words are not classified as spelling errors."
echo

cargo build --release --manifest-path "$ROOT/tools/spellcheck-evaluation/Cargo.toml"
RUNNER="$ROOT/tools/spellcheck-evaluation/target/release/spellbook-dictionary-evaluation"
ROUND_DIR="$FIXTURES/round-$ROUND"

EN_SAMPLES=(
  "$ROUND_DIR/en-literary.txt"
  "$ROUND_DIR/en-scientific.txt"
)
ES_SAMPLES=(
  "$ROUND_DIR/es-literary.txt"
  "$ROUND_DIR/es-scientific.txt"
)

for sample in "${EN_SAMPLES[@]}" "${ES_SAMPLES[@]}"; do
  [[ -s "$sample" ]] || { echo "Missing or empty fixture: $sample" >&2; exit 1; }
done

echo "Dictionary archive SHA-256 checksums:"
find "$DICT_DIR" -maxdepth 1 -type f -print0 | sort -z | xargs -0 sha256sum

for candidate in rla-es rla-es_ES rla-es_MX rla-es_PA; do
  echo
  echo "===== SPANISH CANDIDATE: $candidate ====="
  "$RUNNER" "$DICT_DIR/$candidate.aff" "$DICT_DIR/$candidate.dic" "${ES_SAMPLES[@]}"
done

for candidate in en-US en-GB-ise en-GB-large; do
  echo
  echo "===== ENGLISH CANDIDATE: $candidate ====="
  "$RUNNER" "$DICT_DIR/$candidate.aff" "$DICT_DIR/$candidate.dic" "${EN_SAMPLES[@]}"
done
