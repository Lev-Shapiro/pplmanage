# Dev Environment Bootstrap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bootstrap `globalcloud`'s dev tooling (Prisma+Postgres, OpenAPI/Orval, i18n, TanStack Query, dev-only Docker, Makefile, e2e) to the minimal working subset of the `wordLearningApp` reference implementation.

**Architecture:** Server (NestJS) gains Prisma/Postgres persistence and exposes an `Item` CRUD resource documented via `@nestjs/swagger`; the OpenAPI doc is exported to a shared `swagger/swagger.json` file. Client (Next.js) consumes that spec via Orval to generate typed TanStack Query hooks, wraps the app in next-intl (en/uk) and a QueryClientProvider, and renders a demo `/items` page proving the full chain. Docker Compose (dev profile only) runs postgres+server+client; a Makefile wraps `docker compose`; a root-level Playwright project exercises the demo page end-to-end.

**Tech Stack:** NestJS 11, Prisma 7 (`@prisma/adapter-pg`), `@nestjs/swagger`, Next.js 16, next-intl, `@tanstack/react-query` 5, Orval 8 (react-query mode), Docker Compose, Playwright.

## Global Constraints

- No production-level considerations: no auth, no AWS IAM DB auth, no Redis, no nginx/reverse proxy, no CI, no seed scripts, no multi-profile Docker slots.
- `DATABASE_URL` is the only DB env var the app reads at runtime (no discrete `POSTGRES_*` vars).
- i18n locales: `en` (default) + `uk`, `localePrefix: 'never'` (no URL prefix).
- Example end-to-end resource: generic `Item { id, name, createdAt }` — no domain meaning.
- Docker Compose: single `dev` profile only, three services (`postgres`, `server`, `client`).
- Makefile targets: `dev`, `down`, `e2e`.
- Every UI-visible change must be checked in both light and dark mode (Hard Rule 3).
- Never write code comments except for a hidden constraint / non-obvious workaround (Hard Rule 4).
- Full design spec: [docs/superpowers/specs/2026-07-26-dev-environment-bootstrap-design.md](../specs/2026-07-26-dev-environment-bootstrap-design.md)

---

### Task 0: Docker Desktop Bootstrap

**Files:**
- None — this task makes no repository changes, it only verifies host-machine state.

**Interfaces:**
- Consumes: nothing.
- Produces: a reachable Docker daemon + `docker compose` CLI, required by every later task that touches `docker-compose.yml`.

- [ ] **Step 1: Check whether the Docker daemon is already reachable**
  ```bash
  docker info >/dev/null 2>&1 && echo "Docker daemon is running" || echo "Docker daemon is NOT running"
  ```
  Expected: one of the two lines. If it prints "is running", skip to Step 4.

- [ ] **Step 2: Launch Docker Desktop if the daemon is down**
  ```bash
  open -a Docker
  ```
  Expected: no output (the app launches in the background; the menu-bar whale icon appears within a few seconds).

- [ ] **Step 3: Poll until the daemon accepts connections (2 minute timeout)**
  ```bash
  i=0
  until docker info >/dev/null 2>&1 || [ "$i" -ge 60 ]; do
    sleep 2
    i=$((i + 1))
  done
  docker info >/dev/null 2>&1 && echo "Docker is up" || { echo "Docker did not start within 120s"; exit 1; }
  ```
  Expected: `Docker is up`.

- [ ] **Step 4: Verify the Compose plugin is available (needed by every later `docker compose` command)**
  ```bash
  docker compose version
  ```
  Expected: a line like `Docker Compose version v2.x.x`.

No commit — this task changes no tracked files.

---

### Task 1: Root Docker Compose — postgres only

