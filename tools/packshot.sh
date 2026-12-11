#!/bin/bash
# tools/packshot.sh <in> <out.png> [tolerance] [x y w h]: flat packshot on white → transparent, framed like the others (no Vision).
set -e; T="$(cd "$(dirname "$0")" && pwd)"; tmp=$(mktemp -d)
sips -s format bmp "$1" --out "$tmp/a.bmp" >/dev/null
node "$T/unwhite.mjs" "$tmp/a.bmp" "$tmp/c.png" "${3:-18}" "${@:4}"
osascript -l JavaScript "$T/frame.js" "$tmp/c.png" "$2" nocut; rm -rf "$tmp"
