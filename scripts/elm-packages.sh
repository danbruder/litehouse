#!/usr/bin/env bash
# Puts the Elm packages frontend/elm.json needs into Elm's cache by cloning
# each at its tag. Elm fetches them as GitHub zipballs, which the cloud
# sandbox's proxy refuses and GitHub sometimes answers with 503 in CI; a
# git clone avoids both. Packages already cached are skipped.
set -euo pipefail
cd "$(dirname "$0")/.."
cache="${ELM_HOME:-$HOME/.elm}/0.19.1/packages"
python3 - frontend/elm.json <<'PY' | while read -r name version; do
import json, sys
deps = json.load(open(sys.argv[1]))
for group in ("dependencies", "test-dependencies"):
    for kind in ("direct", "indirect"):
        for name, version in deps[group][kind].items():
            print(name, version)
PY
  dir="$cache/$name/$version"
  [ -d "$dir/src" ] && continue
  mkdir -p "$(dirname "$dir")"
  for attempt in 1 2 3 4; do
    if git -c advice.detachedHead=false clone -q --depth 1 --branch "$version" "https://github.com/$name" "$dir"; then
      break
    fi
    rm -rf "$dir"
    [ "$attempt" = 4 ] && exit 1
    sleep $((attempt * 2))
  done
  rm -rf "$dir/.git"
done
