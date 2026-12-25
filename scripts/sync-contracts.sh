#!/usr/bin/env bash
# Sync TypeScript contract types exported by the backend repo (`contracts/`)
# into `src/generated/`.
# Usage:
#   ./scripts/sync-contracts.sh                      # copy from ../aircraft-dashboard/contracts
#   ./scripts/sync-contracts.sh --check              # fail if src/generated differs
#   BACKEND_CONTRACTS=/path/to/contracts ./scripts/sync-contracts.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="${BACKEND_CONTRACTS:-$ROOT_DIR/../aircraft-dashboard/contracts}"
DEST="$ROOT_DIR/src/generated"

if [[ ! -d "$SRC" ]]; then
  echo "Contracts directory not found: $SRC" >&2
  echo "Set BACKEND_CONTRACTS=/path/to/contracts and retry." >&2
  exit 1
fi

if [[ "${1:-}" == "--check" ]]; then
  diff -ruN "$SRC" "$DEST"
  echo "src/generated is in sync with $SRC"
  exit 0
fi

mkdir -p "$DEST"
rm -f "$DEST"/*.ts
cp "$SRC"/*.ts "$DEST/"
echo "Synced $(ls -1 "$DEST"/*.ts | wc -l | tr -d ' ') contract files from $SRC -> $DEST"
