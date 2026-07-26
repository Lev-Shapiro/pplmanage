# Dev Environment Bootstrap — Design

Date: 2026-07-26
Status: Approved

## Context

`globalcloud` currently has two blank-boilerplate apps (`server/` — bare NestJS, `client/` — bare Next.js) with no database, no generated API client, no i18n, no Docker, no Makefile, no e2e. The goal is to bootstrap the same *dev* tooling the sibling project `wordLearningApp` already has, scaled down to the minimal version that fully works — no production-level considerations (no AWS IAM DB auth, no auth/token-refresh logic, no multi-profile Docker slots, no CI).

Because both apps are blank, this is purely additive scaffolding. There is no existing behavior to regression-test, so the standard debugger → tech-lead → app-session → qa-verifier loop (CLAUDE.md hard rule 5) does not apply here — that loop assumes a prior behavior to protect. Verification for this work is: unit tests where meaningful, `make e2e` green, and a manual browser check (light + dark mode) of the demo page.

## Scope

1. **Server**: Prisma (Postgres) + minimal OpenAPI generation (enables Orval on the client)
2. **Client**: i18n (en + uk), TanStack Query, Orval-generated API client
3. **Shared**: one example resource (`Item`) wired end-to-end to prove the chain works
4. **Tooling**: ESLint/Prettier sync with `wordLearningApp`, dev-only Docker Compose, Makefile (`make dev`, `make e2e`), Playwright e2e

## Server

### Prisma + Postgres
- `prisma@^7`, `@prisma/client@^7`, `@prisma/adapter-pg`, `pg`
- `prisma.config.ts` at server root: `datasource: { url: env("DATABASE_URL") }` — a single `DATABASE_URL` env var, no discrete `POSTGRES_*` vars, no AWS IAM signer (that's the reference's prod-only path, dropped here).
- `prisma/schema.prisma`: `generator client { provider = "prisma-client"; output = "../src/generated/prisma" }`, one model:
  ```prisma
  model Item {
    id        String   @id @default(uuid())
    name      String
    createdAt DateTime @default(now())
  }
  ```
- `src/shared/database/prisma.service.ts` + `prisma.module.ts`: `PrismaService extends PrismaClient`, constructed with a `PrismaPg` adapter wrapping a `pg.Pool` built from `DATABASE_URL`. `PrismaModule` is `@Global()`, imported once in `AppModule`.
- Scripts: `db:migrate:dev` (`prisma migrate dev`), `db:generate` (`prisma generate`).

### OpenAPI / Swagger (enables Orval)
- `@nestjs/swagger` in `main.ts`: `DocumentBuilder` + `SwaggerModule.setup('docs', app, document)`.
- `src/items/` module: `ItemsController` (GET list, GET one, POST create, DELETE) + `ItemsService` using `PrismaService`. DTOs decorated for Swagger.
- `src/swagger-export.ts` + `npm run export:openapi`: boots `AppModule` headless, writes the OpenAPI document to a fixed path shared with the client (`../swagger/swagger.json` at repo root, so both `server` and `client` can read it without a Docker volume in the minimal non-Docker dev path too).

### ESLint / Prettier
- Add `eslint-plugin-import` with `import/no-cycle: error` (skip the path-zone/layering rules — no such layers exist here).
- Align rule relaxations with reference (`no-explicit-any` off, `no-floating-promises`/`no-unsafe-argument` warn).
- Leave `.prettierrc` as-is (`singleQuote` + `trailingComma: all`) — reference has no prettier config (defaults), but globalcloud's existing explicit config is a reasonable, harmless divergence and changing it isn't something the task asked for.

## Client

### i18n
- `next-intl`, locales `en` (default) + `uk`, `localePrefix: 'never'` (no URL prefix; matches reference behavior).
- `messages/en.json`, `messages/uk.json` — minimal keys for the demo page only.
- `src/i18n/routing.ts`, `request.ts`, `navigation.ts`; middleware at `src/middleware.ts` (`createMiddleware(routing)`, no auth logic — reference's auth-cookie redirect is dropped, there's no auth yet).
- Root layout moves to `app/[locale]/layout.tsx`, wraps children in `NextIntlClientProvider`.

### TanStack Query
- `@tanstack/react-query`.
- `src/shared/get-query-client.ts`: `isServer` ? new `QueryClient` : browser singleton. Defaults: `staleTime: 60_000`, default retry (no custom 401/429 handling — no auth yet).
- `app/providers.tsx` (`'use client'`), wraps children in `QueryClientProvider`.

### Orval
- `orval.config.ts`: `input.target: '../swagger/swagger.json'` (same path the server exports to), `output: { mode: 'tags-split', target: 'src/api/main.ts', schemas: 'src/api/model', client: 'react-query', override: { mutator: { path: './src/infra/api/custom-instance.ts', name: 'customInstance' } } }`.
- `src/infra/api/custom-instance.ts`: plain fetch wrapper building the base URL from `NEXT_PUBLIC_API_URL`. No auth header injection (no auth yet).
- `npm run generate:api`.
- ESLint ignores `src/api/**`.

### Demo page
- `app/[locale]/items/page.tsx`: uses the Orval-generated `useItemsControllerFindAll`/`useItemsControllerCreate` hooks to list existing items and submit a new one via a simple form. This is the concrete proof that Prisma → Nest → OpenAPI → Orval → TanStack Query is wired correctly end-to-end.

## Docker (dev only)

Single `docker-compose.yml` at repo root, one `dev` profile (no test/prod profiles, no redis, no nginx):

| service    | image/build              | port  | notes                              |
|------------|---------------------------|-------|-------------------------------------|
| `postgres` | `postgres:16-alpine`      | 5432  | named volume, healthcheck           |
| `server`   | `server/Dockerfile.dev`   | 4242  | bind-mounted source, `DATABASE_URL` points at `postgres` service |
| `client`   | `client/Dockerfile.dev`   | 3000  | bind-mounted source, `NEXT_PUBLIC_API_URL` points at `server` service |

`Dockerfile.dev` for both: single-stage `node:22-bookworm-slim`, bind-mounted source + named `node_modules` volume, entrypoint runs `npm run start:dev` (server) / `npm run dev` (client) — no build stage needed for dev.

## Makefile

```
dev:  docker compose --profile dev up --build
down: docker compose --profile dev down
e2e:  docker compose --profile dev up -d --build --wait
      (cd e2e && npx playwright test); status=$$?
      docker compose --profile dev down
      exit $$status
```

## e2e

- Root-level `e2e/` directory, own `package.json` (`@playwright/test`), own `tsconfig.json`.
- `playwright.config.ts`: `baseURL: 'http://localhost:3000'`, `testDir: './tests'`.
- One test, `tests/items.spec.ts`: navigate to `/items`, create an item through the UI form, assert it appears in the list. Proves the full stack (Docker Compose → Postgres → Prisma → Nest API → OpenAPI → Orval hooks → TanStack Query → rendered UI) works together.

## Out of scope (explicitly dropped vs. reference)

- Auth, token refresh, protected routes
- AWS IAM Postgres auth, production Dockerfiles/images, deploy scripts
- Redis, nginx/traefik, multi-slot parallel dev instances
- Prisma seed script, `prisma-jest-barrel` Jest workaround
- CI pipeline
