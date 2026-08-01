# Authentication and Admin-Gated Settings Implementation Plan

> **For agentic workers:** This repository's `CLAUDE.md` mandates the `debugger` → `tech-lead` → `engineer` chain for every behaviour change, followed by `app-session` + `qa-verifier`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the app its first authentication — a PeopleForce-modelled sign-in page over an opaque server-side session — and close the Settings area to everyone outside the Administrators role.

**Architecture:** A `UserAccount` / `Session` pair in Postgres, argon2id password hashing, and a random opaque token whose SHA-256 hash alone is persisted. A global Nest guard makes every route authenticated by default with explicit `@Public()` opt-outs; a second guard gates the settings routes on Administrators membership. The Next client gains an unshelled `/auth/sign-in` route and cookie-presence redirects in `proxy.ts`.

**Tech Stack:** NestJS 11, Prisma 7, `@node-rs/argon2`, `cookie-parser`, Next 16 App Router, next-intl, Playwright.

## Global Constraints

- **Never write code comments.** Self-documenting names only. The rare exception is a single line when the *why* is a hidden constraint or an external-bug workaround.
- **Author files with the editor/Write tool**, never a shell heredoc.
- Never read, edit, or traverse the repo-root `config/` directory. Infer variables from `process.env.*` and document them in an env example file outside it.
- Every UI change is checked in **both light and dark mode** with a screenshot.
- No new colour tokens. The captured sign-in page computes to `#f1f5f8` / `#000f30` in Inter — already this app's `--canvas`, `--ink` and font.
- Every user-visible string goes through next-intl; `messages/en.json` **and** `messages/uk.json` change together.
- Prisma migrations are hand-authored SQL under `server/prisma/migrations/<timestamp>_<name>/migration.sql`, each with a matching `describe` block in `server/src/migrations/migration-integrity.spec.ts`.
- **Never log, echo, or commit a password, a session token, or a hash.** Test fixtures read `SEED_USER_PASSWORD` from the environment.
- Run `npm run lint:check` in the package you touched before every commit.

## The ordering rule that matters most

**The 62 existing Playwright specs assume open access.** They break the instant a global guard lands. This plan therefore builds the entire auth stack with the door still open, adds the Playwright `storageState` setup once sign-in works, and only then — Task 10 — turns the guard on. **Every task in this plan ends with a green 62-spec suite.** Do not hoist the global guard earlier for tidiness; it will strand the suite red across many commits and destroy the signal.

---

## File Structure

**Server — new**

| Path | Responsibility |
| --- | --- |
| `server/prisma/migrations/20260731120000_auth_models/migration.sql` | `UserAccount`, `Session`, `Role.slug` |
| `server/prisma/seed-accounts.ts` | One `UserAccount` per seeded employee |
| `server/src/auth/auth.module.ts` | Module wiring |
| `server/src/auth/auth.controller.ts` | sign-in / sign-out / session |
| `server/src/auth/auth.service.ts` | Credential check, lockout, session lifecycle |
| `server/src/auth/auth.service.spec.ts` | Unit tests |
| `server/src/auth/password.service.ts` | argon2id hash + verify |
| `server/src/auth/session-cookie.ts` | Cookie name and options in one place |
| `server/src/auth/auth.guard.ts` | Global session guard |
| `server/src/auth/admin.guard.ts` | Administrators-role gate |
| `server/src/auth/admin.guard.spec.ts` | Unit tests |
| `server/src/auth/public.decorator.ts` | `@Public()` opt-out |
| `server/src/auth/require-admin.decorator.ts` | `@RequireAdmin()` |
| `server/src/auth/current-session.decorator.ts` | `@CurrentSession()` param decorator |
| `server/src/auth/dto/*.dto.ts` | Request/response DTOs |

**Server — modified**

