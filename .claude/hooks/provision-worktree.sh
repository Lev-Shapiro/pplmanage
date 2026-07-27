#!/usr/bin/env bash
# SessionStart: if this session opened inside a worktree, make it build-ready (idempotent).
# Covers native EnterWorktree, `Agent isolation:"worktree"`, and manual `git worktree add`.
# No-op for the main checkout.
set -u
case "$PWD" in
  */.claude/worktrees/*) ;;
  *) exit 0 ;;
esac
bash .claude/scripts/worktree.sh provision . >/dev/null 2>&1 || true
