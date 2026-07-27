# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Secrets / config firewall

Never read, edit, or traverse the repo-root `config/` dir (a PreToolUse hook also blocks this; the app source dir `server/src/shared/config/` is fine). Instead, infer variables from `process.env.*`.

## Verification hooks

- **Pre-push** (`.claude/hooks/pre-push-checks.sh`): lint + `npm audit` + unit tests + build for server, lint + `npm audit` + build for client. Blocks `git push` on any failure.

## Specialists

- `app-session` — sets up a ready-to-run app session for usability testing and hands it to the caller.
- `debugger` — turns a problem into the smallest failing test. Invoke in **orchestrated mode** ("return the test, do not chain") when you own the next handoff. Server bugs → jest unit test. Client/UI bugs → Playwright e2e, built from the student's observations.
- `tech-lead` — owns the fix once a failing test exists. Diagnoses root cause, delegates implementation to `engineer`. The ONLY agent that may call `engineer`. Verifies green. Hand it the test path, the assertion, the observed failure, and the suspected files — nothing more.
- `qa-verifier` — the objective QA gate. Drives the already-authenticated `app-session` Preview, runs the acceptance checks it derives from the task + diff, captures evidence (screenshots / network / console), and returns a PASS/FAIL/BLOCKED verdict + report. Live verification — NOT durable tests (`debugger`) and NOT felt human experience (`student-user`). Receive-and-drive only: never starts/stops the app or logs in.

## Parallel sessions

Isolate concurrent work in a per-session worktree so sessions don't corrupt each other's
builds: `/worktree <name>` (or `make worktree NEW=<name>`). Tear down with `make
worktree-rm NAME=<name>`; reap stale ones with `make worktree-prune`. See the `worktree`
skill for the full workflow.

Each checkout (main or worktree) runs its own isolated app stack: `make app-up` builds
the server and client as **production images from that checkout's source** (own compose
project `gc-<name>`, own postgres, ports client `3100+slot` / api `4300+slot`) — no watch
mode, near-zero idle CPU, so many worktrees run side by side. After code changes run
`make app-restart` (no hot reload); `make app-e2e` runs Playwright against that stack.

# Hard rules
1. Author files with the editor/Write tool, never a shell heredoc (cat <<EOF, echo >).
2. Never put a heredoc or any multi-line shell inside a parallel tool-call batch; if unavoidable, issue it as a single solo call.
3. Any UI change must be accompanied with a check in **both light and dark modes.** (screenshot, see everything's great)
4. **Never write code comments.** Self-documenting names are the only documentation. The rare exception: a single short line when the *why* is a hidden constraint, a subtle invariant, or a workaround for a known external bug — never to explain what the code does.
5. Every task that modifies anyhow the behaviour of the app through code (feature/improvement/fix) **must**:
- Run `debugger` agent to create the smallest failing test upon which the `tech-lead` shall base his fix.
- Run `tech-lead` to implement any code modifications.
- Run `app-session` that will setup the environment ready for testing including setting up any necessary prerequisites for the test-account (find or creates one).
- Run `qa-verifier` against the launched (authenticated) session to verify the change actually works; it returns a PASS/FAIL/BLOCKED verdict + report. On FAIL, loop back to `tech-lead`; on BLOCKED, fix the prerequisite (e.g. restart via `app-session`) and re-run.