| Path | Change |
| --- | --- |
| `server/prisma/schema.prisma` | Two models, `Role.slug`, `Employee.account` back-relation |
| `server/prisma/seed.ts` | Call `seedAccounts` |
| `server/src/main.ts` | `cookie-parser`, CORS allowlist with credentials |
| `server/src/app.module.ts` | `AuthModule` + `APP_GUARD` (Task 10) |
| `server/src/app.controller.ts` | `@Public()` on the health route |
| `server/src/me/me.controller.ts` | Resolve from session, not `isCurrentUser` |
| `server/src/me/current-employee.service.ts` | Take an employee id |
| `server/src/people-data/people-data.controller.ts` | `@RequireAdmin()` |
| `server/src/roles/roles.controller.ts` | `@RequireAdmin()` |
| `server/package.json` | `@node-rs/argon2`, `cookie-parser`, `@types/cookie-parser` |

**Client — new**

| Path | Responsibility |
| --- | --- |
| `client/app/[locale]/auth/layout.tsx` | Unshelled layout — no sidebar, no navbar |
| `client/app/[locale]/auth/sign-in/page.tsx` | The sign-in screen |
| `client/app/[locale]/auth/forgot-password/page.tsx` | "Ask an administrator" notice |
| `client/src/components/auth/sign-in-form.tsx` | Form, validation, error line |
| `client/src/components/auth/auth-illustration.tsx` | Original CSS/SVG decorative panel |
| `client/src/components/auth/auth-brand-header.tsx` | Wordmark + language switcher |
| `client/src/components/auth/use-is-admin.ts` | Session-derived admin flag |
| `client/src/components/ui/password-field.tsx` | Input with show/hide eye |

**Client — modified**

| Path | Change |
| --- | --- |
| `client/src/infra/api/custom-instance.ts` | `credentials: 'include'` |
| `client/proxy.ts` | Compose auth redirect with next-intl |
| `client/src/components/layout/sidebar-nav.tsx` | Settings entry only for admins |
| `client/src/components/layout/mobile-nav.tsx` | Same |
| `client/src/components/layout/top-navbar.tsx` | Sign out in the profile menu |
| `client/messages/en.json`, `uk.json` | `Auth` namespace |

**Tests — new**

| Path | Responsibility |
| --- | --- |
| `e2e/global-setup.ts` | Sign in once, save admin + non-admin `storageState` |
| `e2e/tests/auth.spec.ts` | Sign-in page, redirects, sign-out |
| `e2e/tests/settings-admin.spec.ts` | Admin sees Settings, non-admin is refused |

---

## Phase 1 — Foundation

### Task 1: Prisma models and migration

**Files:**
- Modify: `server/prisma/schema.prisma`
- Create: `server/prisma/migrations/20260731120000_auth_models/migration.sql`
- Modify: `server/src/migrations/migration-integrity.spec.ts`

**Interfaces:**
- Produces: models `UserAccount`, `Session`; column `Role.slug`.

- [ ] **Step 1: Add the models**

Append to `server/prisma/schema.prisma`:

```prisma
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
```

Add to `Employee`:

```prisma
  account UserAccount?
```

Add to `Role`, which currently has no stable handle:

```prisma
  slug String @unique
```

- [ ] **Step 2: Generate the migration**

```bash
cd server && npm run db:migrate:dev -- --name auth_models
```

Rename the generated directory to `20260731120000_auth_models`. `Role.slug` is `NOT NULL UNIQUE` on a table with existing rows, so the generated SQL must be edited to backfill before adding the constraint — add these lines between the `ADD COLUMN` and the unique index:

```sql
UPDATE "Role" SET "slug" = lower(regexp_replace("name", '[^a-zA-Z0-9]+', '-', 'g'));
```

- [ ] **Step 3: Add the integrity describe block**

Append to `server/src/migrations/migration-integrity.spec.ts`:

```ts
describe('20260731120000_auth_models', () => {
  it('UserAccount table exists with its columns', async () => {
    expect(await tableExists('UserAccount')).toBe(true);
    expect(await tableColumns('UserAccount')).toEqual(
      expect.arrayContaining([
        'id',
        'employeeId',
        'email',
        'passwordHash',
        'isActive',
        'failedAttempts',
        'lockedUntil',
        'lastLoginAt',
        'createdAt',
      ]),
    );
  });

  it('Session table exists with its columns', async () => {
    expect(await tableExists('Session')).toBe(true);
    expect(await tableColumns('Session')).toEqual(
      expect.arrayContaining([
        'id',
        'tokenHash',
        'accountId',
        'expiresAt',
        'lastSeenAt',
        'createdAt',
        'userAgent',
      ]),
    );
  });

  it('Role has a slug column', async () => {
    expect(await tableColumns('Role')).toEqual(expect.arrayContaining(['slug']));
  });
});
```