**Files:**
- Create: `docker-compose.yml`
- Create: `.gitignore` (repo root — doesn't exist yet)

**Interfaces:**
- Consumes: Docker daemon running (Task 0).
- Produces: a `postgres` service on the `dev` Compose profile, reachable at `localhost:5432` (user `postgres`, password `postgres`, database `globalcloud_dev`), backed by named volume `globalcloud_pg_data`. This unblocks `prisma migrate dev` in Task 2 before the `server`/`client` services exist.

- [ ] **Step 1: Create the root `.gitignore`**
  ```
  .DS_Store
  ```

- [ ] **Step 2: Create `docker-compose.yml` with only the `postgres` service**
  ```yaml
  services:
    postgres:
      profiles: ["dev"]
      image: postgres:16-alpine
      environment:
        POSTGRES_USER: postgres
        POSTGRES_PASSWORD: postgres
        POSTGRES_DB: globalcloud_dev
      ports:
        - "5432:5432"
      volumes:
        - globalcloud_pg_data:/var/lib/postgresql/data
      healthcheck:
        test: ["CMD-SHELL", "pg_isready -U postgres -d globalcloud_dev"]
        interval: 5s
        timeout: 5s
        retries: 8

  volumes:
    globalcloud_pg_data:
  ```

- [ ] **Step 3: Bring it up and wait for it to report healthy**
  ```bash
  docker compose --profile dev up -d postgres
  docker compose --profile dev ps
  ```
  Expected: a `postgres` row with `STATUS` eventually reading `Up ... (healthy)`. If it still says `(health: starting)`, wait a few seconds and re-run `docker compose --profile dev ps`.

- [ ] **Step 4: Verify connectivity from the host**
  ```bash
  docker compose --profile dev exec postgres pg_isready -U postgres -d globalcloud_dev
  ```
  Expected: `/var/run/postgresql:5432 - accepting connections`.

- [ ] **Step 5: Commit**
  ```bash
  git add docker-compose.yml .gitignore
  git commit -m "Add dev-profile Postgres to root Docker Compose"
  ```

---

### Task 2: Prisma + Postgres Wiring

**Files:**
- Create: `server/prisma.config.ts`
- Create: `server/prisma/schema.prisma`
- Create: `server/.env` (gitignored — not committed)
- Create: `server/.env.example`
- Modify: `server/package.json`
- Modify: `server/.gitignore`
- Create: `server/src/shared/database/prisma.service.ts`
- Create: `server/src/shared/database/prisma.module.ts`
- Modify: `server/src/app.module.ts`
- Modify: `server/src/main.ts`
- Test: `server/src/shared/database/prisma.module.spec.ts`

**Interfaces:**
- Consumes: the `postgres` container from Task 1, running and healthy (`docker compose --profile dev up -d postgres && docker compose --profile dev ps`).
- Produces: `PrismaService` (extends the generated `PrismaClient`, exposes `.item` model delegate), `@Global()` `PrismaModule` (exported, imported into `AppModule`), a generated client at `server/src/generated/prisma` (gitignored — regenerate via `npm run db:generate`), and the `DATABASE_URL` env var convention used by every later server task.

- [ ] **Step 1: Install Prisma + driver-adapter runtime deps**
  ```bash
  cd server && npm install prisma@^7.9.0 @prisma/client@^7.9.0 @prisma/adapter-pg@^7.9.0 pg@^8.22.0 dotenv@^17.4.2
  ```

- [ ] **Step 2: Install dev-only types**
  ```bash
  cd server && npm install -D @types/pg@^8.20.0
  ```

- [ ] **Step 3: Create `server/.env` and `server/.env.example`** (identical content — `.env` is already gitignored by the existing `server/.gitignore`'s `.env` line)
  ```
  DATABASE_URL="postgresql://postgres:postgres@localhost:5432/globalcloud_dev"
  ```

- [ ] **Step 4: Create `server/prisma.config.ts`**
  ```ts
  import 'dotenv/config';
  import { defineConfig, env } from 'prisma/config';

  export default defineConfig({
    schema: 'prisma/schema.prisma',
    migrations: {
      path: 'prisma/migrations',
    },
    datasource: {
      url: env('DATABASE_URL'),
    },
  });
  ```

- [ ] **Step 5: Create `server/prisma/schema.prisma`**
  ```prisma
  generator client {
    provider     = "prisma-client"
    output       = "../src/generated/prisma"
    moduleFormat = "cjs"
  }

  datasource db {
    provider = "postgresql"
  }

  model Item {
    id        String   @id @default(uuid())
    name      String
    createdAt DateTime @default(now())
  }
  ```
  `moduleFormat = "cjs"` is load-bearing: without it the generator emits ESM output that uses `import.meta.url`, which crashes under Jest's CommonJS transform the moment anything imports the generated client (see Task 2 Step 14's test).

- [ ] **Step 6: Add `db:migrate:dev` / `db:generate` scripts to `server/package.json`** — full resulting file:
  ```json
  {
    "name": "server",
    "version": "0.0.1",
    "description": "",
    "author": "",
    "private": true,
    "license": "UNLICENSED",
    "scripts": {
      "build": "nest build",
      "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
      "start": "nest start",
      "start:dev": "nest start --watch",
      "start:debug": "nest start --debug --watch",
      "start:prod": "node dist/main",
      "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
      "test": "jest",
      "test:watch": "jest --watch",
      "test:cov": "jest --coverage",
      "test:debug": "node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand",
      "test:e2e": "jest --config ./test/jest-e2e.json",
      "db:migrate:dev": "prisma migrate dev",
      "db:generate": "prisma generate"
    },
    "dependencies": {
      "@nestjs/common": "^11.0.1",
      "@nestjs/core": "^11.0.1",
      "@nestjs/platform-express": "^11.0.1",
      "@prisma/adapter-pg": "^7.9.0",
      "@prisma/client": "^7.9.0",
      "dotenv": "^17.4.2",
      "pg": "^8.22.0",
      "reflect-metadata": "^0.2.2",
      "rxjs": "^7.8.1"
    },
    "devDependencies": {
      "@eslint/eslintrc": "^3.2.0",
      "@eslint/js": "^9.18.0",
      "@nestjs/cli": "^11.0.0",
      "@nestjs/schematics": "^11.0.0",
      "@nestjs/testing": "^11.0.1",
      "@types/express": "^5.0.0",
      "@types/jest": "^30.0.0",
      "@types/node": "^22.10.7",
      "@types/pg": "^8.20.0",
      "@types/supertest": "^6.0.2",
      "eslint": "^9.18.0",
      "eslint-config-prettier": "^10.0.1",
      "eslint-plugin-prettier": "^5.2.2",
      "globals": "^16.0.0",
      "jest": "^30.0.0",
      "prettier": "^3.4.2",
      "prisma": "^7.9.0",
      "source-map-support": "^0.5.21",
      "supertest": "^7.0.0",
      "ts-jest": "^29.2.5",
      "ts-loader": "^9.5.2",
      "ts-node": "^10.9.2",
      "tsconfig-paths": "^4.2.0",
      "typescript": "^5.7.3",
      "typescript-eslint": "^8.20.0"
    },
    "jest": {
      "moduleFileExtensions": ["js", "json", "ts"],
      "rootDir": "src",
      "testRegex": ".*\\.spec\\.ts$",
      "transform": {
        "^.+\\.(t|j)s$": "ts-jest"
      },
      "collectCoverageFrom": ["**/*.(t|j)s"],
      "coverageDirectory": "../coverage",
      "testEnvironment": "node"
    }
  }
  ```

- [ ] **Step 7: Confirm Postgres is up, then run the initial migration**
  ```bash
  docker compose --profile dev ps
  cd server && npx prisma migrate dev --name init
  ```
  Expected: output ending with `Your database is now in sync with your schema.` and `✔ Generated Prisma Client`, plus a new `server/prisma/migrations/<timestamp>_init/migration.sql`.

- [ ] **Step 8: Verify the generated client landed where expected**
  ```bash
  ls server/src/generated/prisma
  ```
  Expected: `client.ts`, `enums.ts`, `models.ts`, `internal/`, `models/`, `commonInputTypes.ts` among the output.

- [ ] **Step 9: Ignore the generated client** — add to `server/.gitignore` (append under a new section, keep everything else in the existing file unchanged):
  ```
  # prisma
  /src/generated/prisma
  ```

- [ ] **Step 10: Create `server/src/shared/database/prisma.service.ts`**
  ```ts
  import { Injectable, OnModuleInit } from '@nestjs/common';
  import { PrismaPg } from '@prisma/adapter-pg';
  import { PrismaClient } from '@prisma/client';
  import { Pool } from 'pg';

  @Injectable()
  export class PrismaService extends PrismaClient implements OnModuleInit {
    constructor() {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) {
        throw new Error('DATABASE_URL must be set');
      }

      super({ adapter: new PrismaPg(new Pool({ connectionString })) });
    }

    async onModuleInit() {
      await this.$connect();
    }
  }
  ```

- [ ] **Step 11: Create `server/src/shared/database/prisma.module.ts`**
  ```ts
  import { Global, Module } from '@nestjs/common';
  import { PrismaService } from './prisma.service';

  @Global()
  @Module({
    providers: [PrismaService],
    exports: [PrismaService],
  })
  export class PrismaModule {}
  ```

- [ ] **Step 12: Import `PrismaModule` in `server/src/app.module.ts`** — full resulting file:
  ```ts
  import { Module } from '@nestjs/common';
  import { AppController } from './app.controller';
  import { AppService } from './app.service';
  import { PrismaModule } from './shared/database/prisma.module';

  @Module({
    imports: [PrismaModule],
    controllers: [AppController],
    providers: [AppService],
  })
  export class AppModule {}
  ```

- [ ] **Step 13: Load `.env` at process start in `server/src/main.ts`** — full resulting file:
  ```ts
  import 'dotenv/config';
  import { NestFactory } from '@nestjs/core';
  import { AppModule } from './app.module';

  async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    await app.listen(process.env.PORT ?? 3000);
  }
  bootstrap();
  ```

- [ ] **Step 14: Write `server/src/shared/database/prisma.module.spec.ts`**
  ```ts
  import { Test, TestingModule } from '@nestjs/testing';
  import { PrismaModule } from './prisma.module';
  import { PrismaService } from './prisma.service';

  describe('PrismaModule', () => {
    beforeAll(() => {
      process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/globalcloud_dev';
    });

    it('resolves PrismaService through NestJS DI', async () => {
      const moduleRef: TestingModule = await Test.createTestingModule({
        imports: [PrismaModule],
      }).compile();

      const service = moduleRef.get(PrismaService);

      expect(service).toBeInstanceOf(PrismaService);
    });
  });
  ```

- [ ] **Step 15: Run the test**
  ```bash
  cd server && npx jest shared/database/prisma.module.spec.ts
  ```
  Expected: `Tests: 1 passed, 1 total`. (This does not require Postgres to be up — `.compile()` alone doesn't call `onModuleInit`/`$connect`, and `pg.Pool` connects lazily.)

- [ ] **Step 16: Sanity-check the app actually boots against the real DB**
  ```bash
  cd server && timeout 15 npm run start:dev &
  sleep 8
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000
  kill %1 2>/dev/null
  ```
  Expected: `200`, and no `Failed to connect to the database` in the terminal output before it's killed.

- [ ] **Step 17: Commit**
  ```bash
  git add server/prisma.config.ts server/prisma/schema.prisma server/prisma/migrations server/.env.example server/.gitignore server/package.json server/package-lock.json server/src/shared/database server/src/app.module.ts server/src/main.ts
  git commit -m "Wire Prisma (Postgres, pg driver adapter) into NestJS"
  ```

---

### Task 3: Swagger + Items CRUD Module

**Files:**
- Create: `server/src/items/dto/create-item.dto.ts`
- Create: `server/src/items/dto/item.dto.ts`
- Create: `server/src/items/items.service.ts`
- Create: `server/src/items/items.controller.ts`
- Create: `server/src/items/items.module.ts`
- Modify: `server/src/app.module.ts`
- Modify: `server/src/main.ts`
- Modify: `server/package.json`
- Test: `server/src/items/items.service.spec.ts`
- Test: `server/test/items.e2e-spec.ts`

**Interfaces:**
- Consumes: `PrismaService` and the `Item` model from Task 2.
- Produces: `ItemsController` mounted at `/items` with methods `findAll`, `findOne`, `create`, `remove` — these exact method names drive the Orval hook names `useItemsControllerFindAll`, `useItemsControllerFindOne`, `useItemsControllerCreate`, `useItemsControllerRemove` consumed in Task 9. Also produces the OpenAPI document served at `/docs`, consumed by Task 4's export script.

- [ ] **Step 1: Install `@nestjs/swagger`**
  ```bash
  cd server && npm install @nestjs/swagger@^11.4.6
  ```

- [ ] **Step 2: Create `server/src/items/dto/create-item.dto.ts`**
  ```ts
  import { ApiProperty } from '@nestjs/swagger';

  export class CreateItemDto {
    @ApiProperty({ example: 'My first item' })
    name!: string;
  }
  ```

- [ ] **Step 3: Create `server/src/items/dto/item.dto.ts`**
  ```ts
  import { ApiProperty } from '@nestjs/swagger';

  export class ItemDto {
    @ApiProperty()
    id!: string;

    @ApiProperty()
    name!: string;

    @ApiProperty()
    createdAt!: Date;
  }
  ```

- [ ] **Step 4: Create `server/src/items/items.service.ts`**
  ```ts
  import { Injectable, NotFoundException } from '@nestjs/common';
  import { PrismaService } from '../shared/database/prisma.service';
  import { CreateItemDto } from './dto/create-item.dto';

  @Injectable()
  export class ItemsService {
    constructor(private readonly prisma: PrismaService) {}

    findAll() {
      return this.prisma.item.findMany({ orderBy: { createdAt: 'desc' } });
    }

    async findOne(id: string) {
      const item = await this.prisma.item.findUnique({ where: { id } });
      if (!item) {
        throw new NotFoundException(`Item ${id} not found`);
      }
      return item;
    }

    create(dto: CreateItemDto) {
      return this.prisma.item.create({ data: { name: dto.name } });
    }

    async remove(id: string) {
      await this.findOne(id);
      await this.prisma.item.delete({ where: { id } });
    }
  }
  ```

- [ ] **Step 5: Create `server/src/items/items.controller.ts`**
  ```ts
  import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
  import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
  import { CreateItemDto } from './dto/create-item.dto';
  import { ItemDto } from './dto/item.dto';
  import { ItemsService } from './items.service';

  @ApiTags('items')
  @Controller('items')
  export class ItemsController {
    constructor(private readonly itemsService: ItemsService) {}

    @Get()
    @ApiOkResponse({ type: ItemDto, isArray: true })
    findAll() {
      return this.itemsService.findAll();
    }

    @Get(':id')
    @ApiOkResponse({ type: ItemDto })
    findOne(@Param('id') id: string) {
      return this.itemsService.findOne(id);
    }

    @Post()
    @ApiCreatedResponse({ type: ItemDto })
    create(@Body() dto: CreateItemDto) {
      return this.itemsService.create(dto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse()
    remove(@Param('id') id: string) {
      return this.itemsService.remove(id);
    }
  }
  ```

- [ ] **Step 6: Create `server/src/items/items.module.ts`**
  ```ts
  import { Module } from '@nestjs/common';
  import { ItemsController } from './items.controller';
  import { ItemsService } from './items.service';

  @Module({
    controllers: [ItemsController],
    providers: [ItemsService],
  })
  export class ItemsModule {}
  ```

- [ ] **Step 7: Wire `ItemsModule` into `server/src/app.module.ts`** — full resulting file:
  ```ts
  import { Module } from '@nestjs/common';
  import { AppController } from './app.controller';
  import { AppService } from './app.service';
  import { ItemsModule } from './items/items.module';
  import { PrismaModule } from './shared/database/prisma.module';

  @Module({
    imports: [PrismaModule, ItemsModule],
    controllers: [AppController],
    providers: [AppService],
  })
  export class AppModule {}
  ```

- [ ] **Step 8: Wire Swagger + bump default port to 4242 in `server/src/main.ts`** — full resulting file:
  ```ts
  import 'dotenv/config';
  import { NestFactory } from '@nestjs/core';
  import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
  import { AppModule } from './app.module';

  async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    const config = new DocumentBuilder()
      .setTitle('Globalcloud API')
      .setDescription('The Globalcloud API')
      .setVersion('1.0')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);

    await app.listen(process.env.PORT ?? 4242);
  }
  bootstrap();
  ```

- [ ] **Step 9: Add `@nestjs/swagger` to `server/package.json` dependencies** — full resulting file:
  ```json
  {
    "name": "server",
    "version": "0.0.1",
    "description": "",
    "author": "",
    "private": true,
    "license": "UNLICENSED",
    "scripts": {
      "build": "nest build",
      "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
      "start": "nest start",
      "start:dev": "nest start --watch",
      "start:debug": "nest start --debug --watch",
      "start:prod": "node dist/main",
      "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
      "test": "jest",
      "test:watch": "jest --watch",
      "test:cov": "jest --coverage",
      "test:debug": "node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand",
      "test:e2e": "jest --config ./test/jest-e2e.json",
      "db:migrate:dev": "prisma migrate dev",
      "db:generate": "prisma generate"
    },
    "dependencies": {
      "@nestjs/common": "^11.0.1",
      "@nestjs/core": "^11.0.1",
      "@nestjs/platform-express": "^11.0.1",
      "@nestjs/swagger": "^11.4.6",
      "@prisma/adapter-pg": "^7.9.0",
      "@prisma/client": "^7.9.0",
      "dotenv": "^17.4.2",
      "pg": "^8.22.0",
      "reflect-metadata": "^0.2.2",
      "rxjs": "^7.8.1"
    },
    "devDependencies": {
      "@eslint/eslintrc": "^3.2.0",
      "@eslint/js": "^9.18.0",
      "@nestjs/cli": "^11.0.0",
      "@nestjs/schematics": "^11.0.0",
      "@nestjs/testing": "^11.0.1",
      "@types/express": "^5.0.0",
      "@types/jest": "^30.0.0",
      "@types/node": "^22.10.7",
      "@types/pg": "^8.20.0",
      "@types/supertest": "^6.0.2",
      "eslint": "^9.18.0",
      "eslint-config-prettier": "^10.0.1",
      "eslint-plugin-prettier": "^5.2.2",
      "globals": "^16.0.0",
      "jest": "^30.0.0",
      "prettier": "^3.4.2",
      "prisma": "^7.9.0",
      "source-map-support": "^0.5.21",
      "supertest": "^7.0.0",
      "ts-jest": "^29.2.5",
      "ts-loader": "^9.5.2",
      "ts-node": "^10.9.2",
      "tsconfig-paths": "^4.2.0",
      "typescript": "^5.7.3",
      "typescript-eslint": "^8.20.0"
    },
    "jest": {
      "moduleFileExtensions": ["js", "json", "ts"],
      "rootDir": "src",
      "testRegex": ".*\\.spec\\.ts$",
      "transform": {
        "^.+\\.(t|j)s$": "ts-jest"
      },
      "collectCoverageFrom": ["**/*.(t|j)s"],
      "coverageDirectory": "../coverage",
      "testEnvironment": "node"
    }
  }
  ```

- [ ] **Step 10: Write `server/src/items/items.service.spec.ts`** (mocks `PrismaService`)
  ```ts
  import { NotFoundException } from '@nestjs/common';
  import { Test, TestingModule } from '@nestjs/testing';
  import { PrismaService } from '../shared/database/prisma.service';
  import { ItemsService } from './items.service';

  describe('ItemsService', () => {
    let service: ItemsService;
    let prisma: { item: Record<string, jest.Mock> };

    beforeEach(async () => {
      prisma = {
        item: {
          findMany: jest.fn(),
          findUnique: jest.fn(),
          create: jest.fn(),
          delete: jest.fn(),
        },
      };

      const module: TestingModule = await Test.createTestingModule({
        providers: [ItemsService, { provide: PrismaService, useValue: prisma }],
      }).compile();

      service = module.get(ItemsService);
    });

    it('lists items ordered by newest first', async () => {
      prisma.item.findMany.mockResolvedValue([{ id: '1', name: 'a', createdAt: new Date() }]);

      const result = await service.findAll();

      expect(prisma.item.findMany).toHaveBeenCalledWith({ orderBy: { createdAt: 'desc' } });
      expect(result).toHaveLength(1);
    });

    it('throws NotFoundException when the item does not exist', async () => {
      prisma.item.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });

    it('creates an item with the given name', async () => {
      prisma.item.create.mockResolvedValue({ id: '1', name: 'New', createdAt: new Date() });

      const result = await service.create({ name: 'New' });

      expect(prisma.item.create).toHaveBeenCalledWith({ data: { name: 'New' } });
      expect(result.name).toBe('New');
    });

    it('deletes an existing item', async () => {
      prisma.item.findUnique.mockResolvedValue({ id: '1', name: 'a', createdAt: new Date() });
      prisma.item.delete.mockResolvedValue(undefined);

      await service.remove('1');

      expect(prisma.item.delete).toHaveBeenCalledWith({ where: { id: '1' } });
    });
  });
  ```

- [ ] **Step 11: Run the unit test**
  ```bash
  cd server && npx jest items/items.service.spec.ts
  ```
  Expected: `Tests: 4 passed, 4 total`.

- [ ] **Step 12: Write `server/test/items.e2e-spec.ts`** (full HTTP stack via supertest, `PrismaService` stubbed so no live DB is needed)
  ```ts
  import { INestApplication } from '@nestjs/common';
  import { Test, TestingModule } from '@nestjs/testing';
  import * as request from 'supertest';
  import { App } from 'supertest/types';
  import { AppModule } from '../src/app.module';
  import { PrismaService } from '../src/shared/database/prisma.service';

  describe('ItemsController (e2e)', () => {
    let app: INestApplication<App>;
    const items = new Map<string, { id: string; name: string; createdAt: Date }>();
    let counter = 0;

    const prismaStub = {
      item: {
        findMany: () =>
          Promise.resolve(
            [...items.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
          ),
        findUnique: ({ where: { id } }: { where: { id: string } }) =>
          Promise.resolve(items.get(id) ?? null),
        create: ({ data: { name } }: { data: { name: string } }) => {
          counter += 1;
          const item = { id: String(counter), name, createdAt: new Date() };
          items.set(item.id, item);
          return Promise.resolve(item);
        },
        delete: ({ where: { id } }: { where: { id: string } }) => {
          items.delete(id);
          return Promise.resolve();
        },
      },
    };

    beforeAll(async () => {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PrismaService)
        .useValue(prismaStub)
        .compile();

      app = moduleFixture.createNestApplication();
      await app.init();
    });

    afterAll(async () => {
      await app.close();
    });

    it('creates and then lists an item', async () => {
      await request(app.getHttpServer())
        .post('/items')
        .send({ name: 'First item' })
        .expect(201)
        .expect((res) => {
          expect(res.body.name).toBe('First item');
        });

      await request(app.getHttpServer())
        .get('/items')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveLength(1);
          expect(res.body[0].name).toBe('First item');
        });
    });

    it('deletes an item', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/items')
        .send({ name: 'To delete' })
        .expect(201);

      await request(app.getHttpServer()).delete(`/items/${createRes.body.id}`).expect(204);
      await request(app.getHttpServer()).get(`/items/${createRes.body.id}`).expect(404);
    });
  });
  ```

- [ ] **Step 13: Run the e2e test**
  ```bash
  cd server && npm run test:e2e
  ```
  Expected: `Tests: 2 passed, 2 total`.

- [ ] **Step 14: Manual smoke check against the real DB**
  ```bash
  docker compose --profile dev ps
  cd server && timeout 20 npm run start:dev &
  sleep 8
  curl -s -X POST http://localhost:4242/items -H "Content-Type: application/json" -d '{"name":"Curl Item"}'
  curl -s http://localhost:4242/items
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:4242/docs
  kill %1 2>/dev/null
  ```
  Expected: the POST returns a JSON object with `"name":"Curl Item"`; the GET returns an array containing it; the `/docs` check prints `200`.

- [ ] **Step 15: Commit**
  ```bash
  git add server/src/items server/src/app.module.ts server/src/main.ts server/package.json server/package-lock.json server/test/items.e2e-spec.ts
  git commit -m "Add Items CRUD module with Swagger documentation"
  ```

---

### Task 4: OpenAPI Export Script

**Files:**
- Create: `server/src/swagger-export.ts`
- Modify: `server/package.json`
- Modify: `.gitignore` (repo root)

**Interfaces:**
- Consumes: `AppModule` fully wired with `PrismaModule` + `ItemsModule` (Task 3), the `postgres` container healthy (Task 1), `DATABASE_URL` (Task 2).
- Produces: `swagger/swagger.json` at the repo root — the exact file Task 8's `orval.config.ts` reads via `input.target: '../swagger/swagger.json'`.

- [ ] **Step 1: Create `server/src/swagger-export.ts`**
  ```ts
  import 'dotenv/config';
  import { mkdirSync, writeFileSync } from 'fs';
  import { dirname, resolve } from 'path';
  import { NestFactory } from '@nestjs/core';
  import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
  import { AppModule } from './app.module';

  async function exportSwagger() {
    const app = await NestFactory.create(AppModule, { logger: false });

    const config = new DocumentBuilder()
      .setTitle('Globalcloud API')
      .setDescription('The Globalcloud API')
      .setVersion('1.0')
      .build();
    const document = SwaggerModule.createDocument(app, config);

    // server/src -> server -> repo root -> swagger/swagger.json. The client's
    // orval.config.ts reads this same relative path so both apps can share the
    // OpenAPI doc without a Docker volume in the non-Docker dev flow too.
    const outputPath = resolve(__dirname, '../../swagger/swagger.json');
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, JSON.stringify(document, null, 2));
    console.log(`Swagger JSON written to ${outputPath}`);

    await app.close();
    process.exit(0);
  }

  exportSwagger().catch((error) => {
    console.error(error);
    process.exit(1);
  });
  ```

- [ ] **Step 2: Add the `export:openapi` script to `server/package.json`** — full resulting `scripts` block (rest of file unchanged from Task 3's version):
  ```json
  {
    "scripts": {
      "build": "nest build",
      "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
      "start": "nest start",
      "start:dev": "nest start --watch",
      "start:debug": "nest start --debug --watch",
      "start:prod": "node dist/main",
      "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
      "test": "jest",
      "test:watch": "jest --watch",
      "test:cov": "jest --coverage",
      "test:debug": "node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand",
      "test:e2e": "jest --config ./test/jest-e2e.json",
      "db:migrate:dev": "prisma migrate dev",
      "db:generate": "prisma generate",
      "export:openapi": "ts-node src/swagger-export.ts"
    }
  }
  ```

- [ ] **Step 3: Ignore the generated doc — append to root `.gitignore`** (full resulting file):
  ```
  .DS_Store

  # generated OpenAPI doc (regenerate with `npm run export:openapi` in server/)
  /swagger/
  ```

- [ ] **Step 4: Confirm Postgres is healthy, then run the export**
  ```bash
  docker compose --profile dev ps
  cd server && npm run export:openapi
  ```
  Expected: `Swagger JSON written to .../globalcloud/swagger/swagger.json`.

- [ ] **Step 5: Verify the file's shape**
  ```bash
  cat swagger/swagger.json | head -c 400
  ```
  Expected: JSON starting with `"openapi": "3.0.0"` (or similar) and, further in, a `"paths"` object containing `"/items"`.

- [ ] **Step 6: Commit** (note: `swagger/swagger.json` itself stays untracked, per Step 3)
  ```bash
  git add server/src/swagger-export.ts server/package.json .gitignore
  git commit -m "Add OpenAPI export script for Orval consumption"
  ```

---

### Task 5: Server ESLint Sync

**Files:**
- Modify: `server/eslint.config.mjs`
- Modify: `server/package.json`

**Interfaces:**
- Consumes: nothing new.
- Produces: `import/no-cycle: error` enforced across `server/src`, matching the reference project's relaxed TS rule set.

- [ ] **Step 1: Install `eslint-plugin-import`**
  ```bash
  cd server && npm install -D eslint-plugin-import@^2.32.0
  ```

- [ ] **Step 2: Replace `server/eslint.config.mjs`** — full resulting file:
  ```js
  // @ts-check
  import eslint from '@eslint/js';
  import importPlugin from 'eslint-plugin-import';
  import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
  import globals from 'globals';
  import tseslint from 'typescript-eslint';

  export default tseslint.config(
    {
      ignores: ['eslint.config.mjs'],
    },
    eslint.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    eslintPluginPrettierRecommended,
    {
      plugins: {
        import: importPlugin,
      },
      languageOptions: {
        globals: {
          ...globals.node,
          ...globals.jest,
        },
        sourceType: 'commonjs',
        parserOptions: {
          projectService: true,
          tsconfigRootDir: import.meta.dirname,
        },
      },
    },
    {
      rules: {
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-floating-promises': 'warn',
        '@typescript-eslint/no-unsafe-argument': 'warn',
        'import/no-cycle': 'error',
      },
    },
  );
  ```
  (No `import/no-restricted-paths` zones — there are no domain/infra/app layers in this codebase.)

- [ ] **Step 3: Show `server/package.json`'s `devDependencies` with the new entry added** (rest of file unchanged from Task 4):
  ```json
  {
    "devDependencies": {
      "@eslint/eslintrc": "^3.2.0",
      "@eslint/js": "^9.18.0",
      "@nestjs/cli": "^11.0.0",
      "@nestjs/schematics": "^11.0.0",
      "@nestjs/testing": "^11.0.1",
      "@types/express": "^5.0.0",
      "@types/jest": "^30.0.0",
      "@types/node": "^22.10.7",
      "@types/pg": "^8.20.0",
      "@types/supertest": "^6.0.2",
      "eslint": "^9.18.0",
      "eslint-config-prettier": "^10.0.1",
      "eslint-plugin-import": "^2.32.0",
      "eslint-plugin-prettier": "^5.2.2",
      "globals": "^16.0.0",
      "jest": "^30.0.0",
      "prettier": "^3.4.2",
      "prisma": "^7.9.0",
      "source-map-support": "^0.5.21",
      "supertest": "^7.0.0",
      "ts-jest": "^29.2.5",
      "ts-loader": "^9.5.2",
      "ts-node": "^10.9.2",
      "tsconfig-paths": "^4.2.0",
      "typescript": "^5.7.3",
      "typescript-eslint": "^8.20.0"
    }
  }
  ```

- [ ] **Step 4: Run lint**
  ```bash
  cd server && npm run lint
  ```
  Expected: exits 0, no `import/no-cycle` errors (the codebase has no import cycles yet).

- [ ] **Step 5: Commit**
  ```bash
  git add server/eslint.config.mjs server/package.json server/package-lock.json
  git commit -m "Sync server ESLint config with eslint-plugin-import"
  ```

---

### Task 6: Client i18n (next-intl)

**Files:**
- Create: `client/src/i18n/routing.ts`
- Create: `client/src/i18n/navigation.ts`
- Create: `client/src/i18n/request.ts`
- Create: `client/proxy.ts`
- Create: `client/messages/en.json`
- Create: `client/messages/uk.json`
- Modify: `client/next.config.ts`
- Modify: `client/tsconfig.json`
- Modify: `client/package.json`
- Move + Modify: `client/app/layout.tsx` → `client/app/[locale]/layout.tsx`
- Move: `client/app/page.tsx` → `client/app/[locale]/page.tsx` (content unchanged)

**Interfaces:**
- Consumes: nothing new (pure client scaffolding).
- Produces: `routing` (locales `en`/`uk`, default `en`, `localePrefix: 'never'`) importable from `@/i18n/routing`; the app is now rooted at `app/[locale]`, which every later page (Task 9) lives under.

- [ ] **Step 1: Install next-intl**
  ```bash
  cd client && npm install next-intl@^4.13.4
  ```

- [ ] **Step 2: Add path aliases to `client/tsconfig.json`** — full resulting file:
  ```json
  {
    "compilerOptions": {
      "target": "ES2017",
      "lib": ["dom", "dom.iterable", "esnext"],
      "allowJs": true,
      "skipLibCheck": true,
      "strict": true,
      "noEmit": true,
      "esModuleInterop": true,
      "module": "esnext",
      "moduleResolution": "bundler",
      "resolveJsonModule": true,
      "isolatedModules": true,
      "jsx": "react-jsx",
      "incremental": true,
      "plugins": [
        {
          "name": "next"
        }
      ],
      "paths": {
        "@/*": ["./src/*"],
        "@/messages/*": ["./messages/*"]
      }
    },
    "include": [
      "next-env.d.ts",
      "**/*.ts",
      "**/*.tsx",
      ".next/types/**/*.ts",
      ".next/dev/types/**/*.ts",
      "**/*.mts"
    ],
    "exclude": ["node_modules"]
  }
  ```
  This introduces `client/src/` as the home for non-routing code (i18n, and later `shared/`, `infra/`, the Orval output) while `app/` stays at `client/app` — Next.js only requires `app/`/`pages/` to sit consistently at the root or under `src/`; other library code can live under `src/` independently.

- [ ] **Step 3: Create `client/src/i18n/routing.ts`**
  ```ts
  import { defineRouting } from 'next-intl/routing';

  export const routing = defineRouting({
    locales: ['en', 'uk'],
    defaultLocale: 'en',
    localePrefix: 'never',
  });
  ```

- [ ] **Step 4: Create `client/src/i18n/navigation.ts`**
  ```ts
  import { createNavigation } from 'next-intl/navigation';
  import { routing } from './routing';

  export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
  ```

- [ ] **Step 5: Create `client/src/i18n/request.ts`**
  ```ts
  import { hasLocale } from 'next-intl';
  import { getRequestConfig } from 'next-intl/server';
  import { routing } from './routing';

  export default getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

    return {
      locale,
      messages: (await import(`../../messages/${locale}.json`)).default,
    };
  });
  ```

- [ ] **Step 6: Create `client/messages/en.json`**
  ```json
  {
    "Items": {
      "title": "Items",
      "namePlaceholder": "Item name",
      "addButton": "Add item",
      "empty": "No items yet. Add the first one above."
    }
  }
  ```

- [ ] **Step 7: Create `client/messages/uk.json`**
  ```json
  {
    "Items": {
      "title": "Елементи",
      "namePlaceholder": "Назва елемента",
      "addButton": "Додати елемент",
      "empty": "Ще немає елементів. Додайте перший вище."
    }
  }
  ```

- [ ] **Step 8: Wrap `client/next.config.ts` with the next-intl plugin** — full resulting file:
  ```ts
  import type { NextConfig } from 'next';
  import createNextIntlPlugin from 'next-intl/plugin';

  const nextConfig: NextConfig = {};

  const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

  export default withNextIntl(nextConfig);
  ```

- [ ] **Step 9: Create `client/proxy.ts`**
  ```ts
  // Must live at the client root, not client/src/ — Next.js requires
  // proxy.ts beside the top-level route directory, and app/ lives at
  // client/app (not client/src/app).
  import createMiddleware from 'next-intl/middleware';
  import { routing } from '@/i18n/routing';

  export default createMiddleware(routing);

  export const config = {
    matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
  };
  ```

- [ ] **Step 10: Move and edit the root layout**
  ```bash
  mkdir -p "client/app/[locale]"
  git -C client mv app/layout.tsx "app/[locale]/layout.tsx"
  ```
  Replace `client/app/[locale]/layout.tsx` content — full resulting file:
  ```tsx
  import type { Metadata } from 'next';
  import { hasLocale, NextIntlClientProvider } from 'next-intl';
  import { notFound } from 'next/navigation';
  import { Geist, Geist_Mono } from 'next/font/google';
  import { routing } from '@/i18n/routing';
  import '../globals.css';

  const geistSans = Geist({
    variable: '--font-geist-sans',
    subsets: ['latin'],
  });

  const geistMono = Geist_Mono({
    variable: '--font-geist-mono',
    subsets: ['latin'],
  });

  export const metadata: Metadata = {
    title: 'globalcloud',
    description: 'globalcloud dev environment bootstrap',
  };

  export default async function RootLayout({
    children,
    params,
  }: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
  }>) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) {
      notFound();
    }

    return (
      <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
        <body className="min-h-full flex flex-col">
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </body>
      </html>
    );
  }
  ```

- [ ] **Step 11: Move the home page unchanged**
  ```bash
  git -C client mv app/page.tsx "app/[locale]/page.tsx"
  ```

- [ ] **Step 12: Verify it renders**
  ```bash
  cd client && timeout 25 npm run dev &
  sleep 12
  curl -s http://localhost:3000/ | grep -o '<html lang="[a-z]*"'
  kill %1 2>/dev/null
  ```
  Expected: `<html lang="en"`.

- [ ] **Step 13: Commit**
  ```bash
  git add client/src/i18n client/proxy.ts client/messages client/next.config.ts client/tsconfig.json client/package.json client/package-lock.json "client/app/[locale]"
  git status
  git commit -m "Add next-intl i18n (en, uk) and move app router under [locale]"
  ```

---

### Task 7: TanStack Query

**Files:**
- Create: `client/src/shared/get-query-client.ts`
- Create: `client/app/providers.tsx`
- Modify: `client/app/[locale]/layout.tsx`
- Modify: `client/package.json`

**Interfaces:**
- Consumes: `client/app/[locale]/layout.tsx` from Task 6.
- Produces: `getQueryClient()` from `@/shared/get-query-client`; `<Providers>` from `../providers` wrapping `QueryClientProvider` — consumed implicitly by every page under `app/[locale]`, including Task 9's items page.

- [ ] **Step 1: Install TanStack Query**
  ```bash
  cd client && npm install @tanstack/react-query@^5.101.4
  ```

- [ ] **Step 2: Create `client/src/shared/get-query-client.ts`**
  ```ts
  import { isServer, QueryClient } from '@tanstack/react-query';

  function makeQueryClient() {
    return new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 60 * 1000,
        },
      },
    });
  }

  let browserQueryClient: QueryClient | undefined;

  export function getQueryClient() {
    if (isServer) {
      return makeQueryClient();
    }
    if (!browserQueryClient) {
      browserQueryClient = makeQueryClient();
    }
    return browserQueryClient;
  }
  ```

- [ ] **Step 3: Create `client/app/providers.tsx`**
  ```tsx
  'use client';

  import { QueryClientProvider } from '@tanstack/react-query';
  import type { ReactNode } from 'react';
  import { getQueryClient } from '@/shared/get-query-client';

  export function Providers({ children }: { children: ReactNode }) {
    const queryClient = getQueryClient();

    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  ```

- [ ] **Step 4: Wrap `Providers` into `client/app/[locale]/layout.tsx`** — full resulting file:
  ```tsx
  import type { Metadata } from 'next';
  import { hasLocale, NextIntlClientProvider } from 'next-intl';
  import { notFound } from 'next/navigation';
  import { Geist, Geist_Mono } from 'next/font/google';
  import { routing } from '@/i18n/routing';
  import { Providers } from '../providers';
  import '../globals.css';

  const geistSans = Geist({
    variable: '--font-geist-sans',
    subsets: ['latin'],
  });

  const geistMono = Geist_Mono({
    variable: '--font-geist-mono',
    subsets: ['latin'],
  });

  export const metadata: Metadata = {
    title: 'globalcloud',
    description: 'globalcloud dev environment bootstrap',
  };

  export default async function RootLayout({
    children,
    params,
  }: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
  }>) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) {
      notFound();
    }

    return (
      <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
        <body className="min-h-full flex flex-col">
          <NextIntlClientProvider>
            <Providers>{children}</Providers>
          </NextIntlClientProvider>
        </body>
      </html>
    );
  }
  ```

- [ ] **Step 5: Verify it still builds**
  ```bash
  cd client && npm run build
  ```
  Expected: build succeeds (`✓ Compiled successfully`), no type errors from the new `Providers` wiring.

- [ ] **Step 6: Commit**
  ```bash
  git add client/src/shared client/app/providers.tsx "client/app/[locale]/layout.tsx" client/package.json client/package-lock.json
  git commit -m "Add TanStack Query provider"
  ```

---

### Task 8: Orval-Generated API Client

**Files:**
- Create: `client/orval.config.ts`
- Create: `client/src/infra/api/custom-instance.ts`
- Modify: `client/package.json`
- Modify: `client/.gitignore`
- Generated (not hand-written, produced by Step 6): `client/src/api/**`

**Interfaces:**
- Consumes: `swagger/swagger.json` (Task 4); the `ItemsController` method names `findAll`/`findOne`/`create`/`remove` (Task 3).
- Produces: generated hooks `useItemsControllerFindAll`, `useItemsControllerFindOne`, `useItemsControllerCreate`, `useItemsControllerRemove` importable from `@/api/items/items`; the `customInstance` fetch mutator. Consumed by Task 9's items page.

- [ ] **Step 1: Install Orval**
  ```bash
  cd client && npm install -D orval@^8.23.0
  ```

- [ ] **Step 2: Create `client/orval.config.ts`**
  ```ts
  import { defineConfig } from 'orval';

  export default defineConfig({
    main: {
      input: {
        target: '../swagger/swagger.json',
      },
      output: {
        mode: 'tags-split',
        target: 'src/api/main.ts',
        schemas: 'src/api/model',
        client: 'react-query',
        override: {
          mutator: {
            path: './src/infra/api/custom-instance.ts',
            name: 'customInstance',
          },
        },
      },
    },
  });
  ```

- [ ] **Step 3: Create `client/src/infra/api/custom-instance.ts`**
  ```ts
  export interface CustomError extends Error {
    statusCode?: number;
    data?: unknown;
  }

  function getBaseUrl(): string {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
      throw new Error('NEXT_PUBLIC_API_URL must be set');
    }
    return baseUrl;
  }

  export const customInstance = async <T>(
    url: string,
    config: RequestInit & { params?: Record<string, unknown> },
  ): Promise<T> => {
    const { params, ...rest } = config;
    const urlWithParams = new URL(url, getBaseUrl());

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          urlWithParams.searchParams.append(key, String(value));
        }
      });
    }

    const response = await fetch(urlWithParams.toString(), {
      ...rest,
      cache: 'no-store',
    });

    const body = [204, 205, 304].includes(response.status) ? null : await response.text();
    const data = (body ? JSON.parse(body) : {}) as unknown;

    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'message' in data && typeof (data as { message?: unknown }).message === 'string'
          ? (data as { message: string }).message
          : 'Network response was not ok';

      const error = new Error(message) as CustomError;
      error.statusCode = response.status;
      error.data = data;
      throw error;
    }

    // Orval's generated response types assume the mutator resolves
    // { data, status, headers } — matching that shape keeps the generated
    // hook types (e.g. itemsControllerFindAllResponse200) accurate.
    return { data, status: response.status, headers: response.headers } as T;
  };
  ```

- [ ] **Step 4: Add the `generate:api` script to `client/package.json`** — full resulting file:
  ```json
  {
    "name": "globalcloud",
    "version": "0.1.0",
    "private": true,
    "scripts": {
      "dev": "next dev",
      "build": "next build",
      "start": "next start",
      "lint": "eslint",
      "generate:api": "orval --config orval.config.ts"
    },
    "dependencies": {
      "@tanstack/react-query": "^5.101.4",
      "next": "16.2.12",
      "next-intl": "^4.13.4",
      "react": "19.2.4",
      "react-dom": "19.2.4"
    },
    "devDependencies": {
      "@tailwindcss/postcss": "^4",
      "@types/node": "^20",
      "@types/react": "^19",
      "@types/react-dom": "^19",
      "eslint": "^9",
      "eslint-config-next": "16.2.12",
      "orval": "^8.23.0",
      "tailwindcss": "^4",
      "typescript": "^5"
    }
  }
  ```

- [ ] **Step 5: Ignore the generated output — append to `client/.gitignore`** (full resulting file):
  ```
  # See https://help.github.com/articles/ignoring-files/ for more about ignoring files.

  # dependencies
  /node_modules
  /.pnp
  .pnp.*
  .yarn/*
  !.yarn/patches
  !.yarn/plugins
  !.yarn/releases
  !.yarn/versions

  # testing
  /coverage

  # next.js
  /.next/
  /out/

  # production
  /build

  # misc
  .DS_Store
  *.pem

  # debug
  npm-debug.log*
  yarn-debug.log*
  yarn-error.log*
  .pnpm-debug.log*

  # env files (can opt-in for committing if needed)
  .env*

  # vercel
  .vercel

  # typescript
  *.tsbuildinfo
  next-env.d.ts

  # generated api client
  /src/api/
  ```

- [ ] **Step 6: Confirm `swagger/swagger.json` exists, then generate**
  ```bash
  ls swagger/swagger.json
  cd client && npm run generate:api
  ```
  Expected: Orval logs something like `🎉 main - Your OpenAPI spec has been converted into ready to use orval components!`, and `client/src/api/main.ts`, `client/src/api/model/*.ts`, `client/src/api/items/items.ts` now exist.

- [ ] **Step 7: Confirm the generated hook names**
  ```bash
  grep -n "^export const use" client/src/api/items/items.ts
  ```
  Expected: `useItemsControllerFindAll`, `useItemsControllerFindOne`, `useItemsControllerCreate`, `useItemsControllerRemove` — matching `ItemsController`'s `findAll`/`findOne`/`create`/`remove` methods from Task 3 (Orval's naming convention is `use` + `<ControllerClassName>` + `<methodName in PascalCase>`).

- [ ] **Step 8: Commit** (generated `src/api/**` is gitignored, so only hand-written files are added)
  ```bash
  git add client/orval.config.ts client/src/infra client/package.json client/package-lock.json client/.gitignore
  git commit -m "Add Orval-generated React Query API client"
  ```

---

### Task 9: Items Demo Page

**Files:**
- Create: `client/app/[locale]/items/page.tsx`

**Interfaces:**
- Consumes: `useItemsControllerFindAll`, `useItemsControllerCreate` from `@/api/items/items` (Task 8); `Items.*` message keys from `client/messages/{en,uk}.json` (Task 6); `<Providers>` wrapping from `client/app/[locale]/layout.tsx` (Task 7).
- Produces: the `/items` route — the target page for Task 13's Playwright test.

- [ ] **Step 1: Create `client/app/[locale]/items/page.tsx`**
  ```tsx
  'use client';

  import { useState, type FormEvent } from 'react';
  import { useTranslations } from 'next-intl';
  import { useItemsControllerCreate, useItemsControllerFindAll } from '@/api/items/items';

  export default function ItemsPage() {
    const t = useTranslations('Items');
    const [name, setName] = useState('');

    const itemsQuery = useItemsControllerFindAll();
    const createItem = useItemsControllerCreate({
      mutation: {
        onSuccess: () => {
          setName('');
          void itemsQuery.refetch();
        },
      },
    });

    const items = itemsQuery.data?.data ?? [];

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      if (!name.trim()) return;
      createItem.mutate({ data: { name } });
    }

    return (
      <main className="flex flex-1 flex-col items-center gap-6 bg-zinc-50 px-16 py-32 dark:bg-black">
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">{t('title')}</h1>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <label htmlFor="item-name" className="sr-only">
            {t('namePlaceholder')}
          </label>
          <input
            id="item-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('namePlaceholder')}
            className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-black dark:text-zinc-50"
          />
          <button
            type="submit"
            className="rounded bg-foreground px-4 py-2 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
          >
            {t('addButton')}
          </button>
        </form>

        <ul className="flex w-full max-w-md flex-col gap-2">
          {items.length === 0 && <li className="text-zinc-600 dark:text-zinc-400">{t('empty')}</li>}
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded border border-zinc-200 px-3 py-2 dark:border-zinc-800 dark:text-zinc-50"
            >
              {item.name}
            </li>
          ))}
        </ul>
      </main>
    );
  }
  ```

- [ ] **Step 2: Start both apps and smoke-test the route**
  ```bash
  docker compose --profile dev ps
  cd server && timeout 30 npm run start:dev &
  cd client && NEXT_PUBLIC_API_URL=http://localhost:4242 timeout 30 npm run dev &
  sleep 12
  curl -s http://localhost:3000/items | grep -o '<h1[^<]*<[^>]*>' 
  ```
  Expected: output containing `Items` (the rendered `<h1>`).

- [ ] **Step 3: Screenshot light + dark mode (Hard Rule 3)**
  Use the browser preview tool: open `http://localhost:3000/items`, screenshot with `colorScheme: "light"`, then again with `colorScheme: "dark"`. Confirm the form, heading, and empty-state text are legible and correctly themed in both (the page uses `dark:` Tailwind variants already present in Task 9's className strings).

- [ ] **Step 4: Stop the dev servers**
  ```bash
  kill %1 %2 2>/dev/null
  ```

- [ ] **Step 5: Commit**
  ```bash
  git add "client/app/[locale]/items"
  git commit -m "Add Items demo page using generated Orval hooks"
  ```

---

### Task 10: Client ESLint Sync

**Files:**
- Modify: `client/eslint.config.mjs`
- Modify: `client/package.json`

**Interfaces:**
- Consumes: `src/api/**` from Task 8 (must be excluded from lint).
- Produces: `jsx-a11y` recommended rules enforced across `client/app` and `client/src`.

- [ ] **Step 1: Install `eslint-plugin-jsx-a11y`**
  ```bash
  cd client && npm install -D eslint-plugin-jsx-a11y@^6.10.2
  ```

- [ ] **Step 2: Replace `client/eslint.config.mjs`** — full resulting file:
  ```js
  import { defineConfig, globalIgnores } from "eslint/config";
  import nextVitals from "eslint-config-next/core-web-vitals";
  import nextTs from "eslint-config-next/typescript";
  import jsxA11y from "eslint-plugin-jsx-a11y";

  const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
      rules: {
        ...jsxA11y.configs.recommended.rules,
      },
    },
    // Override default ignores of eslint-config-next.
    globalIgnores([
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "src/api/**",
    ]),
  ]);

  export default eslintConfig;
  ```

  Note: no `plugins: { "jsx-a11y": jsxA11y }` block — `eslint-config-next` already
  registers the `jsx-a11y` plugin internally, and re-declaring it here conflicts
  with that registration.

- [ ] **Step 3: Show `client/package.json`'s `devDependencies` with the new entry** (rest of file unchanged from Task 8):
  ```json
  {
    "devDependencies": {
      "@tailwindcss/postcss": "^4",
      "@types/node": "^20",
      "@types/react": "^19",
      "@types/react-dom": "^19",
      "eslint": "^9",
      "eslint-config-next": "16.2.12",
      "eslint-plugin-jsx-a11y": "^6.10.2",
      "orval": "^8.23.0",
      "tailwindcss": "^4",
      "typescript": "^5"
    }
  }
  ```

- [ ] **Step 4: Run lint**
  ```bash
  cd client && npm run lint
  ```
  Expected: exits 0 — the `<label htmlFor="item-name">` in Task 9's page already satisfies `jsx-a11y/label-has-associated-control`.

- [ ] **Step 5: Commit**
  ```bash
  git add client/eslint.config.mjs client/package.json client/package-lock.json
  git commit -m "Sync client ESLint config with eslint-plugin-jsx-a11y"
  ```

---

### Task 11: Docker Dev Images for Server + Client

**Files:**
- Create: `server/Dockerfile.dev`
- Create: `server/.dockerignore`
- Create: `client/Dockerfile.dev`
- Create: `client/.dockerignore`
- Modify: `docker-compose.yml`

**Interfaces:**
- Consumes: the `postgres` service (Task 1); `server`'s `start:dev` script (Task 2); `client`'s `dev` script (Task 6/7); the already-applied migration in the `globalcloud_pg_data` volume (Task 2 — the volume is reused, `docker compose down` without `-v` never deletes it).
- Produces: `server` service on `:4242` and `client` service on `:3000`, both on the `dev` profile — consumed by Task 12's Makefile and Task 13's e2e run.

- [ ] **Step 1: Create `server/.dockerignore`**
  ```
  node_modules
  dist
  .env
  npm-debug.log*
  ```

- [ ] **Step 2: Create `client/.dockerignore`**
  ```
  node_modules
  .next
  npm-debug.log*
  ```

- [ ] **Step 3: Create `server/Dockerfile.dev`**
  ```dockerfile
  FROM node:22-bookworm-slim

  WORKDIR /app

  COPY package.json package-lock.json ./
  RUN npm install

  EXPOSE 4242

  CMD ["npm", "run", "start:dev"]
  ```
  `COPY` + `RUN npm install` bakes `node_modules` into the image layer; when Compose mounts an *empty* named volume over `/app/node_modules`, Docker seeds it from that image content on first run, so `start:dev` finds real dependencies despite the source bind mount overlaying `/app`.

- [ ] **Step 4: Create `client/Dockerfile.dev`**
  ```dockerfile
  FROM node:22-bookworm-slim

  WORKDIR /app

  COPY package.json package-lock.json ./
  RUN npm install

  EXPOSE 3000

  ENV NODE_ENV=development

  CMD ["npm", "run", "dev"]
  ```

- [ ] **Step 5: Extend `docker-compose.yml` with `server` and `client`** — full resulting file:
  ```yaml
  services:
    postgres:
      profiles: ["dev"]
      image: postgres:16-alpine
      environment:
        POSTGRES_USER: postgres
        POSTGRES_PASSWORD: postgres
        POSTGRES_DB: globalcloud_dev
      ports:
        - "5432:5432"
      volumes:
        - globalcloud_pg_data:/var/lib/postgresql/data
      healthcheck:
        test: ["CMD-SHELL", "pg_isready -U postgres -d globalcloud_dev"]
        interval: 5s
        timeout: 5s
        retries: 8

    server:
      profiles: ["dev"]
      build:
        context: ./server
        dockerfile: Dockerfile.dev
      working_dir: /app
      environment:
        DATABASE_URL: postgresql://postgres:postgres@postgres:5432/globalcloud_dev
        PORT: "4242"
      volumes:
        - ./server:/app
        - server_node_modules:/app/node_modules
      ports:
        - "4242:4242"
      depends_on:
        postgres:
          condition: service_healthy

    client:
      profiles: ["dev"]
      build:
        context: ./client
        dockerfile: Dockerfile.dev
      working_dir: /app
      environment:
        # Baked into the browser bundle. The browser that fetches this URL runs
        # on the host, outside the compose network, so it must be the published
        # host port — not the `server` service's internal DNS name.
        NEXT_PUBLIC_API_URL: http://localhost:4242
      volumes:
        - ./client:/app
        - client_node_modules:/app/node_modules
      ports:
        - "3000:3000"
      depends_on:
        - server

  volumes:
    globalcloud_pg_data:
    server_node_modules:
    client_node_modules:
  ```

- [ ] **Step 6: Build and start the full dev stack**
  ```bash
  docker compose --profile dev up -d --build
  docker compose --profile dev ps
  ```
  Expected: three rows (`postgres` healthy, `server`, `client`) all `Up`.

- [ ] **Step 7: Apply migrations inside the container (idempotent — same DB/volume as Task 2)**
  ```bash
  docker compose --profile dev exec server npx prisma migrate deploy
  ```
  Expected: `No pending migrations to apply.` (the `init` migration from Task 2 already ran against this same volume).

- [ ] **Step 8: Verify both services respond**
  ```bash
  curl -s http://localhost:4242/items
  curl -s http://localhost:3000/items | grep -o '<h1[^<]*<[^>]*>'
  ```
  Expected: a JSON array from the first call, and output containing `Items` from the second.

- [ ] **Step 9: Tear down**
  ```bash
  docker compose --profile dev down
  ```

- [ ] **Step 10: Commit**
  ```bash
  git add server/Dockerfile.dev server/.dockerignore client/Dockerfile.dev client/.dockerignore docker-compose.yml
  git commit -m "Add dev Dockerfiles and wire server/client into Docker Compose"
  ```

---

### Task 12: Makefile

**Files:**
- Create: `Makefile`

**Interfaces:**
- Consumes: `docker-compose.yml`'s `dev` profile (Task 11).
- Produces: `make dev`, `make down`, `make e2e` — `make e2e` is consumed by Task 13's verification step.

- [ ] **Step 1: Create `Makefile`**
  ```makefile
  COMPOSE := docker compose

  .PHONY: dev down e2e

  dev:
  	$(COMPOSE) --profile dev up --build

  down:
  	$(COMPOSE) --profile dev down

  e2e:
  	$(COMPOSE) --profile dev up -d --build --wait
  	@status=0; \
  	(cd e2e && npx playwright test) || status=$$?; \
  	$(COMPOSE) --profile dev down; \
  	exit $$status
  ```
  (Recipe lines must be indented with a literal tab, not spaces.)

- [ ] **Step 2: Verify `make down` is a no-op when nothing is running**
  ```bash
  make down
  ```
  Expected: exits 0 even with no containers up (`docker compose down` is idempotent).

- [ ] **Step 3: Verify `make dev` brings the stack up (run in background, then tear down)**
  ```bash
  timeout 60 make dev &
  sleep 20
  docker compose --profile dev ps
  make down
  kill %1 2>/dev/null
  ```
  Expected: the `ps` output shows `postgres`, `server`, `client` all `Up`.

- [ ] **Step 4: Commit**
  ```bash
  git add Makefile
  git commit -m "Add Makefile with dev/down/e2e targets"
  ```

---

### Task 13: Playwright e2e

**Files:**
- Create: `e2e/package.json`
- Create: `e2e/.gitignore`
- Create: `e2e/tsconfig.json`
- Create: `e2e/playwright.config.ts`
- Create: `e2e/tests/items.spec.ts`

**Interfaces:**
- Consumes: `client` running at `localhost:3000` with the `/items` page (Task 9); `server` running at `localhost:4242` (Task 3, Task 11); the `make e2e` target (Task 12).
- Produces: a passing Playwright suite proving Docker Compose → Postgres → Prisma → Nest API → OpenAPI → Orval hooks → TanStack Query → rendered UI all work together.

- [ ] **Step 1: Create `e2e/package.json`**
  ```json
  {
    "name": "e2e",
    "version": "0.1.0",
    "private": true,
    "scripts": {
      "test": "playwright test"
    },
    "devDependencies": {
      "@playwright/test": "^1.62.0"
    }
  }
  ```

- [ ] **Step 2: Create `e2e/.gitignore`**
  ```
  node_modules
  test-results
  playwright-report
  ```

- [ ] **Step 3: Install dependencies**
  ```bash
  cd e2e && npm install
  ```

- [ ] **Step 4: Create `e2e/tsconfig.json`**
  ```json
  {
    "compilerOptions": {
      "target": "ES2022",
      "module": "commonjs",
      "moduleResolution": "node",
      "esModuleInterop": true,
      "strict": true,
      "skipLibCheck": true,
      "types": ["node", "@playwright/test"]
    },
    "include": ["tests/**/*.ts", "playwright.config.ts"]
  }
  ```

- [ ] **Step 5: Create `e2e/playwright.config.ts`**
  ```ts
  import { defineConfig } from '@playwright/test';

  export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    retries: 0,
    use: {
      baseURL: 'http://localhost:3000',
      trace: 'on-first-retry',
    },
  });
  ```

- [ ] **Step 6: Install the Playwright browser binary**
  ```bash
  cd e2e && npx playwright install --with-deps chromium
  ```
  Expected: downloads complete without error.

- [ ] **Step 7: Create `e2e/tests/items.spec.ts`**
  ```ts
  import { expect, test } from '@playwright/test';

  test('creates an item through the UI form and sees it in the list', async ({ page }) => {
    const itemName = `Test item ${Date.now()}`;

    await page.goto('/items');
    await page.getByPlaceholder('Item name').fill(itemName);
    await page.getByRole('button', { name: 'Add item' }).click();

    await expect(page.getByText(itemName)).toBeVisible();
  });
  ```
  The placeholder text (`Item name`) and button label (`Add item`) match `client/messages/en.json`'s `Items.namePlaceholder`/`Items.addButton` from Task 6.

- [ ] **Step 8: Run the full gate from the repo root**
  ```bash
  cd /Users/levshapiro/Documents/coding/globalcloud
  make e2e
  ```
  Expected: Compose brings the stack up healthy, Playwright prints `1 passed`, then Compose tears the stack back down and the command exits 0.

- [ ] **Step 9: Commit**
  ```bash
  git add e2e
  git commit -m "Add Playwright e2e project and items flow test"
  ```agentId: ac429a295378ce07f (use SendMessage with to: 'ac429a295378ce07f', summary: '<5-10 word recap>' to continue this agent)
<usage>subagent_tokens: 220580
tool_uses: 77
duration_ms: 1132600</usage>