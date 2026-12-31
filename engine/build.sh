#!/usr/bin/env bash
# Compiles films/firemotion into engine/bloodshot/target/firemotion.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
to="$root/engine/bloodshot/src/examples/studies/firemotion"
mkdir -p "$to"
rsync -a --delete --checksum "$root/films/firemotion/" "$to/"
cd "$root/engine/bloodshot"
exec ./scripts/bloodshot build firemotion
