#!/usr/bin/env bash
set -euo pipefail

BASE="${BASE_URL:-http://localhost:3001}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

fail() {
  echo "FAIL: $1" >&2
  exit 1
}

check_status() {
  local name="$1" expected="$2" url="$3"
  local actual
  actual="$(curl -sS --max-time 10 -o "$TMP/$name.body" -w '%{http_code}' "$url")"
  if [ "$actual" != "$expected" ]; then
    echo "FAIL: $name expected $expected got $actual" >&2
    echo "URL: $url" >&2
    exit 1
  fi
  echo "ok: $name ($actual)"
}

check_json() {
  local name="$1" file="$2" expression="$3"
  if ! node -e "$expression" "$file"; then
    fail "$name JSON assertion failed"
  fi
  echo "ok: $name JSON"
}

check_status api-list 200 "$BASE/api/v1/jobs"
check_json api-list "$TMP/api-list.body" 'const j=require("fs").readFileSync(process.argv[1],"utf8"); const p=JSON.parse(j); if(!Array.isArray(p.data)||!p.pagination||typeof p.pagination.limit!=="number") process.exit(1);'

check_status api-search 200 "$BASE/api/v1/jobs?q=python"
check_status api-missing 404 "$BASE/api/v1/jobs/not-a-job"
check_status api-limit-small 400 "$BASE/api/v1/jobs?limit=0"
check_status api-limit-large 400 "$BASE/api/v1/jobs?limit=101"
check_status api-bad-cursor 400 "$BASE/api/v1/jobs?cursor=not-a-cursor"
check_status jobs-list 200 "$BASE/jobs"
check_status jobs-missing 404 "$BASE/jobs/not-a-job"
check_status robots 200 "$BASE/robots.txt"
check_status openapi 200 "$BASE/openapi.json"
check_status admin-disabled 404 "$BASE/admin"

if [ "${REQUIRE_SECURITY_HEADERS:-0}" = "1" ]; then
  HEADERS="$(mktemp)"
  curl -sS --max-time 10 -D "$HEADERS" -o /dev/null "$BASE/api/v1/jobs"
  grep -qi '^x-content-type-options: nosniff' "$HEADERS" || fail "missing X-Content-Type-Options"
  grep -qi '^x-frame-options: DENY' "$HEADERS" || fail "missing X-Frame-Options"
  grep -qi '^referrer-policy: strict-origin-when-cross-origin' "$HEADERS" || fail "missing Referrer-Policy"
  rm -f "$HEADERS"
  echo "ok: security headers"
else
  echo "skip: security headers (set REQUIRE_SECURITY_HEADERS=1 for built preview)"
fi

if ! grep -q 'Allow: /' "$TMP/robots.body"; then
  fail "robots.txt does not allow /"
fi

if ! grep -q '/api/v1/jobs' "$TMP/openapi.body"; then
  fail "openapi.json is missing /api/v1/jobs"
fi

echo "Smoke test passed: $BASE"