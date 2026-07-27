# Globalcloud

A NestJS server + Next.js client, run together via Docker Compose.

## Getting Started

Prerequisites: Docker, Node.js.

1. Install dependencies:
   ```
   cd server && npm install
   cd ../client && npm install
   ```
2. Bootstrap generated artifacts (Prisma client, database migrations, OpenAPI spec, Orval client) once:
   ```
   make bootstrap
   ```
3. Start the dev stack:
   ```
   make dev
   ```
4. Run the end-to-end test suite:
   ```
   make e2e
   ```

`make dev` and `make e2e` both run `bootstrap` first, so generated artifacts stay in sync automatically.

## Parallel sessions (worktrees + built app stacks)

Concurrent feature work (e.g. parallel AI agent sessions) is isolated per worktree, each
with its own Docker stack built from that worktree's source:

1. `make worktree NEW=<name>` — creates `.claude/worktrees/<name>` on `feat/<name>`,
   provisions node_modules (symlink/copy-on-write from main) and generated artifacts.
2. From inside the worktree, `make app-up` — builds server + client as **production
   images** (no watch mode) in an isolated compose project `gc-<name>` with its own
   postgres; host ports are slot-assigned (client `3100+slot`, api `4300+slot`) and
   printed on success. `make app-restart` rebuilds after code changes, `make app-e2e`
   runs the Playwright suite against it, `make app-down` stops it.
3. `make worktree-rm NAME=<name>` — tears down the stack (containers, volumes, images)
   and removes the worktree; `make worktree-prune` reaps leftovers of merged branches.

The main checkout can use the same flow (`make app-up`) when you want a low-CPU built app
instead of the watch-mode `make dev` stack; both can run at the same time.