- [ ] **Step 4: Verify**

```bash
cd server && npm run db:generate && npm run test:migration
```

Expected: all describe blocks pass, including the three new assertions.

- [ ] **Step 5: Commit**

```bash
git add server/prisma server/src/migrations
git commit -m "Add auth data model"
```

---

### Task 2: Password hashing and seeded accounts

**Files:**
- Create: `server/src/auth/password.service.ts`, `server/prisma/seed-accounts.ts`
- Modify: `server/prisma/seed.ts`, `server/package.json`

**Interfaces:**
- Produces:

```ts
@Injectable()
export class PasswordService {
  hash(plaintext: string): Promise<string>;
  verify(passwordHash: string, plaintext: string): Promise<boolean>;
  verifyDummy(plaintext: string): Promise<void>;
}
export async function seedAccounts(prisma: PrismaClient): Promise<void>;
```

- [ ] **Step 1: Install the dependencies**

```bash
cd server && npm install @node-rs/argon2 cookie-parser && npm install -D @types/cookie-parser
```

`@node-rs/argon2` ships prebuilt binaries, so the Alpine server image needs no native toolchain.

- [ ] **Step 2: Write the password service**

```ts
import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';

const DUMMY_HASH_PLAINTEXT = 'globalcloud-dummy-verification-target';

@Injectable()
export class PasswordService {
  private dummyHash: string | null = null;

  hash(plaintext: string): Promise<string> {
    return hash(plaintext);
  }

  async verify(passwordHash: string, plaintext: string): Promise<boolean> {
    try {
      return await verify(passwordHash, plaintext);
    } catch {
      return false;
    }
  }

  async verifyDummy(plaintext: string): Promise<void> {
    this.dummyHash ??= await hash(DUMMY_HASH_PLAINTEXT);
    await this.verify(this.dummyHash, plaintext);
  }
}
```

`verifyDummy` exists so a sign-in attempt against an unknown address costs the same wall-clock time as one against a real account. Without it, response timing tells an attacker which addresses are registered.

- [ ] **Step 3: Write the account seed**

`seedAccounts` reads `process.env.SEED_USER_PASSWORD`, throws when `NODE_ENV === 'production'`, deletes all `Session` and `UserAccount` rows, then creates one account per employee that has an `email`. Hash the shared password **once** and reuse the digest for every row — hashing 93 times with argon2id takes minutes and will look like a hang.

Also backfill `Role.slug` to `administrators` for the Administrators role, since the gate keys off it.

- [ ] **Step 4: Wire it into `seed.ts` and document the variable**

Import and call `await seedAccounts(prisma);` after `seedSettings`. Add `SEED_USER_PASSWORD` to the repo's env example file outside `config/`.

- [ ] **Step 5: Verify**

```bash
cd server && SEED_USER_PASSWORD=devpassword npm run db:seed
```

Then confirm the row count and that no plaintext was stored:

```bash
cd server && npx tsx -e "import {PrismaClient} from './src/generated/prisma/client'; const p=new PrismaClient(); p.userAccount.count().then(c=>console.log('accounts',c)).finally(()=>p.\$disconnect())"
```

Expected: `accounts 93`.

- [ ] **Step 6: Commit**

```bash
git add server/src/auth/password.service.ts server/prisma server/package.json server/package-lock.json
git commit -m "Add password hashing and seeded user accounts"
```

---

## Phase 2 — Auth API, door still open

### Task 3: Session lifecycle and the auth service

**Files:**
- Create: `server/src/auth/auth.service.ts`, `auth.service.spec.ts`, `session-cookie.ts`

**Interfaces:**
- Consumes: `PrismaService`, `PasswordService`.
- Produces:

```ts
export interface SessionUser {
  employeeId: string;
  accountId: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
}

@Injectable()
export class AuthService {
  signIn(email: string, password: string, userAgent?: string): Promise<{ token: string; user: SessionUser }>;
  resolveSession(token: string): Promise<SessionUser | null>;
  signOut(token: string): Promise<void>;
}
```

