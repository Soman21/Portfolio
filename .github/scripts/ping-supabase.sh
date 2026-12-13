#!/usr/bin/env bash
# Reads one row from the database so Supabase sees real activity and doesn't pause the project.
# The URL and public key are read from site/config.js, so nothing needs setting up.
set -euo pipefail
CONFIG="${CONFIG_FILE:-site/config.js}"
URL="${SUPABASE_URL:-$(grep -oE 'https://[a-z0-9]+\.supabase\.co' "$CONFIG" | head -1 || true)}"
KEY="${SUPABASE_KEY:-$(grep -oE 'sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+' "$CONFIG" | head -1 || true)}"
if [ -z "$URL" ] || [ -z "$KEY" ]; then
  echo "::error::Could not find the Supabase URL and public key in $CONFIG"; exit 1
fi
code=000
for attempt in 1 2 3; do
  code=$(curl -s -o /tmp/ping.json -w '%{http_code}' --max-time 30 \
    "$URL/rest/v1/site?select=key&limit=1" -H "apikey: $KEY" || true)
  code="${code:-000}"
  [ "$code" = "200" ] && break
  if [ "$attempt" -lt 3 ]; then
    echo "Attempt $attempt: HTTP $code, retrying in ${RETRY_WAIT:-20}s"; sleep "${RETRY_WAIT:-20}"
  fi
done
if [ "$code" != "200" ]; then
  echo "::error::Supabase answered HTTP $code. If the project is already paused, open the Supabase dashboard and click Resume project."
  exit 1
fi
echo "Supabase is awake (HTTP 200): $(cat /tmp/ping.json)"
