#!/usr/bin/env bash
# Runs a released tag on the server: deploy/release.sh v0.1.0
# A build or a start that fails leaves, or puts back, the version that was running.
set -euo pipefail
cd "$(dirname "$0")/.."
tag=${1:?usage: deploy/release.sh <tag>}
[ -f .env ] || { echo ".env is missing (see docs/DEPLOY-VPS.md)" >&2; exit 1; }
compose() { RELEASE=$1 docker compose -f deploy/compose.yml "${@:2}"; }
previous=$(docker inspect --format '{{index .Config.Image}}' wrenletters-web-1 2>/dev/null | cut -d: -f2 || true)

git fetch --quiet --tags origin
git checkout --quiet --detach "$tag"
compose "$tag" build
if [ -n "$previous" ]; then
  # The new version may change the database, so there is a copy from just before.
  docker exec wrenletters-web-1 bun -e 'const { Database } = require("bun:sqlite"); const db = new Database("/data/db.sqlite"); db.run("VACUUM INTO ?", ["/data/before-" + process.argv[1] + "-" + Date.now() + ".sqlite"])' "$tag"
fi
if compose "$tag" up --detach --no-build --wait --wait-timeout 90; then
  echo "Running $tag"
  # Copies from before a release go after two weeks, like the daily ones: deleted customer data must not live on in them.
  docker exec wrenletters-web-1 find /data -maxdepth 1 -name 'before-*.sqlite' -mtime +14 -delete || true
  deploy/indexnow.sh || echo "IndexNow could not be told; search engines will find the changes themselves" >&2
  exit 0
fi
compose "$tag" logs --tail 50 >&2
if [ -n "$previous" ] && [ "$previous" != "$tag" ]; then
  echo "$tag did not start; going back to $previous" >&2
  compose "$previous" up --detach --no-build --wait --wait-timeout 90
fi
exit 1