```ts
export const SESSION_COOKIE_NAME = 'gc_session';
export const IDLE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const ABSOLUTE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000;
export function sessionCookieOptions(): CookieOptions;
```

- [ ] **Step 1: Write the failing tests**

`auth.service.spec.ts`, mocking Prisma the way `people.service.spec.ts` does:

```ts
describe('AuthService', () => {
  it('issues a session and stores only the token hash, never the raw token', async () => { /* ... */ });
  it('returns the same error for an unknown email as for a wrong password', async () => { /* ... */ });
  it('verifies against a dummy hash when the account does not exist', async () => { /* ... */ });
  it('rejects an inactive account with the same generic error', async () => { /* ... */ });
  it('locks the account for 15 minutes after five consecutive failures', async () => { /* ... */ });
  it('clears failedAttempts and lockedUntil on a successful sign-in', async () => { /* ... */ });
  it('refuses a locked account even when the password is correct', async () => { /* ... */ });
  it('resolveSession returns null for an expired session', async () => { /* ... */ });
  it('resolveSession slides lastSeenAt but never past the absolute cap', async () => { /* ... */ });
  it('signOut deletes the session row', async () => { /* ... */ });
  it('marks isAdmin true only for a member of the administrators role', async () => { /* ... */ });
});
```

The token-secrecy test is the one that must not be skipped:

```ts
it('issues a session and stores only the token hash, never the raw token', async () => {
  const { token } = await service.signIn('ada@globalcloudteam.example', 'devpassword');

  const created = sessionCreateMock.mock.calls[0][0].data as { tokenHash: string };
  expect(created.tokenHash).not.toBe(token);
  expect(created.tokenHash).toBe(createHash('sha256').update(token).digest('hex'));
  expect(JSON.stringify(created)).not.toContain(token);
});
```

- [ ] **Step 2: Run and confirm red**

```bash
cd server && npx jest src/auth --silent
```

Expected: FAIL — `Cannot find module './auth.service'`.

- [ ] **Step 3: Implement**

`signIn` looks the account up by lowercased email with its employee and role memberships. When absent, it calls `passwordService.verifyDummy(password)` and throws `UnauthorizedException('Invalid email or password')`. When present it checks `lockedUntil`, verifies, and on failure increments `failedAttempts`, setting `lockedUntil` at `MAX_FAILED_ATTEMPTS`. On success it resets both counters, sets `lastLoginAt`, deletes expired sessions for that account, and creates a new one:

```ts
const token = randomBytes(32).toString('base64url');
const tokenHash = createHash('sha256').update(token).digest('hex');
```

Every failure path throws the identical `UnauthorizedException('Invalid email or password')`. Do not add a distinct "account locked" message — it reveals that the address is registered.

`resolveSession` hashes the presented token, loads the row with its account, employee and roles, returns `null` when missing or `expiresAt` has passed, and otherwise slides `expiresAt` to `now + IDLE_TTL_MS` bounded by `createdAt + ABSOLUTE_TTL_MS`.

`sessionCookieOptions()` returns `{ httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV !== 'development', path: '/', maxAge: IDLE_TTL_MS }`.

- [ ] **Step 4: Verify**

```bash
cd server && npx jest src/auth --silent && npm run lint:check
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/auth
git commit -m "Add auth service and session lifecycle"
```

---

### Task 4: Auth endpoints, cookies and CORS

**Files:**
- Create: `server/src/auth/auth.controller.ts`, `auth.module.ts`, `public.decorator.ts`, `current-session.decorator.ts`, `auth.guard.ts`, `dto/sign-in.dto.ts`, `dto/session-user.dto.ts`
- Modify: `server/src/main.ts`, `server/src/app.module.ts`, `server/src/me/me.controller.ts`, `server/src/me/current-employee.service.ts`

**Interfaces:**
- Produces: `POST /auth/sign-in`, `POST /auth/sign-out`, `GET /auth/session`, the `AuthGuard` class, `@Public()`, `@CurrentSession()`.

`AuthGuard` is written here but **not registered globally** — Task 10 does that. Registering it now turns all 62 e2e specs red for the rest of this phase.

- [ ] **Step 1: Write the controller**

