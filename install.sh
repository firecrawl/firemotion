#!/bin/sh
# Installs Firemotion into ~/.firemotion and links it as ~/.local/bin/firemotion.
#   curl -fsSL https://firemotion.dev/install | sh
set -eu

main() {
  name=firemotion-macos-arm64.tar.gz
  from=${FIREMOTION_FROM:-https://github.com/firecrawl/firemotion/releases/download/${FIREMOTION_VERSION:-v0.2.0}}
  to=${FIREMOTION_DIR:-$HOME/.firemotion}
  bin=${FIREMOTION_BIN:-$HOME/.local/bin}

  [ "$(uname -s)" = Darwin ] && [ "$(uname -m)" = arm64 ] || fail "Firemotion needs a Mac with Apple silicon for now."
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 15 ] || fail "Firemotion needs macOS 15 or newer."
  # Only replace a folder this script made.
  if [ -e "$to" ] && [ ! -x "$to/firemotion" ]; then fail "$to already exists and isn't Firemotion. Move it, or set FIREMOTION_DIR."; fi
  if [ -e "$bin/firemotion" ] && [ ! -L "$bin/firemotion" ]; then fail "$bin/firemotion already exists and isn't a link. Move it, or set FIREMOTION_BIN."; fi

  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  echo "Downloading Firemotion..."
  curl -fsSL "$from/$name" -o "$tmp/$name" || fail "The download failed."
  curl -fsSL "$from/$name.sha256" -o "$tmp/$name.sha256" || fail "The download failed."
  (cd "$tmp" && shasum -a 256 -c "$name.sha256" >/dev/null 2>&1) || fail "The download is damaged. Try again."
  tar -xzf "$tmp/$name" -C "$tmp"
  "$tmp/firemotion/firemotion" list >/dev/null || fail "Firemotion doesn't start on this Mac."

  mkdir -p "$bin" "$(dirname "$to")"
  rm -rf "$to"
  mv "$tmp/firemotion" "$to"
  ln -sf "$to/firemotion" "$bin/firemotion"

  echo "Installed in $to"
  case ":$PATH:" in
    *":$bin:"*) ;;
    *) echo "Add it to your PATH:  export PATH=\"$bin:\$PATH\"" ;;
  esac
  echo
  echo "Connect your agent:"
  echo "  Claude Code   claude mcp add --scope user firemotion -- $to/firemotion mcp"
  echo "  Codex         codex mcp add firemotion -- $to/firemotion mcp"
  echo "  Any other     command: $to/firemotion   args: mcp"
}

fail() {
  echo "$1" >&2
  exit 1
}

main
