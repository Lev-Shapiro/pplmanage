---
name: worktree
description: Use when starting a new parallel piece of work that must be isolated from other concurrent Claude sessions — creates a per-session git worktree on its own feat/ branch off development, symlinks node_modules, and switches the session into it. Triggers - "start a worktree", "isolate this work", "/worktree <name>", "new feature branch worktree".
---

# Worktree spin-up

Give the current session an isolated worktree so concurrent sessions never corrupt each
other's compiles, and the result is one clean feature branch / PR.

## Steps

1. Pick a short kebab-case `<name>` from the user's request (e.g. "fix streak counter" →
   `streak-counter`). If the user gave one, use it.
2. Create + provision the worktree from the MAIN checkout:
   - Run: `make worktree NEW=<name>`
   - This adds `.claude/worktrees/<name>` on `feat/<name>` off `development`, symlinks
     client/server node_modules, and materializes the generated Prisma/Orval clients. If
     it errors that the worktree exists, pick another name.
3. Switch this session in: call the `EnterWorktree` tool with
   `path=.claude/worktrees/<name>`.
4. Tell the user they are now isolated on `feat/<name>`, and that the normal flow applies:
   edit → `debugger`/`tech-lead`/`engineer` → `app-session` + `qa-verifier` run the app in
   a free slot built from this worktree → push and open a PR into `development`.

## Notes

- node_modules is **symlinked** to the main checkout. If you change dependencies
  (package.json / lockfile), re-run `.claude/scripts/worktree.sh provision .` — it detects
  the drift and swaps that package to a real isolated install so you never corrupt main's
  store.
- Tear down when done: `make worktree-rm NAME=<name>` (or `make worktree-prune` after the
  branch merges).
