#!/usr/bin/env bash
# Makes out/release/firemotion-macos-arm64.tar.gz: a folder that runs on a Mac with nothing else installed.
set -euo pipefail
cd "$(dirname "$0")/.."
engine/build.sh
to=out/release/firemotion
rm -rf out/release
mkdir -p "$to/engine/bloodshot/target"
bun build --compile --minify --target=bun-darwin-arm64 src/cli.ts --outfile "$to/firemotion"
cp engine/bloodshot/target/firemotion "$to/engine/bloodshot/target/"
cp engine/bloodshot/LICENSE engine/bloodshot/THIRD-PARTY-NOTICES.md "$to/engine/bloodshot/"
cp -R fonts assets skills LICENSE "$to/"
tar -C out/release -czf out/release/firemotion-macos-arm64.tar.gz firemotion
(cd out/release && shasum -a 256 firemotion-macos-arm64.tar.gz > firemotion-macos-arm64.tar.gz.sha256)
ls -lh out/release
