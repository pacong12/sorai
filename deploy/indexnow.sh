#!/usr/bin/env bash
# Tells Bing, Yandex, Naver and the others behind IndexNow which pages to read again. Google does not take part.
# deploy/release.sh runs it after every release; a failure only means they find the changes later.
set -euo pipefail
cd "$(dirname "$0")/.."
key=$(sed -nE 's/.*indexNowKey: "([0-9a-f]+)".*/\1/p' src/config/brand.ts)
urls=$(curl -fsS --max-time 20 "http://127.0.0.1:${APP_PORT:-3030}/sitemap.xml" | grep -oE '<loc>[^<]+' | sed 's/<loc>//')
host=$(head -n 1 <<<"$urls" | cut -d/ -f3)
list=$(sed 's/.*/"&"/' <<<"$urls" | paste -sd, -)
status=$(printf '{"host":"%s","key":"%s","urlList":[%s]}' "$host" "$key" "$list" |
  curl -sS --max-time 30 -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json; charset=utf-8' --data-binary @- https://api.indexnow.org/indexnow)
echo "IndexNow answered $status for $(wc -l <<<"$urls" | tr -d ' ') pages of $host"
