#!/usr/bin/env bash
# worktree.sh — per-session git worktrees for parallel Claude sessions.
#
#   provision [DIR]      make DIR build-ready: node_modules + generated artifacts (idempotent)
#   create  NAME [BASE]  add .claude/worktrees/NAME on feat/NAME off BASE (default main)
#   rm      NAME [--force]   destroy NAME's app stack, remove worktree + branch (if merged)
#   prune   [--apply]    report (with --apply remove) merged worktrees and orphaned
#                        gc-* docker projects/volumes
#
# Host node_modules: server is symlinked to the main checkout (nest/webpack follow it;
# server/.gitignore's `/node_modules` pattern also matches a symlink). client and e2e are
# cloned copy-on-write (`cp -c` on APFS) — Next rejects a node_modules symlink pointing
# out of the project root, and the root .gitignore's dir-only `node_modules/` pattern
# would leave an e2e symlink visible as untracked. A lockfile drift vs. main
# auto-materializes a real isolated install instead.
set -euo pipefail

WT_SUBDIR=".claude/worktrees"
PLACEHOLDER_DB_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"

die() { echo "worktree: $*" >&2; exit 1; }

resolve_main() {
  local d="${1:-$PWD}" common
  common="$(git -C "$d" rev-parse --git-common-dir)"
  case "$common" in
    /*) : ;;
    *)  common="$(cd "$d" && cd "$common" && pwd)" ;;
  esac
  dirname "$common"
}

ensure_pkg_modules() {  # dir main pkg mode(link|clone)
  local dir="$1" main="$2" pkg="$3" mode="$4" target link
  [ -d "$dir/$pkg" ] || return 0
  target="$main/$pkg/node_modules"
  link="$dir/$pkg/node_modules"
  if [ ! -d "$target" ]; then
    echo "worktree: WARN $target missing — run 'npm install' in main/$pkg" >&2
    return 0
  fi
  if [ -f "$dir/$pkg/package-lock.json" ] && [ -f "$main/$pkg/package-lock.json" ] \
     && ! cmp -s "$dir/$pkg/package-lock.json" "$main/$pkg/package-lock.json"; then
    if [ -L "$link" ] || [ ! -e "$link" ]; then
      echo "worktree: $pkg lockfile differs from main — installing isolated node_modules"
      rm -f "$link"
      ( cd "$dir/$pkg" && npm ci )
    fi
    return 0
  fi
  if [ "$mode" = clone ]; then
    [ -L "$link" ] && rm -f "$link"
    if [ ! -d "$link" ]; then
      cp -cR "$target" "$link" 2>/dev/null || cp -R "$target" "$link"
      echo "worktree: cloned $pkg/node_modules"
    fi
  elif [ ! -e "$link" ]; then
    ln -s "$target" "$link"
    echo "worktree: linked $pkg/node_modules -> $target"
  fi
}

provision() {
  local dir main
  dir="$(cd "${1:-$PWD}" && pwd)"
  main="$(resolve_main "$dir")"
  [ "$dir" = "$main" ] && { echo "worktree: $dir is the main checkout — nothing to provision"; return 0; }

  ensure_pkg_modules "$dir" "$main" server link
  ensure_pkg_modules "$dir" "$main" client clone
  ensure_pkg_modules "$dir" "$main" e2e clone

  if [ -d "$dir/server/node_modules" ]; then
    if [ ! -d "$dir/server/src/generated/prisma" ]; then
      echo "worktree: generating server prisma client"
      ( cd "$dir/server" && DATABASE_URL="$PLACEHOLDER_DB_URL" npx prisma generate >/dev/null )
    fi
    if [ ! -f "$dir/swagger/swagger.json" ]; then
      echo "worktree: exporting OpenAPI spec"
      ( cd "$dir/server" && DATABASE_URL="$PLACEHOLDER_DB_URL" npm run -s export:openapi >/dev/null )
    fi
  fi
  if [ -d "$dir/client/node_modules" ] && [ ! -d "$dir/client/src/api" ] && [ -f "$dir/swagger/swagger.json" ]; then
    echo "worktree: generating Orval client"
    ( cd "$dir/client" && npm run -s generate:api >/dev/null )
  fi
  echo "worktree: $dir is build-ready"
}

create() {
  local name="${1:?usage: worktree.sh create NAME [BASE]}" base="${2:-main}" main wt branch
  case "$name" in
    main) die "'main' is reserved";;
    *[!a-z0-9-]*|-*|'') die "invalid name '$name' (lowercase letters/digits/dashes, not starting with a dash)";;
  esac
  main="$(resolve_main)"
  wt="$main/$WT_SUBDIR/$name"
  branch="feat/$name"
  [ -e "$wt" ] && die "$wt already exists"
  git -C "$main" worktree add "$wt" -b "$branch" "$base"
  provision "$wt"
  echo
  echo "worktree ready: $wt   (branch $branch off $base)"
  echo "enter it: EnterWorktree path=$WT_SUBDIR/$name   then: make app-up"
}

destroy_stack() {  # worktree-path
  local wt="$1"
  if [ -x "$wt/.claude/scripts/app.sh" ]; then
    ( cd "$wt" && ./.claude/scripts/app.sh destroy ) >/dev/null 2>&1 || true
  fi
}

_remove_wt() {  # path branch [--force]
  local wt="$1" branch="$2" force="${3:-}" main
  main="$(resolve_main)"
  echo "  destroying app stack for $(basename "$wt")"
  destroy_stack "$wt"
  if [ "$force" = "--force" ]; then
    git -C "$main" worktree remove --force "$wt"
    git -C "$main" branch -D "$branch" 2>/dev/null || true
  else
    git -C "$main" worktree remove "$wt"
    git -C "$main" branch -d "$branch" 2>/dev/null \
      || echo "  branch $branch kept (not merged) — rerun with FORCE=1 to delete"
  fi
}

remove() {
  local name="" force="" a
  for a in "$@"; do case "$a" in --force) force="--force";; *) name="$a";; esac; done
  [ -n "$name" ] || die "usage: worktree.sh rm NAME [--force]"
  local main wt branch
  main="$(resolve_main)"
  wt="$main/$WT_SUBDIR/$name"
  [ -d "$wt" ] || die "$wt not found"
  branch="$(git -C "$wt" symbolic-ref --short HEAD 2>/dev/null || echo "feat/$name")"
  _remove_wt "$wt" "$branch" "$force"
  echo "worktree: removed $name"
}

prune() {
  local apply="" main wt_root d name branch dirty unpushed merged locked p vol
  [ "${1:-}" = "--apply" ] && apply=1
  main="$(resolve_main)"
  wt_root="$main/$WT_SUBDIR"
  git -C "$main" worktree prune
  echo "== worktrees =="
  for d in "$wt_root"/*/; do
    [ -d "$d" ] || continue
    d="${d%/}"; name="$(basename "$d")"
    git -C "$main" worktree list --porcelain | grep -qx "worktree $d" || continue
    locked=""
    git -C "$main" worktree list --porcelain | grep -A3 -x "worktree $d" | grep -q '^locked' && locked=1
    branch="$(git -C "$d" symbolic-ref --short HEAD 2>/dev/null || echo '?')"
    dirty="$(git -C "$d" status --porcelain)"
    unpushed="$(git -C "$d" log --branches --not --remotes --oneline 2>/dev/null || true)"
    merged=""
    git -C "$main" branch --merged main --format='%(refname:short)' \
      | grep -qx "$branch" && merged=1
    if   [ -n "$locked" ];   then printf '  %-30s %s\n' "$name" "LOCKED (live session? keep)"
    elif [ -n "$dirty" ];    then printf '  %-30s %s\n' "$name" "DIRTY (keep)"
    elif [ -n "$unpushed" ]; then printf '  %-30s %s\n' "$name" "UNPUSHED commits (keep)"
    elif [ -n "$merged" ];   then printf '  %-30s %s\n' "$name" "merged → removable"
                                  if [ -n "$apply" ]; then _remove_wt "$d" "$branch" "--force"; fi
    else printf '  %-30s %s\n' "$name" "branch $branch not merged (keep)"
    fi
  done
  echo "== docker projects (gc-*) =="
  docker ps -a --format '{{.Label "com.docker.compose.project"}}' 2>/dev/null \
    | sort -u | grep '^gc-' \
    | while read -r p; do
        name="${p#gc-}"
        [ "$name" = "main" ] && continue
        [ -d "$wt_root/$name" ] && continue
        echo "  project $p has no worktree → orphaned"
        if [ -n "$apply" ]; then
          CLIENT_PORT=0 API_PORT=0 docker compose -p "$p" -f "$main/docker-compose.slot.yml" down -v --rmi local >/dev/null 2>&1 || true
        fi
      done || true
  docker volume ls --format '{{.Name}}' 2>/dev/null | grep '^gc-.*_slot_pg_data$' \
    | while read -r vol; do
        p="${vol%_slot_pg_data}"
        name="${p#gc-}"
        [ "$name" = "main" ] && continue
        [ -d "$wt_root/$name" ] && continue
        if [ -z "$(docker ps -q --filter volume="$vol")" ]; then
          echo "  volume $vol orphaned"
          [ -n "$apply" ] && docker volume rm "$vol" >/dev/null 2>&1 || true
        fi
      done || true
}

case "${1:-}" in
  provision) shift; provision "$@";;
  create)    shift; create "$@";;
  rm)        shift; remove "$@";;
  prune)     shift; prune "$@";;
  *) die "usage: worktree.sh {provision|create|rm|prune} ...";;
esac
