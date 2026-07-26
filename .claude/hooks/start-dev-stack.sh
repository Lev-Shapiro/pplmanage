#!/usr/bin/env bash
# SessionStart: bring up the dev Docker stack in the background if it isn't
# already running, so it's ready while you work. Idempotent and non-blocking
# (registered async in .claude/settings.json).
set -u

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# The dev singleton always represents the MAIN checkout, never a worktree, so a session
# opened in a worktree doesn't rebuild the dev stack from that worktree's source.
COMMON="$(git -C "$REPO_ROOT" rev-parse --git-common-dir 2>/dev/null || echo "")"
case "$COMMON" in
  /*) MAIN="$(dirname "$COMMON")" ;;
  "") MAIN="$REPO_ROOT" ;;
  *)  MAIN="$(cd "$REPO_ROOT" && cd "$COMMON" && cd .. && pwd)" ;;
esac
cd "$MAIN" || exit 0

# Already up? nothing to do.
if docker ps --format '{{.Names}}' 2>/dev/null | grep -q 'client-dev'; then
  exit 0
fi

# Regenerate env files (make target; touches config/ internally) then start the
# dev profile detached, building images as `make dev` does.
make gen-envs >/dev/null 2>&1 || true
docker compose --profile dev up --build -d >/dev/null 2>&1 || true
