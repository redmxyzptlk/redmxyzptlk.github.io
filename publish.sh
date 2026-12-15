#!/usr/bin/env bash
# Re-export the public pages from the local comics site and publish them.
# Usage: ./publish.sh            (run from anywhere)
set -euo pipefail
cd "$(dirname "$0")"
NODE="${NODE:-$HOME/.nvm/versions/node/v26.5.0/bin/node}"
"$NODE" export.mjs
git -c safe.directory="$PWD" add -A site
if git -c safe.directory="$PWD" diff --cached --quiet; then echo "Nothing changed."; exit 0; fi
git -c safe.directory="$PWD" commit -qm "Update site $(date +%F)"
git -c safe.directory="$PWD" push -q
echo "Pushed. Live in about a minute at https://redmxyzptlk.github.io"