`signIn` sets the cookie via `response.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions())` with `@Res({ passthrough: true })` and returns the `SessionUser`. `signOut` revokes and calls `response.clearCookie`. `GET /auth/session` returns the current user or 401. All three carry `@ApiOkResponse` so orval generates typed hooks.

- [ ] **Step 2: Enable cookies and a CORS allowlist**

In `server/src/main.ts`, replace the bare `app.enableCors()`:

```ts
app.use(cookieParser());
app.enableCors({
  origin: (process.env.CORS_ALLOWED_ORIGINS ?? 'http://localhost:3000').split(','),
  credentials: true,
});
```

A wildcard origin is invalid with `credentials: true` and must not be reintroduced. Document `CORS_ALLOWED_ORIGINS` in the env example file, and set it per slot so the worktree stacks (`http://localhost:3100+SLOT`) work.

- [ ] **Step 3: Move `/me` onto the session**

`CurrentEmployeeService.findCurrentOrThrow()` takes an `employeeId` and drops the `isCurrentUser` lookup. `MeController` reads `@CurrentSession()`. Keep the `isCurrentUser` column — the seed still uses it to mark the demo account.

Because `/me` now needs a session and the guard is not global yet, annotate `MeController` with the guard explicitly (`@UseGuards(AuthGuard)`) so it is protected from this commit, and update the existing `current-employee.service.spec.ts`.

- [ ] **Step 4: Verify — including that nothing regressed**

```bash
cd server && npm test --silent && npm run lint:check && npm run build
```

Expected: all suites pass.

```bash
cd /path/to/worktree && make app-restart && cd e2e && E2E_BASE_URL=http://localhost:3101 npx playwright test --reporter=line
```

Expected: **62 passed.** `/me` is now session-backed, so if the navbar's name disappears the guard is refusing the request — fix before continuing.

> If the suite is red here, the likely cause is that `/me` returns 401 while the client has no session yet. That is expected only *after* Task 10. At this point in the plan the fix is to leave `MeController` public until Task 10 rather than to press on.

- [ ] **Step 5: Commit**

```bash
git add server/src
git commit -m "Add auth endpoints, session cookie and CORS allowlist"
```

---

### Task 5: Regenerate the client API

- [ ] **Step 1: Export and regenerate**

```bash
cd server && npm run export:openapi
cd ../client && npm run generate:api
```

- [ ] **Step 2: Confirm the hooks**

```bash
cd client && ls src/api/auth
```

Expected: `useAuthControllerSignIn`, `useAuthControllerSignOut`, `useAuthControllerSession`.

`swagger/` and `client/src/api/` are gitignored generated artifacts — there is nothing to commit for this task.

---

## Phase 3 — Client sign-in

### Task 6: Credentials, password field and the sign-in screen

**Files:**
- Modify: `client/src/infra/api/custom-instance.ts`, `client/messages/en.json`, `uk.json`
- Create: `client/src/components/ui/password-field.tsx`, `client/src/components/auth/{sign-in-form,auth-illustration,auth-brand-header}.tsx`, `client/app/[locale]/auth/layout.tsx`, `client/app/[locale]/auth/sign-in/page.tsx`

- [ ] **Step 1: Send credentials**

In `custom-instance.ts`, add `credentials: 'include'` to the `fetch` options. Without it the cookie is never sent and every authenticated call 401s.

- [ ] **Step 2: Add the `Auth` namespace**

`Auth.title` ("Welcome to Global Cloud Team"), `emailLabel`, `emailPlaceholder` ("Work or personal email"), `passwordLabel`, `forgotPassword`, `signIn`, `signOut`, `showPassword`, `hidePassword`, `genericError`, `legalPrefix`, `termsOfUse`, `privacyPolicy`, `forgotTitle`, `forgotDescription`, `backToSignIn`. Ukrainian in the same commit.

- [ ] **Step 3: Build the sign-in screen**

`auth/layout.tsx` renders `{children}` on `bg-canvas` with **no** `AppShell` — no sidebar, no navbar.

The page is a `lg:grid-cols-2` grid, card left and `AuthIllustration` right, each `rounded-card`. Below `lg` the illustration renders first and shortens to `h-48`, matching the captured mobile layout.

