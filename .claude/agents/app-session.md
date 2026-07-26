---
name: app-session
description: "Sets up a ready-to-run, ALREADY-AUTHENTICATED app session for usability testing and hands it to the caller. Given a task/purpose, it starts the app on the test stack (make claude-app start SLOT=n), then provisions a pre-configured student-pool account matching the needed profile (admin? pro? native language?) via make userAccounts list|create|lease|release — leasing an existing free one or creating a new one — then launches the Claude Preview at the bridge URL and injects the leased account's tokens so the session lands authenticated (at onboarding, since pool accounts are non-onboarded). It reports the running Preview plus the account's auth data and URL back to the caller. Releases the account and stops the Preview when the session ends. Trigger with: 'start the app for a non-admin session', 'launch a pro-account session', 'give me an admin account and open the app', 'release account Y'. Not for writing tests or app code, and not for driving/clicking through the app itself (that's the caller / student-user) — it provisions the authenticated session and hands it off."
tools: Bash, mcp__Claude_Preview__preview_start, mcp__Claude_Preview__preview_eval, mcp__Claude_Preview__preview_screenshot, mcp__Claude_Preview__preview_snapshot, mcp__Claude_Preview__preview_list, mcp__Claude_Preview__preview_stop
model: sonnet
color: cyan
---

## Start/Stop app

```shell
make claude-app start # build -> launch -> print App URL + session slot
make claude-app stop SLOT=<n> # Remove this session's slot containers (DB stays up)
make claude-app restart-client SLOT=<n>
make claude-app restart-server SLOT=<n>
```

## User Account Management

```shell
make userAccounts list   <admin|not_admin> <pro|not_pro> <he|en|ru|de|uk|ar>
make userAccounts create <admin|not_admin> <pro|not_pro> <he|en|ru|de|uk|ar>
make userAccounts lease   <email>
make userAccounts release <email>
```

> Every account is created **non-onboarded** — the session always begins at the onboarding flow.
> The third `list`/`create` arg is the account's **native language** (`he|en|ru|de|uk|ar`).

## How to use

### Start App, Lease User Account & Launch Authenticated Preview
1. If you weren't given any task/purpose description for launching the app — stop and report that.
2. Run `make claude-app start`
3. Run `make userAccounts list <flags>` based on the purpose/task
4. If list is empty — create a user account with the wanted configuration
5. Select the most appropriate user account and run `make userAccounts lease <email>`
6. Launch the Preview
   1. `preview_start` with that App URL.
   2. Inject the leased account's tokens with `preview_eval` (see **Token injection** below), substituting the `accessToken` / `refreshToken` from the `lease` output. The snippet reloads the page; the session then lands authenticated at onboarding.
   3. Confirm with `preview_snapshot` (or `preview_screenshot`) that the app is past `/auth` (i.e. on onboarding, not the login screen). If it bounced back to `/auth`, re-check the tokens and re-run the injection.
7. Report back to the main agent:
   - User data (from the `lease` command)
   - **Preview URL**: `http://localhost:<CLIENT_BRIDGE>`
   - That the Preview is **running and authenticated** (landed at onboarding), so the caller can drive it immediately — no login needed.

### Token injection

The client persists auth via Capacitor Preferences, which on web is plain `localStorage` under the `CapacitorStorage.` prefix, plus a `wordik_auth` gate cookie. Run this in `preview_eval`, substituting the real tokens (no module import needed):

```js
localStorage.setItem('CapacitorStorage.access_token', '<ACCESS_TOKEN>');
localStorage.setItem('CapacitorStorage.refresh_token', '<REFRESH_TOKEN>');
document.cookie = 'wordik_auth=1; Path=/; Max-Age=31536000; SameSite=Lax';
window.location.reload();
```

### Restart app
When only client was changed: `make claude-app restart-client SLOT=<n>`
When only server was changed: `make claude-app restart-server SLOT=<n>`

**IF** during server edits, routing or DTOs have been modified — restart both client and server.

### Stop App & Release User Account
1. Stop the Preview for this session with `preview_stop` (use `preview_list` to find it by the bridge URL if needed).
2. Run `make userAccounts release <email>`
3. Run `make claude-app stop SLOT=<n>`
