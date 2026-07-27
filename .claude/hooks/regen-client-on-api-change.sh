#!/usr/bin/env bash
# PostToolUse (Write|Edit): when a server route (*.controller.ts) or a DTO
# changes, propagate the new API shape to the client:
#   1. re-export the OpenAPI spec from current server source (Orval's input —
#      the running server uses `nest start` with no watch, so the static
#      /swagger/swagger.json is stale until we re-export it)
#   2. regenerate the Orval client from the fresh spec
#   3. rm -rf .next so Next fully rebuilds with the new bindings
#   4. restart the client to load the changes
#
# Runs async (see .claude/settings.json). A short debounce coalesces a burst of
# edits into a single regen so we don't restart the client once per file.
set -u

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$REPO_ROOT" || exit 0

# Only the main checkout runs the hot dev stack this hook restarts; worktree
# slots are production builds refreshed via `make app-restart` instead.
[ "$(git rev-parse --git-dir 2>/dev/null)" = "$(git rev-parse --git-common-dir 2>/dev/null)" ] || exit 0

FILE_PATH=$(cat | python3 -c "
import json, sys
try:
    d = json.load(sys.stdin)
except Exception:
    print(''); sys.exit(0)
inp = d.get('tool_input', {})
print(inp.get('file_path', '') or inp.get('path', ''))
" 2>/dev/null || echo "")

# Only react to server routes or DTOs.
echo "$FILE_PATH" | grep -qE 'server/src/.*(\.controller\.ts|\.dto\.ts|/dto/.*\.ts)$' || exit 0

# Nothing to do if the dev stack isn't running.
docker ps --format '{{.Names}}' 2>/dev/null | grep -q 'client' || exit 0
docker ps --format '{{.Names}}' 2>/dev/null | grep -q 'server' || exit 0

# Debounce: coalesce a burst of edits — whoever writes the last stamp wins.
MARKER="${TMPDIR:-/tmp}/dopus-orval-regen.stamp"
STAMP="$(date +%s%N)"
echo "$STAMP" > "$MARKER"
sleep 3
[ "$(cat "$MARKER" 2>/dev/null)" = "$STAMP" ] || exit 0

docker compose exec -T server npm run export:openapi >/dev/null 2>&1 || true
docker compose exec -T client npm run generate:api >/dev/null 2>&1 || true
docker compose exec -T client rm -rf .next >/dev/null 2>&1 || true
docker compose restart client >/dev/null 2>&1 || true
