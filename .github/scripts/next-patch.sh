#!/usr/bin/env bash
set -euo pipefail

# The workflow serializes releases. A retry reuses the tag for its source.
source_sha=$(git rev-parse HEAD)
git fetch --quiet origin '+refs/heads/main:refs/remotes/origin/main' --tags
if ! git merge-base --is-ancestor "$source_sha" origin/main; then
  echo "Release source is no longer on main." >&2
  exit 1
fi

latest_tag=$(git tag --list --sort=-v:refname | sed -nE '/^v[0-9]+\.[0-9]+\.[0-9]+$/{p;q;}')
if [[ -n "$latest_tag" ]]; then
  tagged_commit=$(git rev-parse "$latest_tag^{commit}")
  tagged_source=$(git rev-parse "$tagged_commit^" 2>/dev/null || true)
  if [[ "$source_sha" == "$tagged_commit" || "$source_sha" == "$tagged_source" ]]; then
    echo "tag=$latest_tag" >> "$GITHUB_OUTPUT"
    exit 0
  fi
  if git merge-base --is-ancestor "$source_sha" "$tagged_commit"; then
    echo "A later release already includes this commit."
    exit 0
  fi
fi

manifest_version=$(node -p "require('./package.json').version")
[[ "$manifest_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
base=$(printf '%s\n' "$manifest_version" "${latest_tag#v}" | sort -V | tail -1)
IFS=. read -r major minor patch <<< "$base"
version="$major.$minor.$((patch + 1))"

npm version "$version" --no-git-tag-version --ignore-scripts
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add -- package.json package-lock.json
git commit -m "Release v$version"
tag="v$version"
git tag "$tag"

# Never move main over a newer user push. That push has its own queued release.
if [[ "$(git rev-parse origin/main)" == "$source_sha" ]]; then
  if ! git push --atomic origin HEAD:refs/heads/main "refs/tags/$tag"; then
    git fetch --quiet origin '+refs/heads/main:refs/remotes/origin/main'
    if [[ "$(git rev-parse origin/main)" == "$source_sha" ]]; then exit 1; fi
    git push origin "refs/tags/$tag"
  fi
else
  git push origin "refs/tags/$tag"
fi
echo "tag=$tag" >> "$GITHUB_OUTPUT"
