#!/usr/bin/env bash
set -euo pipefail

npm pack --ignore-scripts --json > "$RUNNER_TEMP/pack.json"
archive=$(jq -er '.[0].filename' "$RUNNER_TEMP/pack.json")
integrity=$(jq -er '.[0].integrity' "$RUNNER_TEMP/pack.json")
name=$(jq -er '.[0].name' "$RUNNER_TEMP/pack.json")
version=$(jq -er '.[0].version' "$RUNNER_TEMP/pack.json")
[[ "v$version" == "$RELEASE_TAG" ]]
metadata="$RUNNER_TEMP/npm-version.json"
for attempt in {0..40}; do
  status=$(curl -sS --retry 2 --max-time 20 -o "$metadata" -w '%{http_code}' \
    "https://registry.npmjs.org/$name/$version?check=$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT-$attempt")
  case "$status" in
    200)
      [[ "$(jq -er '.dist.integrity' "$metadata")" == "$integrity" ]] || { echo "Published tarball differs." >&2; exit 1; }
      echo "Verified $name@$version"
      exit 0 ;;
    404)
      if [[ "$attempt" == 0 ]]; then npm publish "./$archive" --access public --provenance --ignore-scripts; fi ;;
    *) echo "Unexpected registry status $status" >&2; exit 1 ;;
  esac
  sleep 10
done
echo "Could not verify $name@$version." >&2
exit 1
