#!/usr/bin/env bash
# Builds the Elm admin app into src/ui/app.js, which cargo embeds with
# include_str! (cargo never runs Elm). Commit the result. CI rebuilds it and
# fails when the committed file is stale.
#
#   scripts/build-frontend.sh          # optimized, what ships
#   scripts/build-frontend.sh --debug  # Elm's time-travel debugger, for local use only
set -euo pipefail
cd "$(dirname "$0")/.."
scripts/elm-packages.sh
cd frontend
if [ "${1:-}" = "--debug" ]; then
  elm make src/Main.elm --debug --output=../src/ui/app.js
else
  elm make src/Main.elm --optimize --output=../src/ui/app.js
fi
