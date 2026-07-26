---
name: finishing-feature
description: Use the moment a feature or change is complete and you are about to declare it done — verify it in the running browser, then push and open a PR to development. Keywords: done, finished, complete, ship it, ready, verify in browser, open PR, raise PR.
---

# Finishing a Feature

When you believe a feature is complete, run this before saying "done" — on your own, without being asked.

## 1. Verify it works in the browser

The dev stack is already running (client `:3000`, api `:4242` — started by the SessionStart hook). If a server route or DTO changed, the regen hook has already re-exported the spec, regenerated the Orval client, cleared `.next`, and restarted the client.

- Use the `preview_*` tools: open `http://localhost:3000`, navigate to the surface you changed.
- Exercise the **golden path and the obvious edge cases** for the change — not just that the page loads.
- Check `preview_console_logs` and `preview_network` for errors. Capture a `preview_screenshot` as proof.
- If anything is broken, fix it and re-verify. Do **not** continue until it actually works. Never claim success you didn't observe.

> Note: `api-dev` runs `nest start` (no watch), so changes to server *logic* (not just route/DTO shape) only take effect after `docker compose restart api-dev`. Restart it if a server-behavior change isn't reflected.

## 2. Push and open a PR to `development`

The user has pre-authorized this — do it automatically once verification passes.

- Commit any uncommitted work with a concise message focused on the *why*.
- Push the current branch (the pre-push hook runs lint + audit + unit tests + build — fix failures, never `--no-verify`).
- Open a PR targeting `development`:
  ```bash
  gh pr create --base development --title "<short title>" --body "<summary + test plan>"
  ```
- If a PR for this branch → `development` already exists, the push is enough — report the existing PR URL.
- Return the PR URL to the user.
