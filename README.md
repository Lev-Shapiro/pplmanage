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
