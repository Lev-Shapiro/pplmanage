---
name: worktree
description: Use when starting a new parallel piece of work that must be isolated from other concurrent Claude sessions — creates a per-session git worktree on its own feat/ branch off main, provisions node_modules + generated artifacts, and switches the session into it. Triggers - "start a worktree", "isolate this work", "/worktree <name>", "new feature branch worktree".
---

# Worktree spin-up

Give the current session an isolated worktree with its own Docker app stack so concurrent
sessions never corrupt each other's builds, and the result is one clean feature branch/PR.

## Steps

1. Pick a short kebab-case `<name>` from the user's request (e.g. "fix streak counter" →
   `streak-counter`). If the user gave one, use it. Lowercase letters/digits/dashes only —
   the name becomes the Docker compose project `gc-<name>`.
2. Create + provision the worktree from the MAIN checkout:
   - Run: `make worktree NEW=<name>`
   - This adds `.claude/worktrees/<name>` on `feat/<name>` off `main`, symlinks/clones
     node_modules, and materializes the generated Prisma client, OpenAPI spec and Orval
     client. If it errors that the worktree exists, pick another name.
3. Switch this session in: call the `EnterWorktree` tool with
   `path=.claude/worktrees/<name>`.
4. Start this worktree's own app stack: `make app-up`. It builds the server and client as
   production images from THIS worktree's source (own postgres + data, ports printed:
   client `3100+slot`, api `4300+slot`) and writes `.claude/launch.json` so the Preview
   attaches to it. After code changes, `make app-restart` rebuilds only what changed.
5. Tell the user they are now isolated on `feat/<name>`, and that the normal flow applies:
   `debugger` → `tech-lead`/`engineer` → `app-session` + `qa-verifier` against this
   worktree's stack → `make app-e2e` → push and open a PR.

## Notes

- server/node_modules is **symlinked** to the main checkout; client and e2e are
  copy-on-write clones. If you change dependencies (package.json / lockfile), re-run
  `.claude/scripts/worktree.sh provision .` — it detects the drift and swaps that package
  to a real isolated install so you never corrupt main's store.
- The app stack is a **production build** (no watch mode): server changes need
  `make app-restart` to show up. That is the point — near-zero idle CPU, so many
  parallel worktrees can run at once.
- Tear down when done: `make worktree-rm NAME=<name>` — it destroys the worktree's
  containers, volumes and images too. Reap stale ones with `make worktree-prune`.
