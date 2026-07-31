# Authentication and admin-gated settings — design

Adds the app's first authentication: a sign-in page modelled on `gct.peopleforce.io`, an
opaque server-side session, and an admin gate that closes the Settings area to everyone
outside the Administrators role.

Source captured 2026-07-31 from the PeopleForce sign-in page (desktop and mobile).

## Starting point

The app has **no authentication of any kind** today. This is not a gap to patch — it is the
whole substrate that has to be built:

- No auth dependency in either `package.json`; no session, token, cookie or password code.
- `Employee` has no credential fields. `email` is nullable and synthetic (`.example` TLD).
- `GET /me` resolves "the current user" with `prisma.employee.findFirst({ where: { isCurrentUser: true } })`
  — a hardcoded row flag (`server/src/me/current-employee.service.ts`).
- `client/proxy.ts` is next-intl middleware only, with no route protection.
- Every one of the 62 Playwright specs navigates straight into the app.

So this work makes every existing screen authenticated for the first time. The blast radius
is the whole app, not just Settings.

## Deliberate divergences from the source

The request was a page "identical" to PeopleForce's. Four things will not match, three by
your decision and one by necessity. Recording them so QA does not file them as defects.

1. **No "Sign in with Google".** Dropped by your decision. The source shows it as the
   primary action.
2. **No Email/Phone toggle.** Dropped by your decision. The source's phone path needs an SMS
   provider.
3. **The illustration is original artwork.** PeopleForce's abstract 3D render is their
   copyrighted asset and will not be copied or hotlinked. The panel is rebuilt as an
   original CSS/SVG gradient composition in the same spirit — soft organic bands and
   spheres — using the app's existing `tone-*` tokens.
4. **"Welcome to WizardsDev" becomes "Welcome to Global Cloud Team."** The source renders
   its tenant's name; ours renders the app's own.

Everything else is faithful: layout, proportions, field order, the show/hide eye, the
"Forgot password?" placement, the legal footer, and the mobile stack that moves the
illustration above the card.

**The palette needs no work.** The captured page computes its background to
`#f1f5f8` and its heading to `#000f30` in Inter — byte-identical to this app's existing
`--canvas`, `--ink` and font. No new colour tokens; the auth page is themed light and dark
like everything else.

## Data model

Two new models. Credentials live in `UserAccount` rather than on `Employee` because
`Employee` is read by the directory, org chart and every task/post query — a password hash
has no business travelling with it, and accounts must be deactivatable independently of an
employee record.

```
model UserAccount {
  id             String    @id @default(uuid())
  employeeId     String    @unique
  employee       Employee  @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  email          String    @unique
  passwordHash   String
  isActive       Boolean   @default(true)
  failedAttempts Int       @default(0)
  lockedUntil    DateTime?
  lastLoginAt    DateTime?
  createdAt      DateTime  @default(now())
  sessions       Session[]
}

model Session {
  id         String      @id @default(uuid())
  tokenHash  String      @unique
  accountId  String
  account    UserAccount @relation(fields: [accountId], references: [id], onDelete: Cascade)
  expiresAt  DateTime
  lastSeenAt DateTime    @default(now())
  createdAt  DateTime    @default(now())
  userAgent  String?

  @@index([accountId])
}

Role + slug String @unique     // 'administrators' — the admin gate's stable handle
```

`Role.slug` is added because the gate must not key off `Role.name`. Names are display text;
matching on the literal `'Administrators'` would break the moment the row is renamed or
localised.

### Sessions are opaque tokens, not JWTs

Sign-in generates 32 random bytes, base64url-encoded. The **raw token goes to the cookie;
only its SHA-256 hash is stored**, so a database leak yields no usable sessions. Lookup
hashes the presented token and matches on `tokenHash`.

JWT was considered and rejected: the app is a single service with a database already on the
request path, so a JWT buys nothing and costs instant revocation. Sign-out must actually
end the session, and an admin who loses the Administrators role must lose Settings without
waiting for a token to expire.

Expiry is sliding — 7 days idle, refreshed on use, with a 30-day absolute cap. Expired rows
are swept opportunistically on each sign-in rather than by a scheduler.

### Password hashing

`@node-rs/argon2` with argon2id at OWASP defaults. Argon2id over bcrypt for memory-hardness;
`@node-rs/argon2` over the `argon2` package because it ships prebuilt binaries and will not
need a native toolchain in the Alpine-based server image.

## The cross-origin problem

This is the constraint that shapes the client work, and it is easy to get wrong.

The browser calls the API **cross-origin**: the client is served from `:3101` and
`NEXT_PUBLIC_API_URL` points at `:4301` (`client/src/infra/api/custom-instance.ts`). That
`fetch` currently passes no `credentials`, so a session cookie would never be sent.

Three changes make it work:

- `custom-instance.ts` sends `credentials: 'include'` on every request.
- The Nest app enables CORS with an explicit origin allowlist from `process.env` and
  `credentials: true`. A wildcard origin is not permitted with credentials and must not be
  used.
- The cookie is `httpOnly`, `SameSite=Lax`, `Secure` outside development, `Path=/`.

`SameSite=Lax` is sufficient because different **ports** on one host are same-site, and in
deployment the client and API must share a registrable domain (`app.example.com` /
`api.example.com`) with the cookie scoped to `Domain=.example.com`. **If they are ever put
on different registrable domains, this design breaks** — the fallback is to proxy the API
through a Next route so the cookie is same-origin. Whoever deploys this needs to know.

## Server

