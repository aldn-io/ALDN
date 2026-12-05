#!/usr/bin/env bash
# Runs an image and checks that it serves the site, as CI does before pushing it.
#   scripts/smoke-test.sh <image> [commit]
# With a commit, /version must report that image and that commit.
set -euo pipefail

image=${1:?usage: scripts/smoke-test.sh <image> [commit]}
commit=${2:-}
name="aldn-smoke-$$"
base="http://127.0.0.1:3000"

docker run -d --name "$name" -p 127.0.0.1:3000:3000 "$image" >/dev/null
cleanup() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    echo "--- container logs"
    docker logs "$name" 2>&1 | tail -50
  fi
  docker rm -f "$name" >/dev/null 2>&1 || true
}
trap cleanup EXIT

fail() {
  echo "FAIL: $*" >&2
  exit 1
}

# The server is up when /version answers.
for _ in $(seq 1 30); do
  curl -fs "$base/version" >/dev/null && break
  sleep 1
done
version=$(curl -fs "$base/version") || fail "/version does not answer"
echo "/version: $version"
if [ -n "$commit" ]; then
  [[ $version == *"\"image\":\"$image\""* ]] || fail "/version does not report image $image"
  [[ $version == *"\"commit\":\"$commit\""* ]] || fail "/version does not report commit $commit"
fi

# / sends each browser to its language, with a relative Location so it works behind any proxy.
for case in "fr-FR,fr;q=0.9 /fr" "en-US,en;q=0.9 /en" "de-DE /en"; do
  header=${case% *}
  want=${case##* }
  headers=$(curl -s -D - -o /dev/null -H "Accept-Language: $header" "$base/" | tr -d '\r')
  status=$(head -1 <<<"$headers" | cut -d' ' -f2)
  location=$(grep -i '^location:' <<<"$headers" | cut -d' ' -f2- || true)
  [[ $status == 307 && $location == "$want" ]] ||
    fail "/ with Accept-Language: $header gave $status to '$location', want 307 to $want"
done

# Both pages render in their language, and static files are served.
for lang in en fr; do
  curl -fs "$base/$lang" | grep -q "<html lang=\"$lang\"" || fail "/$lang is not a $lang page"
done
curl -fs -o /dev/null "$base/icon.svg" || fail "/icon.svg is missing"
script=$(curl -fs "$base/en" | grep -o '/_next/static/[^"]*\.js' | head -1)
[ -n "$script" ] || fail "/en links no script"
curl -fs -o /dev/null "$base$script" || fail "$script is missing"

echo "OK: $image serves the site"
