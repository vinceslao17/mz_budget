#!/usr/bin/env bash
# Daily backup of the MZ Budget data directory, consistent while running:
# SQLite files are copied with `.backup`, the rest with cp. Keeps 30 days.
set -euo pipefail

DATA="${MZ_BUDGET_DATA:-$HOME/mz-budget-data}"
DEST="${MZ_BUDGET_BACKUPS:-/media/maggio/MaggioHD1/mz-budget-backups}"
KEEP_DAYS="${MZ_BUDGET_KEEP_DAYS:-30}"

[[ -d "$DATA" ]] || { echo "No data directory at $DATA" >&2; exit 1; }
# The HDD is a separate disk; fail loudly instead of filling / if unmounted.
[[ -d "$(dirname "$DEST")" ]] || { echo "Backup disk not mounted: $(dirname "$DEST")" >&2; exit 1; }
mkdir -p "$DEST"
chmod 700 "$DEST"

STAMP="$(date +%Y-%m-%d_%H%M)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

cd "$DATA"
find . -type d -exec mkdir -p "$WORK/{}" \;
while IFS= read -r -d '' file; do
  if [[ "$file" == *.sqlite ]]; then
    sqlite3 "$file" ".backup '$WORK/$file'"
  else
    cp -p "$file" "$WORK/$file"
  fi
done < <(find . -type f ! -name '*-wal' ! -name '*-shm' ! -name '*-journal' -print0)

tar -czf "$DEST/mz-budget-$STAMP.tar.gz" -C "$WORK" .
chmod 600 "$DEST/mz-budget-$STAMP.tar.gz"
find "$DEST" -name 'mz-budget-*.tar.gz' -mtime +"$KEEP_DAYS" -delete
echo "Backup written: $DEST/mz-budget-$STAMP.tar.gz"