`AuthIllustration` is **original artwork** — layered CSS radial gradients and blurred SVG blobs in `tone-blue` / `tone-orange` / `primary`. Do not download, embed, or hotlink PeopleForce's image; it is their copyrighted asset.

`SignInForm` holds email and password state, disables submit until both are non-empty, and on error renders one line above the button carrying the server's message verbatim — never a field-specific hint. On success it invalidates the session query and pushes `next` from the query string, defaulting to `/`.

- [ ] **Step 4: Verify in the browser, both themes**

Start the stack, open `/auth/sign-in`, screenshot light and dark, and check the console is clean. Sign in with the seeded demo account and confirm it lands on the dashboard.

- [ ] **Step 5: Commit**

```bash
git add client
git commit -m "Add sign-in screen"
```

---

### Task 7: Route protection and the forgot-password notice

**Files:**
- Modify: `client/proxy.ts`
- Create: `client/app/[locale]/auth/forgot-password/page.tsx`

- [ ] **Step 1: Compose the middleware**

`proxy.ts` currently returns `createMiddleware(routing)` directly. Wrap it:

```ts
const handleI18nRouting = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname.startsWith('/auth');
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);

  if (!hasSession && !isAuthRoute) {
    const signInUrl = new URL('/auth/sign-in', request.url);
    signInUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (hasSession && pathname.startsWith('/auth/sign-in')) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return handleI18nRouting(request);
}
```

This checks only that the cookie **exists**. It cannot validate it and must not try — validation is the server guard's job. The middleware exists to avoid rendering a shell that is about to 401.

- [ ] **Step 2: Add the forgot-password page**

A static page inside the auth layout: heading, a sentence explaining that an administrator resets passwords, and a link back to sign-in. The app has no mail infrastructure and this plan adds none — a page that pretends to send an email would be worse than one that says it cannot.

- [ ] **Step 3: Verify**

Signed out, visiting `/tasks` must redirect to `/auth/sign-in?next=/tasks`. Signed in, `/auth/sign-in` must bounce to `/`.

- [ ] **Step 4: Commit**

```bash
git add client
git commit -m "Add auth route protection and forgot-password notice"
```

---

### Task 8: Sign out

**Files:**
- Modify: `client/src/components/layout/top-navbar.tsx`

- [ ] **Step 1: Add the menu item**

The profile `Popover` currently shows only name and job title (`top-navbar.tsx:126-129`). Add a divider and a Sign out button calling `useAuthControllerSignOut`, then `queryClient.clear()` and `router.push('/auth/sign-in')`. Clearing the cache matters — without it the next user sees the previous user's cached name and tasks.

- [ ] **Step 2: Verify and commit**

```bash
cd client && npm run lint:check && npm run build
git add client && git commit -m "Add sign out to the profile menu"
```

---

## Phase 4 — Close the door

### Task 9: Playwright storage state

**Files:**
- Create: `e2e/global-setup.ts`
- Modify: `e2e/playwright.config.ts`

- [ ] **Step 1: Write the global setup**

Sign in over the API with `request.newContext()` for two accounts — the seeded demo admin and a non-admin employee — and save both to `e2e/.auth/admin.json` and `e2e/.auth/member.json`. Read the password from `SEED_USER_PASSWORD`, defaulting to `devpassword`. Add `e2e/.auth/` to `.gitignore`; **a committed storage state is a committed credential.**

- [ ] **Step 2: Point the suite at the admin state**

In `playwright.config.ts`, set `globalSetup` and add `storageState: 'e2e/.auth/admin.json'` to `use`. All 62 existing specs pick it up with no edits.

- [ ] **Step 3: Verify**

```bash
cd e2e && E2E_BASE_URL=http://localhost:3101 npx playwright test --reporter=line
```

Expected: **62 passed** — still green, now via a real session rather than an open door.

- [ ] **Step 4: Commit**

```bash
git add e2e .gitignore
git commit -m "Sign the end-to-end suite in through a real session"
```

---

### Task 10: Turn the global guard on

**Files:**
- Modify: `server/src/app.module.ts`, `server/src/app.controller.ts`, and every controller needing `@Public()`

- [ ] **Step 1: Register the guard globally**

```ts
providers: [AppService, { provide: APP_GUARD, useClass: AuthGuard }],
```

