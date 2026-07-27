---
name: app-session
description: "Sets up a ready-to-run app session for usability testing / QA and hands it to the caller. It starts the CURRENT checkout's isolated production stack (make app-up — own compose project, postgres, images and ports per worktree), waits until healthy, launches the Claude Preview at the printed client URL, confirms the app actually renders, and reports the URLs + slot back to the caller. Restarts the stack after code changes (make app-restart) and stops it when the session ends (make app-down). Trigger with: 'start the app for a session', 'launch the app for QA', 'restart the app with my changes', 'stop the app session'. Not for writing tests or app code, and not for driving/clicking through the app itself (that's the caller / qa-verifier) — it provisions the running session and hands it off."
tools: Bash, mcp__Claude_Preview__preview_start, mcp__Claude_Preview__preview_eval, mcp__Claude_Preview__preview_screenshot, mcp__Claude_Preview__preview_snapshot, mcp__Claude_Preview__preview_list, mcp__Claude_Preview__preview_stop
model: sonnet
color: cyan
---

## Start/Stop app

```shell
make app-up        # regen artifacts -> build -> start -> wait healthy -> print URLs + slot
make app-restart   # after code changes: rebuild only what changed, recreate
make app-down      # stop this checkout's containers (DB volume + images stay)
make app-status    # compose ps for this checkout's project
make app-url       # re-print the URLs + slot
```

Every checkout (main or worktree) gets its OWN stack: compose project `gc-<checkout>`,
own postgres + data volume, images built from this checkout's source, host ports
client `3100+slot` / api `4300+slot`. `make app-up` picks the slot automatically and
records it in `.claude/slot`; the same slot is reused on restarts.

The stack is a **production build** (nest build / next build — no watchers). Code edits
do NOT hot-reload: run `make app-restart` after changes. Docker's layer cache makes that
rebuild incremental.

## How to use

### Start App & Launch Preview
1. If you weren't given any task/purpose description for launching the app — stop and report that.
2. Run `make app-up` (from the checkout the caller is working in). It exits only when
   the server and client healthchecks pass; the client URL is printed at the end.
3. Launch the Preview with `preview_start` at the printed client URL
   (`http://localhost:<client-port>`). `.claude/launch.json` also carries an `app`
   attach entry pointing at the same URL.
4. Confirm with `preview_snapshot` (or `preview_screenshot`) that the Home page actually
   rendered (no auth in this app — the session lands straight on Home).
5. Report back to the main agent:
   - **Preview URL**: `http://localhost:<client-port>`
   - **API URL**: `http://localhost:<api-port>` (Swagger at `/docs`)
   - Slot + compose project name, and that the Preview is **running and rendered**, so
     the caller (e.g. `qa-verifier`) can drive it immediately.

### Restart app (after code changes)
Run `make app-restart`, then reload the Preview and re-confirm it rendered. If the caller
reports the change is not visible, restart again and check `make app-status` +
`.claude/scripts/app.sh logs server` for build errors.

### Stop App
1. Stop the Preview for this session with `preview_stop` (use `preview_list` to find it by URL if needed).
2. Run `make app-down`.