**`auth` module**

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/sign-in` | email + password → sets cookie, returns session user |
| POST | `/auth/sign-out` | revokes the session row, clears the cookie |
| GET | `/auth/session` | current session user, or 401 |

`GET /me` keeps its shape but resolves from the session instead of `isCurrentUser`. The flag
stays on `Employee` solely to mark which seeded row is the demo account.

**Failed sign-in is deliberately uninformative.** One message — "Invalid email or password" —
for unknown email, wrong password, and deactivated account alike. The service always
performs an argon2 verification against a dummy hash when the account is absent, so response
time does not reveal whether an address is registered. Five consecutive failures lock the
account for 15 minutes; a success resets the counter.

**Guards, fail-closed.** A global `APP_GUARD` requires a valid session on every route, and
routes opt out explicitly with `@Public()` — only `/auth/sign-in` and the health check do.
Adding a controller therefore protects it by default; forgetting to annotate one cannot
silently expose it. Applying the guard globally is what makes this safe, and it means the
existing `people`, `tasks`, `calendar`, `posts` and `items` controllers all become
authenticated in the same commit.

**Admin gate.** `@RequireAdmin()` plus an `AdminGuard` that checks the session employee for
an `EmployeeRole` joined to `Role.slug === 'administrators'`. Applied to every `people-data`
and `roles` route. The check is one indexed query and is cached per request.

> **Consequence worth stating plainly.** You chose role membership over the `settings.view`
> permission. That means the Company → Settings section in the role permission editor —
> `settings.view`, `settings.manageCompanySettings`, `settings.manageRoles`,
> `settings.manageIntegrations` — is **decorative for now**: toggling it changes stored data
> but grants nothing. Granting a person Settings access requires adding them to the
> Administrators role. Switching to permission-based gating later is a change to `AdminGuard`
> alone.

## Client

**`/auth/sign-in`** renders outside `AppShell` — no sidebar, no top navbar. Desktop is a
two-column grid: the sign-in card left, the illustration panel right, both `rounded-card`
on a `bg-canvas` page. Below `lg`, the illustration moves above the card and shortens, per
the captured mobile layout.

Card contents, top to bottom: the Global Cloud Team mark, an `h1` reading "Welcome to Global
Cloud Team", the email field labelled `Email` with placeholder "Work or personal email", a
password field whose label row carries "Forgot password?" on the right, a show/hide eye
button inside the input, the `Sign in` submit button spanning full width, and the legal
footer linking Terms of use and Privacy policy.

The submit button is disabled until both fields are non-empty, matching the source's pale
idle state. Errors render above the button as a single line, never field-specific — the
generic message from the server, unmodified.

**"Forgot password?"** links to `/auth/forgot-password`, which explains that resets are
handled by an administrator. There is no mail infrastructure in this app and this design does
not add any; a page that pretends to send an email would be worse than one that says it
cannot.

**Route protection** goes in `client/proxy.ts`, composed with the existing next-intl
middleware rather than replacing it. Any path outside `/auth/*` with no session cookie
redirects to `/auth/sign-in?next=<original>`, and sign-in returns the user there. The
middleware checks only that the cookie **exists** — it cannot validate it, and must not
pretend to. Validity is the server guard's job; the middleware exists to avoid rendering a
shell that is about to 401.

**Settings visibility.** The pinned sidebar entry and its mobile twin render only for
admins, sourced from a `useIsAdmin()` hook over `GET /auth/session`. Hiding the link is
presentation, not protection — a non-admin who types `/settings` still gets a redirect from
the layout, and the API refuses them regardless.

**Sign out** joins the existing top-navbar user menu.

## Seeding

Every seeded employee gets a `UserAccount`. Emails reuse the existing synthetic
`firstname.lastname@globalcloudteam.example` addresses, so no real mailbox can ever be
targeted. The password comes from `SEED_USER_PASSWORD`, documented in an env example file;
the seed **refuses to run when `NODE_ENV=production`** so a known-password fixture set
cannot reach a real deployment.

The two members of the Administrators role stay as seeded — one of them is the
`isCurrentUser` demo account, which keeps the existing Playwright suite on an admin session.

## Testing

**The 62 existing specs are the main risk.** They all assume open access, and every one of
them breaks the moment the global guard lands. The fix is a Playwright `globalSetup` that
signs in once with the seeded demo account, saves `storageState`, and hands it to every
spec. No per-test sign-in, no 62 edits.

**`auth.spec.ts`** — the sign-in page renders both themes; wrong credentials show the
generic error and stay on the page; correct credentials land on the dashboard; a protected
path while signed out redirects to sign-in and returns to that path after; sign-out clears
the session and blocks the back button from restoring an authenticated view.

**`settings-admin.spec.ts`** — an admin sees the sidebar Settings entry and can open every
settings route; a non-admin (second storageState, seeded from a non-admin employee) sees no
entry, is redirected away from `/settings`, and receives 403 from `/roles` and
`/people-data/tabs/PERSONAL` directly.

**Server jest** — `auth.service.spec.ts` covers hash-and-verify round-trip, the generic
failure for unknown vs wrong-password vs inactive, lockout after five failures and its
reset, session issuance storing only the hash, expiry rejection, and sign-out revocation.
`admin.guard.spec.ts` covers allow for an Administrators member, 403 for everyone else, and
403 when the session is valid but the employee was removed from the role.

**Migration integrity** — a describe block for the two tables, their columns, and
`Role.slug`.

## Out of scope

Google and phone sign-in, password reset by email, "remember me", multi-factor auth,
registration or invitations, and per-permission gating of anything other than Settings.