- [ ] **Step 2: Mark the genuinely public routes**

`@Public()` on `AppController.getHello` and on `AuthController.signIn` only. Everything else stays protected. Sign-out and session deliberately require a session.

- [ ] **Step 3: Verify — this is the moment of truth**

```bash
cd server && npm test --silent
cd .. && make app-restart
cd e2e && E2E_BASE_URL=http://localhost:3101 npx playwright test --reporter=line
```

Expected: 62 passed, because Task 9 gave the suite a session. Then confirm the door is actually shut:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4301/people-data/tabs/PERSONAL
```

Expected: `401`.

- [ ] **Step 4: Commit**

```bash
git add server/src
git commit -m "Require a session on every route by default"
```

---

### Task 11: Sign-in end-to-end spec

**Files:**
- Create: `e2e/tests/auth.spec.ts`

- [ ] **Step 1: Write the spec**

Use `test.use({ storageState: { cookies: [], origins: [] } })` so this file runs signed out.

```ts
import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const PASSWORD = process.env.SEED_USER_PASSWORD ?? 'devpassword';

test('a protected route redirects to sign-in and returns after signing in', async ({ page }) => {
  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/auth\/sign-in\?next=%2Ftasks/);

  await page.getByLabel('Email').fill('anna.melnyk@globalcloudteam.example');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/tasks$/);
});

test('wrong credentials show the generic error and stay on the page', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill('anna.melnyk@globalcloudteam.example');
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Invalid email or password')).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/sign-in/);
});

test('an unknown email produces the same message as a wrong password', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill('nobody@globalcloudteam.example');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Invalid email or password')).toBeVisible();
});

test('sign out ends the session and the back button cannot restore it', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await page.getByLabel('Email').fill('anna.melnyk@globalcloudteam.example');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole('button', { name: /Anna/ }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/auth\/sign-in/);

  await page.goBack();
  await expect(page).toHaveURL(/\/auth\/sign-in/);
});
```

Replace the email with whichever seeded address is the demo account — read it from the database rather than guessing.

- [ ] **Step 2: Run, then commit**

```bash
cd e2e && E2E_BASE_URL=http://localhost:3101 npx playwright test tests/auth.spec.ts --reporter=line
git add e2e/tests/auth.spec.ts && git commit -m "Add auth end-to-end spec"
```

---

## Phase 5 — Admin gate

### Task 12: Gate the settings routes and hide the entry

**Files:**
- Create: `server/src/auth/admin.guard.ts`, `admin.guard.spec.ts`, `require-admin.decorator.ts`, `client/src/components/auth/use-is-admin.ts`
- Modify: `server/src/people-data/people-data.controller.ts`, `server/src/roles/roles.controller.ts`, `client/src/components/layout/sidebar-nav.tsx`, `mobile-nav.tsx`, `client/app/[locale]/settings/layout.tsx`

- [ ] **Step 1: Write the failing guard tests**

```ts
describe('AdminGuard', () => {
  it('allows a session whose employee belongs to the administrators role', async () => { /* ... */ });
  it('throws ForbiddenException for a session without that role', async () => { /* ... */ });
  it('throws ForbiddenException when the employee was removed from the role', async () => { /* ... */ });
});
```

- [ ] **Step 2: Run and confirm red, then implement**

`AdminGuard` reads the `SessionUser` the `AuthGuard` attached to the request and checks `isAdmin`, which `resolveSession` already derives from an `EmployeeRole` join on `Role.slug === 'administrators'`. No extra query.

Apply `@RequireAdmin()` at the **controller** level on both `PeopleDataController` and `RolesController` so every current and future route beneath them is covered.

- [ ] **Step 3: Hide the entry and guard the route**

`useIsAdmin()` reads `useAuthControllerSession()` and returns `data?.data.isAdmin ?? false`. The sidebar and mobile-nav Settings entries render only when it is true.

Add `client/app/[locale]/settings/layout.tsx` that redirects non-admins to `/`. Hiding a link is presentation, not protection — the server refuses them regardless, and this layout stops a typed URL from rendering a shell that will only 403.

- [ ] **Step 4: Verify**

```bash
cd server && npx jest src/auth --silent && npm test --silent
cd ../client && npm run lint:check && npm run build
```

- [ ] **Step 5: Commit**

```bash
git add server/src client
git commit -m "Gate settings behind the Administrators role"
```

---

### Task 13: Admin-gate end-to-end spec

**Files:**
- Create: `e2e/tests/settings-admin.spec.ts`

- [ ] **Step 1: Write the spec**

```ts
import { expect, test } from '@playwright/test';

