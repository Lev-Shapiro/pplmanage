#!/usr/bin/env bash
# PreToolUse hook (matcher: Bash). Inspects the Bash command on stdin and,
# only when it is a `git push`, runs lint + audit + unit tests + build for
# server and client. Exits 2 to block the push if any check fails.
set -uo pipefail

STDIN=$(cat)
COMMAND=$(printf '%s' "$STDIN" | python3 -c "
import json, sys
try:
    d = json.load(sys.stdin)
except Exception:
    print('')
    sys.exit(0)
print(d.get('tool_input', {}).get('command', '') or '')
" 2>/dev/null || echo "")

# Not a git push -> allow the command through without running checks.
if ! printf '%s' "$COMMAND" | grep -qE '(^|[;&|[:space:]])git[[:space:]]+push([[:space:]]|$)'; then
  exit 0
fi

set -e
REPO_ROOT="$(git rev-parse --show-toplevel)"

fail() {
  echo ""
  echo "✗ Pre-push checks FAILED: $1" >&2
  echo "  Fix the issues above and try again." >&2
  exit 2
}

echo "━━━ Pre-push checks ━━━"

echo ""
echo "▶ Server: lint"
(cd "$REPO_ROOT/server" && npm run lint:check) || fail "server lint"

echo ""
echo "▶ Server: audit"
(cd "$REPO_ROOT/server" && npm run audit) || fail "server audit"

echo ""
echo "▶ Server: unit tests"
(cd "$REPO_ROOT/server" && npm test) || fail "server unit tests"

echo ""
echo "▶ Server: build"
(cd "$REPO_ROOT/server" && npm run build) || fail "server build"

echo ""
echo "▶ Client: lint"
(cd "$REPO_ROOT/client" && npm run lint) || fail "client lint"

echo ""
echo "▶ Client: audit"
(cd "$REPO_ROOT/client" && npm run audit) || fail "client audit"

echo ""
echo "▶ Client: build"
(cd "$REPO_ROOT/client" && npm run build) || fail "client build"

echo ""
echo "━━━ All pre-push checks passed ✓ ━━━"