test.describe('as an administrator', () => {
  test('sees the Settings entry and can open every settings route', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();

    for (const path of ['/settings', '/settings/people-data', '/settings/roles']) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
  });
});

test.describe('as a non-administrator', () => {
  test.use({ storageState: 'e2e/.auth/member.json' });

  test('sees no Settings entry', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Settings' })).toHaveCount(0);
  });

  test('is redirected away from a typed settings URL', async ({ page }) => {
    await page.goto('/settings/roles');
    await expect(page).toHaveURL(/\/$/);
  });

  test('is refused by the settings API directly', async ({ request }) => {
    expect((await request.get('http://localhost:4301/roles')).status()).toBe(403);
    expect((await request.get('http://localhost:4301/people-data/tabs/PERSONAL')).status()).toBe(403);
  });
});
```

The API assertions are the ones that matter — a hidden link proves nothing.

- [ ] **Step 2: Run the whole suite, then commit**

```bash
cd e2e && E2E_BASE_URL=http://localhost:3101 npx playwright test --reporter=line
```

Expected: 62 existing + auth + admin specs, all green.

```bash
git add e2e/tests/settings-admin.spec.ts
git commit -m "Add admin-gate end-to-end spec"
```

---

## Phase 6 — Verification

### Task 14: Live verification

- [ ] **Step 1:** Run `app-session` to bring up the stack with the new migration and seed applied.
- [ ] **Step 2:** Run `qa-verifier` with this checklist: the sign-in page matches the captured layout in both themes and at mobile width; wrong credentials produce the generic message; five failures lock the account and the message does not change; a protected path redirects and returns; sign-out clears the session and the back button cannot restore an authenticated view; an admin sees Settings and a non-admin cannot reach it by link, URL, or direct API call.
- [ ] **Step 3:** Capture light and dark screenshots of the sign-in page, the forgot-password page, and the signed-in dashboard for both an admin and a non-admin.
- [ ] **Step 4:** On FAIL, loop back to `tech-lead`; on BLOCKED, fix the prerequisite and re-run.

**Tell QA these are intentional**, so they are not filed as defects: no "Sign in with Google" and no Email/Phone toggle (both dropped by the user's decision); the illustration is original artwork rather than PeopleForce's copyrighted asset; the heading reads "Welcome to Global Cloud Team" rather than the source's tenant name; and the role editor's Company → Settings permissions currently grant nothing, because gating is by Administrators membership.

---

## Self-Review

**Spec coverage.** Every spec section maps to a task: data model → 1, hashing and seeding → 2, opaque sessions → 3, cross-origin cookie and CORS → 4, sign-in page and divergences → 6, middleware split → 7, storage-state migration of the existing suite → 9, fail-closed guard → 10, admin gate and its stated consequence → 12, the full test matrix → 3, 9, 11, 12, 13, live verification → 14. The spec's "out of scope" list is respected — no Google, phone, email reset, remember-me, MFA, or registration appears in any task.

**Placeholders.** Unit-test bodies are named rather than written out, because the `debugger` agent owns test authorship under this repo's rules; the two tests whose logic is non-obvious — token secrecy and the generic-error equivalence — are written in full, as is the entire auth e2e spec.

**Type consistency.** `SessionUser` (Task 3) is what `@CurrentSession()` yields in Task 4, what `AdminGuard` reads in Task 12, and what `useIsAdmin()` consumes in Task 12. `SESSION_COOKIE_NAME` is defined once in `session-cookie.ts` and imported by both the controller and `client/proxy.ts`. `isAdmin` is derived in `resolveSession` and never recomputed.

**One ordering risk, called out where it bites.** Task 4 moves `/me` onto the session before the global guard exists. If `MeController` is guarded there and the client has no session yet, the suite goes red four tasks early — the step carries an explicit note to leave it public until Task 10 if that happens.
