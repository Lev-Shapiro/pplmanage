# Settings Page Implementation Plan

> **For agentic workers:** This repository's `CLAUDE.md` mandates the `debugger` → `tech-lead` → `engineer` chain for every behaviour change, followed by `app-session` + `qa-verifier`. That chain replaces subagent-driven-development here. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Settings area — index, People data, Roles and permissions, and the role permission editor — matching the captured PeopleForce screenshots, in English and Ukrainian, light and dark.

**Architecture:** Two new Nest modules (`people-data`, `roles`) over seven new Prisma models, with the Company-tab permission tree declared in code and served as a catalog so the client renders it generically and all display text stays in `messages/*.json`. The client adds a `settings` route tree plus a `src/components/settings/` component family, reusing the existing `ui/` primitives without introducing new colour tokens.

**Tech Stack:** NestJS 11, Prisma 7 (postgres), Next 16 App Router, next-intl, TanStack Query via orval-generated hooks, Tailwind v4 with CSS-variable tokens, Playwright.

## Global Constraints

- **Never write code comments.** Self-documenting names only. The rare exception is a single line explaining a hidden constraint or external-bug workaround.
- **Author files with the editor/Write tool**, never a shell heredoc.
- Never read, edit, or traverse the repo-root `config/` directory. Infer variables from `process.env.*`.
- Every UI change is checked in **both light and dark mode** with a screenshot.
- New colour tokens are **not** permitted. Chips reuse `tone-teal`, the required asterisk reuses `tone-red`, the segmented control reuses `surface`/`border`/`canvas`.
- Every string reaching the screen goes through `next-intl`; both `messages/en.json` and `messages/uk.json` are updated in the same commit.
- Prisma migrations are hand-authored SQL under `server/prisma/migrations/<timestamp>_<name>/migration.sql` and every migration gets a matching `describe` block in `server/src/migrations/migration-integrity.spec.ts`.
- Server DTOs use `@ApiProperty` on every field so `npm run export:openapi` + `npm run generate:api` produce usable client hooks.
- Run `npm run lint:check` in the package you touched before every commit.

---

## File Structure

**Server — new**

| Path | Responsibility |
| --- | --- |
| `server/prisma/migrations/20260729140000_settings_models/migration.sql` | The seven tables + four enums |
| `server/prisma/seed-settings.ts` | Seeds field groups/fields/summary, roles, role members, permissions |
| `server/src/people-data/people-data.module.ts` | Module wiring |
| `server/src/people-data/people-data.controller.ts` | HTTP surface |
| `server/src/people-data/people-data.service.ts` | Tab assembly, group/field CRUD, summary |
| `server/src/people-data/people-data.service.spec.ts` | Unit tests |
| `server/src/people-data/dto/*.dto.ts` | Request/response DTOs |
| `server/src/roles/roles.module.ts` | Module wiring |
| `server/src/roles/roles.controller.ts` | HTTP surface |
| `server/src/roles/roles.service.ts` | Listing, permission read/save |
| `server/src/roles/roles.service.spec.ts` | Unit tests |
| `server/src/roles/permission-catalog.ts` | The Company + Employees catalogs |
| `server/src/roles/dto/*.dto.ts` | Request/response DTOs |

**Server — modified**

| Path | Change |
| --- | --- |
| `server/prisma/schema.prisma` | Seven models, four enums, `Employee.roles` back-relation |
| `server/prisma/seed.ts` | Call `seedSettings` |
| `server/src/app.module.ts` | Import both modules |
| `server/src/migrations/migration-integrity.spec.ts` | New describe block |

**Client — new**

| Path | Responsibility |
| --- | --- |
| `client/app/[locale]/settings/page.tsx` | Index |
| `client/app/[locale]/settings/[slug]/page.tsx` | Placeholder for undesigned tiles |
| `client/app/[locale]/settings/people-data/page.tsx` | People data screen |
| `client/app/[locale]/settings/roles/page.tsx` | Roles list |
| `client/app/[locale]/settings/roles/[id]/page.tsx` | Role permission editor |
| `client/src/components/settings/settings-entries.ts` | Tile registry |
| `client/src/components/settings/settings-group-card.tsx` | One group card of tiles |
| `client/src/components/settings/settings-page-header.tsx` | Back link + title + subtitle + actions |
| `client/src/components/settings/people-data/people-data-tabs.tsx` | Personal/Work/Compensation |
| `client/src/components/settings/people-data/summary-card.tsx` | The green chip widget |
| `client/src/components/settings/people-data/field-group-card.tsx` | Collapsible group + rows |
| `client/src/components/settings/people-data/field-row.tsx` | One field row |
| `client/src/components/settings/people-data/field-editor-panel.tsx` | Create/edit side panel |
| `client/src/components/settings/people-data/use-field-reorder.ts` | Drag state + optimistic order |
| `client/src/components/settings/roles/roles-table.tsx` | Roles list table |
| `client/src/components/settings/roles/role-editor.tsx` | Tabs + sticky footer + reducer host |
| `client/src/components/settings/roles/use-role-permissions.ts` | Editor reducer |
| `client/src/components/settings/roles/company-permissions.tsx` | Company tab |
| `client/src/components/settings/roles/employee-permissions.tsx` | Employees tab |
| `client/src/components/settings/roles/permission-checkbox.tsx` | Checkbox + description + nesting |
| `client/src/components/settings/roles/access-control.tsx` | None/View/Edit radiogroup |
| `client/src/components/settings/settings-sub-nav.tsx` | Shared left sub-nav list |
| `client/src/components/ui/checkbox.tsx` | Checkbox primitive (none exists yet) |

**Client — modified**

| Path | Change |
| --- | --- |
| `client/src/components/layout/sidebar-nav.tsx` | Pinned Settings entry in the footer row |
| `client/src/components/layout/mobile-nav.tsx` | Settings entry |
| `client/messages/en.json`, `client/messages/uk.json` | `Settings` + `Permissions` namespaces |

**Tests — new**

| Path | Responsibility |
| --- | --- |
| `e2e/tests/settings.spec.ts` | Index, search, navigation, persistence |

---

## Phase 1 — Data layer

### Task 1: Prisma models and migration

**Files:**
- Modify: `server/prisma/schema.prisma`
- Create: `server/prisma/migrations/20260729140000_settings_models/migration.sql`
- Modify: `server/src/migrations/migration-integrity.spec.ts`

**Interfaces:**
- Produces: Prisma models `PeopleFieldGroup`, `PeopleField`, `ProfileSummaryField`, `Role`, `EmployeeRole`, `RolePermission`, `RoleFieldPermission`; enums `PeopleFieldTab`, `PeopleFieldType`, `RoleType`, `PermissionAccess`.

- [ ] **Step 1: Add the enums and models to `schema.prisma`**

Append to `server/prisma/schema.prisma`:

```prisma
enum PeopleFieldTab {
  PERSONAL
  WORK
  COMPENSATION
}

enum PeopleFieldType {
  SYSTEM
  SINGLE_LINE_TEXT
  MULTI_LINE_TEXT
  SINGLE_SELECT
  MULTI_SELECT
  DATE
  NUMBER
}

enum RoleType {
  SYSTEM
  CUSTOM
}

enum PermissionAccess {
  NONE
  VIEW
  EDIT
}

model PeopleFieldGroup {
  id              String         @id @default(uuid())
  tab             PeopleFieldTab
  slug            String
  name            String
  order           Int
  isSystem        Boolean        @default(false)
  supportsHistory Boolean        @default(false)
  fields          PeopleField[]

  @@unique([tab, slug])
}

model PeopleField {
  id          String              @id @default(uuid())
  groupId     String
  group       PeopleFieldGroup    @relation(fields: [groupId], references: [id], onDelete: Cascade)
  name        String
  type        PeopleFieldType
  description String?
  options     String[]            @default([])
  isSystem    Boolean             @default(false)
  isRequired  Boolean             @default(false)
  isEnabled   Boolean             @default(true)
  order       Int
  summary     ProfileSummaryField?
  permissions RoleFieldPermission[]

  @@index([groupId])
}

model ProfileSummaryField {
  id      String      @id @default(uuid())
  fieldId String      @unique
  field   PeopleField @relation(fields: [fieldId], references: [id], onDelete: Cascade)
  order   Int
}

model Role {
  id               String                @id @default(uuid())
  name             String
  description      String?
  type             RoleType
  order            Int
  members          EmployeeRole[]
  permissions      RolePermission[]
  fieldPermissions RoleFieldPermission[]
}

model EmployeeRole {
  id         String   @id @default(uuid())
  employeeId String
  employee   Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  roleId     String
  role       Role     @relation(fields: [roleId], references: [id], onDelete: Cascade)

  @@unique([employeeId, roleId])
  @@index([roleId])
}

model RolePermission {
  id      String            @id @default(uuid())
  roleId  String
  role    Role              @relation(fields: [roleId], references: [id], onDelete: Cascade)
  key     String
  enabled Boolean?
  access  PermissionAccess?
  values  String[]          @default([])

  @@unique([roleId, key])
}

model RoleFieldPermission {
  id      String           @id @default(uuid())
  roleId  String
  role    Role             @relation(fields: [roleId], references: [id], onDelete: Cascade)
  fieldId String
  field   PeopleField      @relation(fields: [fieldId], references: [id], onDelete: Cascade)
  access  PermissionAccess

  @@unique([roleId, fieldId])
  @@index([roleId])
}
```

Add the back-relation to the existing `Employee` model:

```prisma
  roles EmployeeRole[]
```

`RolePermission` carries three value columns because the Company tab mixes three control kinds. Exactly one is populated per row, decided by the catalog entry's `kind`: `enabled` for `toggle`, `access` for `access`, `values` for `multiSelect`.

- [ ] **Step 2: Write the migration SQL**

Create `server/prisma/migrations/20260729140000_settings_models/migration.sql` with `CREATE TYPE` for the four enums, `CREATE TABLE` for the seven tables, the unique and plain indexes declared above, and `ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY` with `ON DELETE CASCADE` for every relation. Generate it rather than hand-typing:

```bash
cd server && npx prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma --shadow-database-url "$SHADOW_DATABASE_URL" --script > prisma/migrations/20260729140000_settings_models/migration.sql
```

If no shadow database is available, run `npm run db:migrate:dev -- --name settings_models` against the slot's postgres and rename the generated directory to the timestamp above.

- [ ] **Step 3: Add the migration-integrity describe block**

Append to `server/src/migrations/migration-integrity.spec.ts`:

```ts
describe('20260729140000_settings_models', () => {
  it('PeopleFieldTab enum has correct values', async () => {
    expect(await enumValues('PeopleFieldTab')).toEqual([
      'PERSONAL',
      'WORK',
      'COMPENSATION',
    ]);
  });

  it('PeopleFieldType enum has correct values', async () => {
    expect(await enumValues('PeopleFieldType')).toEqual([
      'SYSTEM',
      'SINGLE_LINE_TEXT',
      'MULTI_LINE_TEXT',
      'SINGLE_SELECT',
      'MULTI_SELECT',
      'DATE',
      'NUMBER',
    ]);
  });

  it('RoleType enum has correct values', async () => {
    expect(await enumValues('RoleType')).toEqual(['SYSTEM', 'CUSTOM']);
  });

  it('PermissionAccess enum has correct values', async () => {
    expect(await enumValues('PermissionAccess')).toEqual([
      'NONE',
      'VIEW',
      'EDIT',
    ]);
  });

  it('PeopleFieldGroup table exists with its columns', async () => {
    expect(await tableExists('PeopleFieldGroup')).toBe(true);
    expect(await tableColumns('PeopleFieldGroup')).toEqual(
      expect.arrayContaining([
        'id',
        'tab',
        'slug',
        'name',
        'order',
        'isSystem',
        'supportsHistory',
      ]),
    );
  });

  it('PeopleField table exists with its columns', async () => {
    expect(await tableExists('PeopleField')).toBe(true);
    expect(await tableColumns('PeopleField')).toEqual(
      expect.arrayContaining([
        'id',
        'groupId',
        'name',
        'type',
        'description',
        'options',
        'isSystem',
        'isRequired',
        'isEnabled',
        'order',
      ]),
    );
  });

  it('ProfileSummaryField table exists with its columns', async () => {
    expect(await tableExists('ProfileSummaryField')).toBe(true);
    expect(await tableColumns('ProfileSummaryField')).toEqual(
      expect.arrayContaining(['id', 'fieldId', 'order']),
    );
  });

  it('Role table exists with its columns', async () => {
    expect(await tableExists('Role')).toBe(true);
    expect(await tableColumns('Role')).toEqual(
      expect.arrayContaining(['id', 'name', 'description', 'type', 'order']),
    );
  });

  it('EmployeeRole table exists with its columns', async () => {
    expect(await tableExists('EmployeeRole')).toBe(true);
    expect(await tableColumns('EmployeeRole')).toEqual(
      expect.arrayContaining(['id', 'employeeId', 'roleId']),
    );
  });

  it('RolePermission table exists with its columns', async () => {
    expect(await tableExists('RolePermission')).toBe(true);
    expect(await tableColumns('RolePermission')).toEqual(
      expect.arrayContaining([
        'id',
        'roleId',
        'key',
        'enabled',
        'access',
        'values',
      ]),
    );
  });

  it('RoleFieldPermission table exists with its columns', async () => {
    expect(await tableExists('RoleFieldPermission')).toBe(true);
    expect(await tableColumns('RoleFieldPermission')).toEqual(
      expect.arrayContaining(['id', 'roleId', 'fieldId', 'access']),
    );
  });
});
```

- [ ] **Step 4: Run the migration and the integrity spec**

```bash
cd server && npm run db:generate && npm run test:migration
```

Expected: the new describe block passes, all pre-existing blocks still pass.

- [ ] **Step 5: Commit**

```bash
git add server/prisma/schema.prisma server/prisma/migrations server/src/migrations/migration-integrity.spec.ts
git commit -m "Add settings data model"
```

---

### Task 2: Seed data

**Files:**
- Create: `server/prisma/seed-settings.ts`
- Modify: `server/prisma/seed.ts`

**Interfaces:**
- Consumes: the Prisma models from Task 1.
- Produces: `export async function seedSettings(prisma: PrismaClient): Promise<void>` — idempotent, deletes and re-inserts all seven tables' rows.

- [ ] **Step 1: Write `seed-settings.ts`**

Structure it as four declarative constants followed by the insert routine, following `seed-people.ts`'s shape.

`FIELD_GROUPS` — for `PERSONAL`, in order: `personal` "Personal", `contact` "Contact", `social` "Social", `private` "Private", `project` "Project". For `WORK`: `positions` "Positions" (`supportsHistory: true`), `employmentStatus` "Employment status" (`supportsHistory: true`). For `COMPENSATION`: `compensation` "Compensation". Every seeded group is `isSystem: true`.

`FIELDS` — keyed by group slug, each entry `{ name, type, isSystem, isRequired?, description? }` in display order. The Personal group must match the screenshots exactly:

```ts
const PERSONAL_FIELDS = [
  { name: 'Employee ID', type: 'SYSTEM', isSystem: true },
  { name: 'Name', type: 'SYSTEM', isSystem: true, isRequired: true },
  { name: 'Date of birth', type: 'SYSTEM', isSystem: true },
  { name: 'Email', type: 'SYSTEM', isSystem: true },
  { name: 'Personal email', type: 'SYSTEM', isSystem: true },
  { name: 'Gender', type: 'SYSTEM', isSystem: true },
  {
    name: 'City of residence',
    type: 'SINGLE_LINE_TEXT',
    isSystem: false,
    description: 'The city the employee currently lives in',
  },
  { name: 'Country of residence', type: 'SINGLE_SELECT', isSystem: false },
  { name: 'Seniority level', type: 'SINGLE_SELECT', isSystem: false },
  { name: 'English level', type: 'MULTI_SELECT', isSystem: false },
  { name: 'Language level description', type: 'SINGLE_LINE_TEXT', isSystem: false },
] as const;
```

Positions group fields: `Position`, `Level`, `Department`, `Division`, `Location`, `Manager`. Employment status group fields: `Work type`, `Probation ends`, `Work schedule`. All `SYSTEM`. Fill the remaining groups (`contact`, `social`, `private`, `project`, `compensation`) so the total field count across all three tabs reaches 39, matching the screenshot's `39 fields` subtitle — Contact: `Work phone`, `Mobile phone`, `Personal phone`, `Address`; Social: `LinkedIn`, `Facebook`, `Telegram`; Private: `Marital status`, `Emergency contact`, `Emergency phone`, `Passport number`; Project: `Project`, `Project role`, `Billable`; Compensation: `Salary`, `Currency`, `Pay frequency`, `Bonus`.

`SUMMARY_FIELDS` — field names in chip order, exactly as screenshotted: `Email`, `Work phone`, `Mobile phone`, `Start date`, `Work type`, `Position`, `Job level`, `Department`, `Division`, `Location`, `Tenure`. Four of these (`Start date`, `Job level`, `Tenure`, and `Email`) resolve to fields in the Positions/Employment status/Personal groups — resolve chips by `name` after the fields are inserted, and throw if any name fails to resolve so a typo fails the seed loudly rather than silently dropping a chip. `Start date`, `Job level` and `Tenure` must therefore exist: add `Start date` and `Job level` to the Positions group and `Tenure` to Employment status.

`ROLES` — system roles first, in screenshot order:

```ts
const SYSTEM_ROLES = [
  { name: 'Administrators', description: 'Administrators are superusers, they have access to everything and can manage all data' },
  { name: 'All people', description: 'Access rights to view other people in your company' },
  { name: 'Managers', description: "Managers' access rights to their direct and indirect reports' data" },
  { name: 'People about themselves', description: "Access rights to people's own data" },
  { name: 'Team leads', description: "Team leads' access rights to their team members' data" },
] as const;

const CUSTOM_ROLES = [
  'Accountant', 'CBDO', 'C-level', 'Head', 'HR', 'Recruiter',
  'Sales manager', 'SysAdmin', 'TechOps', 'View 360',
] as const;
```

Custom roles seed with `description: null`, matching the empty Description cells in the screenshot.

Membership: every employee joins `All people` and `People about themselves`. Employees who appear as somebody's `managerId` join `Managers`. Employees who are a `Team.leadId` join `Team leads`. The first two employees by name join `Administrators`. Custom-role membership is assigned from a fixed name→count map so the list's Employees column is stable: `Accountant` 2, `C-level` 1, `Head` 5, `HR` 1, `SysAdmin` 1, `TechOps` 1, the rest 0 — take the first N employees ordered by `id` for each.

Permissions: seed `All people` with the checked state visible in the screenshots — `calendar.access`, `calendar.viewBirthdays`, `calendar.viewAnniversaries`, `employees.directoryAccess`, `employees.advancedSearch`, `employees.orgChartAccess`, `tasks.create`, `knowledgeBase.access`, `hr.timeOffCalendarAccess` enabled; `hr.manageTeams` access `VIEW`; `hr.manageAssets` access `NONE`. Seed every other catalog key for every role as `enabled: false` / `access: 'NONE'` so the editor never has to distinguish "absent" from "off". `Administrators` gets every toggle enabled and every access `EDIT`.

Field permissions: seed `RoleFieldPermission` for every role × every field. `All people` gets `VIEW` for every field except `Employee ID`, `English level` and `Language level description`, which get `NONE` — matching screenshot 5. `Administrators` gets `EDIT` everywhere. Other roles get `NONE`.

- [ ] **Step 2: Call it from `seed.ts`**

```ts
import { seedSettings } from './seed-settings';
```

and invoke `await seedSettings(prisma);` after `await seedPeople(prisma);`.

- [ ] **Step 3: Run the seed**

```bash
cd server && npm run db:seed
```

Expected: exits 0. Verify counts:

```bash
cd server && npx tsx -e "import {PrismaClient} from './src/generated/prisma/client'; const p=new PrismaClient(); p.peopleField.count().then(c=>console.log('fields',c)).then(()=>p.role.count()).then(c=>console.log('roles',c)).finally(()=>p.\$disconnect())"
```

Expected: `fields 39`, `roles 15`.

- [ ] **Step 4: Commit**

```bash
git add server/prisma/seed-settings.ts server/prisma/seed.ts
git commit -m "Seed settings field groups, fields and roles"
```

---

## Phase 2 — Server API

### Task 3: Permission catalog

**Files:**
- Create: `server/src/roles/permission-catalog.ts`

**Interfaces:**
- Produces:

```ts
export type PermissionKind = 'toggle' | 'access' | 'multiSelect';

export interface PermissionCatalogItem {
  key: string;
  kind: PermissionKind;
  children?: PermissionCatalogItem[];
}

export interface PermissionCatalogGroup {
  key: string;
  hasHeading: boolean;
  items: PermissionCatalogItem[];
}

export interface PermissionCatalogSection {
  key: string;
  groups: PermissionCatalogGroup[];
}

export const COMPANY_PERMISSION_CATALOG: PermissionCatalogSection[];
export const EMPLOYEE_PERMISSION_SECTIONS: EmployeePermissionSection[];
export function allPermissionKeys(): string[];
export function findCatalogItem(key: string): PermissionCatalogItem | undefined;
export function childKeysOf(key: string): string[];
```

```ts
export interface EmployeePermissionSection {
  key: string;
  tab: 'PERSONAL' | 'WORK' | 'COMPENSATION' | null;
  items: PermissionCatalogItem[];
}
```

A section with a non-null `tab` renders the People data field groups for that tab; a section with `tab: null` renders its own `items` as access controls.

- [ ] **Step 1: Write the catalog**

`COMPANY_PERMISSION_CATALOG` has four sections, `general`, `hr`, `reports`, `settings`.

`general` — four groups, all with headings except none:

```ts
{
  key: 'general',
  groups: [
    {
      key: 'homePage',
      hasHeading: true,
      items: [
        { key: 'home.publishAnnouncements', kind: 'toggle' },
        { key: 'home.manageCompanyLinks', kind: 'toggle' },
      ],
    },
    {
      key: 'calendar',
      hasHeading: true,
      items: [
        {
          key: 'calendar.access',
          kind: 'toggle',
          children: [
            { key: 'calendar.manageEvents', kind: 'toggle' },
            { key: 'calendar.viewTimeOffRequests', kind: 'toggle' },
            { key: 'calendar.viewBirthdays', kind: 'toggle' },
            { key: 'calendar.viewFirstWorkingDay', kind: 'toggle' },
            { key: 'calendar.viewAnniversaries', kind: 'toggle' },
            { key: 'calendar.viewProbationEnd', kind: 'toggle' },
            { key: 'calendar.viewLastWorkingDay', kind: 'toggle' },
          ],
        },
      ],
    },
    {
      key: 'employees',
      hasHeading: true,
      items: [
        {
          key: 'employees.directoryAccess',
          kind: 'toggle',
          children: [{ key: 'employees.advancedSearch', kind: 'toggle' }],
        },
        { key: 'employees.orgChartAccess', kind: 'toggle' },
        { key: 'employees.hire', kind: 'toggle' },
        { key: 'employees.toggleSystemAccess', kind: 'toggle' },
        { key: 'employees.sendInvitations', kind: 'toggle' },
        { key: 'employees.resetPasswords', kind: 'toggle' },
        { key: 'employees.viewTerminated', kind: 'toggle' },
        { key: 'employees.terminate', kind: 'toggle' },
        { key: 'employees.manageOnboarding', kind: 'toggle' },
        { key: 'employees.manageOffboarding', kind: 'toggle' },
        { key: 'employees.manageProbation', kind: 'toggle' },
        { key: 'employees.manageAtsInbox', kind: 'toggle' },
        { key: 'employees.changePhotos', kind: 'toggle' },
        { key: 'employees.delete', kind: 'toggle' },
      ],
    },
    {
      key: 'tasks',
      hasHeading: true,
      items: [
        {
          key: 'tasks.create',
          kind: 'toggle',
          children: [{ key: 'tasks.manageAll', kind: 'toggle' }],
        },
      ],
    },
    {
      key: 'knowledgeBase',
      hasHeading: true,
      items: [
        { key: 'knowledgeBase.access', kind: 'toggle' },
        { key: 'knowledgeBase.manageOwn', kind: 'toggle' },
        { key: 'knowledgeBase.manageAll', kind: 'toggle' },
      ],
    },
    {
      key: 'other',
      hasHeading: true,
      items: [
        { key: 'other.manageCompanyRequests', kind: 'toggle' },
        { key: 'other.manageOffers', kind: 'toggle' },
      ],
    },
  ],
}
```

`hr` — one heading-less group, matching the flat list in the screenshot:

```ts
{
  key: 'hr',
  groups: [
    {
      key: 'hr',
      hasHeading: false,
      items: [
        {
          key: 'hr.timeOffCalendarAccess',
          kind: 'toggle',
          children: [{ key: 'hr.approveTimeOff', kind: 'toggle' }],
        },
        { key: 'hr.manageTimeOffPolicies', kind: 'toggle' },
        { key: 'hr.manageEmployeeDocuments', kind: 'toggle' },
        { key: 'hr.manageWorkflows', kind: 'toggle' },
        { key: 'hr.manageTeams', kind: 'access' },
        { key: 'hr.manageAssets', kind: 'access' },
      ],
    },
  ],
}
```

`reports` — one heading-less group with `reports.createCustom` (`toggle`) and `reports.companyReports` (`multiSelect`).

`settings` — one heading-less group with `settings.view`, `settings.manageCompanySettings`, `settings.manageRoles`, `settings.manageIntegrations`, all `toggle`. **This section was not captured in the screenshots** — it is inferred from the app's own surface area and is the single place these screens are not source-derived.

`EMPLOYEE_PERMISSION_SECTIONS`:

```ts
export const EMPLOYEE_PERMISSION_SECTIONS: EmployeePermissionSection[] = [
  { key: 'personal', tab: 'PERSONAL', items: [] },
  { key: 'work', tab: 'WORK', items: [] },
  { key: 'compensation', tab: 'COMPENSATION', items: [] },
  {
    key: 'absences',
    tab: null,
    items: [
      { key: 'employeeAbsences.balances', kind: 'access' },
      { key: 'employeeAbsences.requests', kind: 'access' },
    ],
  },
  { key: 'documents', tab: null, items: [{ key: 'employeeDocuments.files', kind: 'access' }] },
  { key: 'workflow', tab: null, items: [{ key: 'employeeWorkflow.processes', kind: 'access' }] },
  {
    key: 'other',
    tab: null,
    items: [
      { key: 'employeeOther.assets', kind: 'access' },
      { key: 'employeeOther.notes', kind: 'access' },
    ],
  },
];
```

`allPermissionKeys()` walks both catalogs depth-first and returns every key including nested children. `childKeysOf(key)` returns the direct and transitive children of one key — the service uses it to clear descendants when a parent is switched off.

- [ ] **Step 2: Commit**

```bash
git add server/src/roles/permission-catalog.ts
git commit -m "Add role permission catalog"
```

---

### Task 4: `people-data` module

**Files:**
- Create: `server/src/people-data/people-data.module.ts`, `people-data.controller.ts`, `people-data.service.ts`, `people-data.service.spec.ts`, `dto/people-data-tab.dto.ts`, `dto/mutate-field.dto.ts`, `dto/mutate-group.dto.ts`, `dto/update-summary.dto.ts`
- Modify: `server/src/app.module.ts`

**Interfaces:**
- Consumes: `PrismaService` from `../shared/database/prisma.service`.
- Produces the DTO shapes the client consumes:

```ts
export class PeopleFieldDto {
  id: string; name: string; type: PeopleFieldType; description: string | null;
  options: string[]; isSystem: boolean; isRequired: boolean; isEnabled: boolean; order: number;
}
export class PeopleFieldGroupDto {
  id: string; slug: string; name: string; order: number;
  isSystem: boolean; supportsHistory: boolean; fields: PeopleFieldDto[];
}
export class SummaryChipDto { fieldId: string; name: string; order: number; }
export class PeopleDataTabDto {
  groups: PeopleFieldGroupDto[]; summary: SummaryChipDto[];
  totalFields: number; totalTables: number;
}
```

`totalFields` counts fields across **all** tabs, not just the requested one — the screenshot's `39 fields` subtitle is constant as you switch tabs. `totalTables` is always `0`; it exists so the subtitle does not hard-code a literal.

- [ ] **Step 1: Write the failing service test**

Create `server/src/people-data/people-data.service.spec.ts` following `people.service.spec.ts`'s mocking style. Cover:

```ts
describe('PeopleDataService', () => {
  it('returns groups ordered by order with their fields ordered by order', async () => { /* ... */ });
  it('counts fields across every tab, not just the requested one', async () => { /* ... */ });
  it('rejects deleting a system field with ForbiddenException', async () => { /* ... */ });
  it('rejects deleting a system group with ForbiddenException', async () => { /* ... */ });
  it('rejects renaming a system field with ForbiddenException', async () => { /* ... */ });
  it('allows toggling isEnabled on a system field', async () => { /* ... */ });
  it('replaces the whole summary set in one transaction', async () => { /* ... */ });
});
```

- [ ] **Step 2: Run it and confirm it fails**

```bash
cd server && npx jest src/people-data --silent
```

Expected: FAIL — `Cannot find module './people-data.service'`.

- [ ] **Step 3: Implement the service**

`findTab(tab)` issues one `peopleFieldGroup.findMany({ where: { tab }, orderBy: { order: 'asc' }, include: { fields: { orderBy: { order: 'asc' } } } })`, one `peopleField.count()`, and one summary query joined to its field, then maps to `PeopleDataTabDto`.

`createGroup`, `updateGroup`, `deleteGroup`, `createField`, `updateField`, `deleteField` guard on `isSystem`: delete and rename throw `ForbiddenException`; `updateField` accepts `isEnabled` and `order` on system rows and rejects `name`, `type`, `description` and `options` for them.

`updateSummary(fieldIds)` runs `prisma.$transaction([deleteMany({}), createMany(rows)])` so a failed write never leaves a half-replaced chip set.

New fields append: `order` is `max(order) + 1` within the group.

- [ ] **Step 4: Write the controller and DTOs, register the module**

Controller routes per the spec table, `@ApiTags('people-data')`, `@ApiOkResponse({ type: ... })` on each. Add `PeopleDataModule` to `app.module.ts`'s `imports`.

- [ ] **Step 5: Run the tests**

```bash
cd server && npx jest src/people-data --silent && npm run lint:check
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add server/src/people-data server/src/app.module.ts
git commit -m "Add people-data module"
```

---

### Task 5: `roles` module

**Files:**
- Create: `server/src/roles/roles.module.ts`, `roles.controller.ts`, `roles.service.ts`, `roles.service.spec.ts`, `dto/role-list-item.dto.ts`, `dto/role-detail.dto.ts`, `dto/permission-catalog.dto.ts`, `dto/save-permissions.dto.ts`, `dto/create-role.dto.ts`
- Modify: `server/src/app.module.ts`

**Interfaces:**
- Consumes: `PrismaService`, and everything Task 3 exports.
- Produces:

```ts
export class RoleListItemDto {
  id: string; name: string; description: string | null;
  type: RoleType; memberCount: number;
}
export class RolePermissionValueDto {
  key: string; enabled: boolean | null; access: PermissionAccess | null; values: string[];
}
export class RoleFieldPermissionDto { fieldId: string; access: PermissionAccess; }
export class RoleDetailDto {
  id: string; name: string; description: string | null; type: RoleType;
  permissions: RolePermissionValueDto[]; fieldPermissions: RoleFieldPermissionDto[];
}
export class SavePermissionsDto {
  permissions: RolePermissionValueDto[]; fieldPermissions: RoleFieldPermissionDto[];
}
```

- [ ] **Step 1: Write the failing service test**

Create `server/src/roles/roles.service.spec.ts` covering:

```ts
describe('RolesService', () => {
  it('lists system roles before custom roles, each ordered by order', async () => { /* ... */ });
  it('derives memberCount from the EmployeeRole count', async () => { /* ... */ });
  it('rejects unknown permission keys with BadRequestException', async () => { /* ... */ });
  it('clears descendant permissions when a parent toggle is saved as false', async () => { /* ... */ });
  it('saves permissions and field permissions in a single transaction', async () => { /* ... */ });
  it('rejects deleting a system role with ForbiddenException', async () => { /* ... */ });
  it('rejects renaming a system role with ForbiddenException', async () => { /* ... */ });
  it('allows saving permissions on a system role', async () => { /* ... */ });
});
```

The parent-clearing test is the important one:

```ts
it('clears descendant permissions when a parent toggle is saved as false', async () => {
  await service.savePermissions('role-1', {
    permissions: [
      { key: 'calendar.access', enabled: false, access: null, values: [] },
      { key: 'calendar.viewBirthdays', enabled: true, access: null, values: [] },
    ],
    fieldPermissions: [],
  });

  const written = createManyMock.mock.calls[0][0].data as Array<{ key: string; enabled: boolean }>;
  expect(written).toContainEqual(
    expect.objectContaining({ key: 'calendar.viewBirthdays', enabled: false }),
  );
});
```

- [ ] **Step 2: Run it and confirm it fails**

```bash
cd server && npx jest src/roles --silent
```

Expected: FAIL — `Cannot find module './roles.service'`.

- [ ] **Step 3: Implement the service**

`findAll()` uses `include: { _count: { select: { members: true } } }` and orders `[{ type: 'asc' }, { order: 'asc' }]` — `SYSTEM` sorts before `CUSTOM` in the enum, giving the screenshot's ordering without a second query.

`getCatalog()` returns `COMPANY_PERMISSION_CATALOG` and `EMPLOYEE_PERMISSION_SECTIONS` unchanged, plus `reports.companyReports`'s `options` as an empty array — no Reports module exists yet to populate it.

`savePermissions(roleId, dto)` validates every incoming key against `allPermissionKeys()` and throws `BadRequestException` on an unknown one; walks the catalog top-down and, for any `toggle` saved `false`, forces every key in `childKeysOf(key)` to `enabled: false`; then runs

```ts
await this.prisma.$transaction([
  this.prisma.rolePermission.deleteMany({ where: { roleId } }),
  this.prisma.rolePermission.createMany({ data: permissionRows }),
  this.prisma.roleFieldPermission.deleteMany({ where: { roleId } }),
  this.prisma.roleFieldPermission.createMany({ data: fieldRows }),
]);
```

`remove` and `update` throw `ForbiddenException` when `role.type === 'SYSTEM'`; `savePermissions` does not.

- [ ] **Step 4: Write the controller and DTOs, register the module**

- [ ] **Step 5: Run the tests**

```bash
cd server && npx jest src/roles --silent && npm run lint:check
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add server/src/roles server/src/app.module.ts
git commit -m "Add roles module"
```

---

### Task 6: Regenerate the client API

**Files:**
- Modify: `swagger/swagger.json`, `client/src/api/**`

- [ ] **Step 1: Export and regenerate**

```bash
cd server && npm run export:openapi
cd ../client && npm run generate:api
```

- [ ] **Step 2: Confirm the hooks exist**

```bash
cd client && ls src/api/people-data src/api/roles
```

Expected: `people-data.ts` and `roles.ts`, exporting `usePeopleDataControllerFindTab`, `useRolesControllerFindAll`, `useRolesControllerFindOne`, `useRolesControllerGetCatalog`, and the mutation hooks.

- [ ] **Step 3: Commit**

```bash
git add swagger client/src/api
git commit -m "Regenerate API client for settings endpoints"
```

---

## Phase 3 — Client

### Task 7: Checkbox primitive, settings registry, copy, sidebar entry

**Files:**
- Create: `client/src/components/ui/checkbox.tsx`, `client/src/components/settings/settings-entries.ts`
- Modify: `client/src/components/layout/sidebar-nav.tsx`, `client/src/components/layout/mobile-nav.tsx`, `client/messages/en.json`, `client/messages/uk.json`

**Interfaces:**
- Produces:

```ts
export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}
export function Checkbox(props: CheckboxProps): JSX.Element;

export type SettingsGroupKey = 'general' | 'basic' | 'hr' | 'payroll' | 'security';
export interface SettingsEntry {
  slug: string;
  groupKey: SettingsGroupKey;
  icon: LucideIcon;
  tone: IconBoxTone;
}
export const SETTINGS_GROUP_ORDER: SettingsGroupKey[];
export const SETTINGS_ENTRIES: SettingsEntry[];
```

Labels are **not** in the registry — they resolve through `useTranslations('Settings')` as `entry.${slug}`, so the registry stays locale-free and search filters on the translated string.

- [ ] **Step 1: Write the checkbox**

A native `<input type="checkbox">` visually replaced by a 16px rounded box: `bg-primary` with a white `Check` icon when checked, `border border-border bg-surface` when not. When `description` is set, render it as a `text-[13px] text-muted` paragraph beneath the label, and associate it with the input via `aria-describedby`.

- [ ] **Step 2: Write the registry**

32 entries in the order listed in the spec's Index section. `general` uses `slate`, `basic` uses `blue`, `hr` uses `orange`, `payroll` uses `teal`, `security` uses `yellow`, matching the mixed-tone look of the screenshot. Slugs are kebab-case of the English label: `general`, `notifications`, `integrations`, `import`, `export`, `billing`, `home`, `calendars`, `positions`, `seniority-level`, `departments`, `divisions`, `locations`, `holiday-policies`, `work-types`, `gender`, `skills`, `forms`, `absence-policies`, `work-schedules`, `onboarding`, `offboarding`, `probation-policies`, `termination-reasons`, `termination-types`, `documents`, `people-data`, `asset-fields`, `asset-categories`, `compensation`, `roles`, `authentication`.

- [ ] **Step 3: Add the copy**

`Settings` namespace: `title`, `searchPlaceholder`, `searchLabel`, `back`, `save`, `cancel`, `group.general` … `group.security`, `entry.<slug>` × 32, plus the People data and Roles strings the later tasks need — `peopleData.subtitle` (`"{fields} fields · {tables} tables"`), `peopleData.newGroup`, `peopleData.newTable`, `peopleData.newField`, `peopleData.tabPersonal`, `peopleData.tabWork`, `peopleData.tabCompensation`, `peopleData.summaryTitle`, `peopleData.summaryDescription`, `peopleData.fields`, `peopleData.addField`, `peopleData.typeSystem`, `peopleData.typeSingleLineText`, `peopleData.typeMultiLineText`, `peopleData.typeSingleSelect`, `peopleData.typeMultiSelect`, `peopleData.typeDate`, `peopleData.typeNumber`, `roles.title`, `roles.newRole`, `roles.columnName`, `roles.columnType`, `roles.columnEmployees`, `roles.columnDescription`, `roles.typeSystem`, `roles.typeCustom`, `roles.tabCompany`, `roles.tabEmployees`, `roles.companyDescription`, `roles.employeesDescription`, `roles.accessNone`, `roles.accessView`, `roles.accessEdit`, `roles.accessCustom`, `roles.showHistory`, `roles.section.<key>` for both catalogs, `placeholder.title`, `placeholder.description`.

`Permissions` namespace: one key per catalog key, plus `<key>.description` for the items the screenshots show a description under. Ukrainian gets the same key set.

- [ ] **Step 4: Add the sidebar entry**

In `sidebar-nav.tsx`, replace the lone collapse `Button` at the bottom with a flex row holding a Settings `Link` (gear icon, `text-primary` when active, same class recipe as `SidebarNavLink`) and the collapse button to its right. When collapsed, render only the gear. Mirror the entry into `mobile-nav.tsx`'s list.

- [ ] **Step 5: Verify and commit**

```bash
cd client && npm run lint:check && npm run build
git add client/src/components/ui/checkbox.tsx client/src/components/settings client/src/components/layout client/messages
git commit -m "Add settings registry, checkbox primitive and sidebar entry"
```

---

### Task 8: Settings index and placeholder route

**Files:**
- Create: `client/app/[locale]/settings/page.tsx`, `client/app/[locale]/settings/[slug]/page.tsx`, `client/src/components/settings/settings-group-card.tsx`

- [ ] **Step 1: Write the group card**

A `Card` with a `text-[15px] font-semibold text-ink` heading and a `grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3` of tiles. Each tile is a `Link` rendering `<IconBox size={24} tinted icon tone />` and a `text-sm text-ink` label, row-major so column order matches the screenshots.

- [ ] **Step 2: Write the index page**

`'use client'`. Holds one `search` state. `SearchInput` spans the full content width with `id="settings-search"`. Groups render from `SETTINGS_GROUP_ORDER`; each filters `SETTINGS_ENTRIES` by `groupKey` and, when `search` is non-empty, by a case-insensitive substring of the translated label. Groups with no surviving tile are not rendered.

- [ ] **Step 3: Write the placeholder page**

Server component reading `params.slug`. If the slug is not in `SETTINGS_ENTRIES`, call `notFound()`. Otherwise render the back link, the translated entry label as the `h1`, and `<EmptyState icon={Settings} title={t('placeholder.title')} description={t('placeholder.description')} />`.

- [ ] **Step 4: Verify and commit**

```bash
cd client && npm run lint:check && npm run build
git add client/app/[locale]/settings client/src/components/settings
git commit -m "Add settings index and placeholder route"
```

---

### Task 9: People data screen

**Files:**
- Create: `client/app/[locale]/settings/people-data/page.tsx`, `client/src/components/settings/settings-page-header.tsx`, and the five `people-data/` components plus `use-field-reorder.ts`

- [ ] **Step 1: Write the shared page header**

Back `Link` with a `ChevronLeft` and the translated `back` label above a `text-2xl font-semibold text-ink` title, an optional `text-[13px] text-muted` subtitle, and a right-aligned actions slot. Sticky at `top-[51px]` with `bg-canvas` so it survives the scroll, matching the screenshots where the header stays put.

- [ ] **Step 2: Write the tabs, summary card, group card and field row**

Tabs are three `Link`s writing `?tab=`, the active one carrying `border-b-2 border-primary font-semibold text-ink`.

The summary card is a `Card` with the title, description, a divider, and the chips: `inline-flex items-center gap-1 rounded-[4px] bg-tone-teal/15 px-2 py-1 text-[11px] text-tone-teal` each with an `Eye` icon.

The group card is a `Card` with a header row holding a `GripVertical` drag handle, the group name in `text-[15px] font-semibold`, and on the right a chevron toggle and a `...` `Popover`. Collapsed by default. Expanded, it renders the `Fields` label, the `+ Field` button, and the rows.

The field row shows the name with a `text-tone-red` asterisk when required, the translated type label beneath in `text-[13px] text-muted`, and on the right: `Info` (only when `description` is set, as a `title`-bearing button), `Trash2` (custom only), `Pencil`, and the existing `Switch`.

- [ ] **Step 3: Write the reorder hook**

`useFieldReorder(groupId, fields)` returns `{ items, handleDragStart, handleDragOver, handleDrop }`, keeping a local copy of `fields` that it reorders on drop and reconciles from props once the mutation settles.

- [ ] **Step 4: Write the field editor panel**

`SidePanel` hosting name, type `Select`, description, required `Checkbox`, and — for the two select types — a repeatable options list. Submits through the create or update mutation depending on whether a field was passed in.

- [ ] **Step 5: Write the page**

`'use client'`, reads `tab` from `useSearchParams`, calls `usePeopleDataControllerFindTab`, renders the header with the three buttons (`New table` rendered `disabled`), the tabs, the summary card, and one group card per group. Invalidates the tab query after every mutation.

- [ ] **Step 6: Verify and commit**

```bash
cd client && npm run lint:check && npm run build
git add client/app/[locale]/settings/people-data client/src/components/settings
git commit -m "Add People data settings screen"
```

---

### Task 10: Roles list

**Files:**
- Create: `client/app/[locale]/settings/roles/page.tsx`, `client/src/components/settings/roles/roles-table.tsx`

- [ ] **Step 1: Write the table**

Columns Name / Type / Employees / Description, with an empty header cell for the trailing `...`. Name is a `Link` to `/settings/roles/${id}`. Type renders `Monitor` + lowercase `system` or `Shield` + `Custom`. Employees renders the count in `text-link`. The `...` `Popover` renders on custom rows only. Wrap the table in `overflow-x-auto` so the horizontal scrollbar in the screenshot is reproduced rather than the layout breaking.

- [ ] **Step 2: Write the page**

Header with the title, a `...` button and a `+ New role` primary button, then the table.

- [ ] **Step 3: Verify and commit**

```bash
cd client && npm run lint:check && npm run build
git add client/app/[locale]/settings/roles client/src/components/settings/roles
git commit -m "Add roles list screen"
```

---

### Task 11: Role permission editor

**Files:**
- Create: `client/app/[locale]/settings/roles/[id]/page.tsx`, `client/src/components/settings/settings-sub-nav.tsx`, and the six `roles/` components

**Interfaces:**
- Consumes: `useRolesControllerFindOne`, `useRolesControllerGetCatalog`, `useRolesControllerSavePermissions` from Task 6.
- Produces:

```ts
export type AccessValue = 'NONE' | 'VIEW' | 'EDIT';
export interface AccessControlProps {
  value: AccessValue;
  onChange: (value: AccessValue) => void;
  label: string;
  showCustom?: boolean;
  isCustom?: boolean;
}
export function AccessControl(props: AccessControlProps): JSX.Element;

export interface RolePermissionsState {
  permissions: Record<string, { enabled: boolean | null; access: AccessValue | null; values: string[] }>;
  fieldPermissions: Record<string, AccessValue>;
  isDirty: boolean;
}
export function useRolePermissions(detail: RoleDetailDto | undefined): {
  state: RolePermissionsState;
  setToggle: (key: string, enabled: boolean) => void;
  setAccess: (key: string, access: AccessValue) => void;
  setValues: (key: string, values: string[]) => void;
  setFieldAccess: (fieldId: string, access: AccessValue) => void;
  setGroupAccess: (fieldIds: string[], access: AccessValue) => void;
  reset: () => void;
};
```

- [ ] **Step 1: Write the access control**

A `radiogroup` div containing three `<input type="radio">` in a visually-joined segmented control. The selected option gets `bg-surface font-semibold text-ink shadow-card`; the rest get `text-muted`. When `showCustom` and `isCustom`, render the translated `Custom` label to the left of the group, greyed. Arrow keys move the selection because native radios in one group already do this — do not add a keydown handler.

- [ ] **Step 2: Write the reducer hook**

Seeds from `detail` on first non-undefined render. `setToggle` on a parent also writes `false` to every descendant, mirroring the server rule so the UI never shows a checked child under an unchecked parent. `setGroupAccess` writes the same value to every field id passed. `isDirty` compares against the seeded snapshot.

- [ ] **Step 3: Write the sub-nav**

A bordered vertical list of buttons; the active one gets `bg-canvas font-semibold text-ink`, the rest `text-link`. Shared by both tabs.

- [ ] **Step 4: Write the Company tab**

Renders the catalog section matching the active sub-nav key: for each group, an optional heading, then items. A `toggle` renders `PermissionCheckbox`; its children render indented by `pl-6` and `disabled` when the parent is off. An `access` item renders as a label row with `AccessControl` on the right. A `multiSelect` item renders its label, description, and the existing `Select`.

- [ ] **Step 5: Write the Employees tab**

For a section with a `tab`, fetch that tab's groups and render one collapsible card per group: header with the group name, a `Custom` label plus group-level `AccessControl`, and — when `supportsHistory` — the `Show historical records table` checkbox with its info icon beneath the field list. Expanded, one row per field with its own `AccessControl`. For a `tab: null` section, render its items as access rows.

- [ ] **Step 6: Write the editor shell and page**

Tabs Company / Employees, the sticky footer with Cancel (calls `reset`) and Save (`PUT`, then invalidates the detail query). Footer is `sticky bottom-0 border-t border-border bg-surface px-6 py-3`.

- [ ] **Step 7: Verify and commit**

```bash
cd client && npm run lint:check && npm run build
git add client/app/[locale]/settings/roles client/src/components/settings
git commit -m "Add role permission editor"
```

---

## Phase 4 — Verification

### Task 12: End-to-end spec

**Files:**
- Create: `e2e/tests/settings.spec.ts`

- [ ] **Step 1: Write the spec**

```ts
import { expect, test } from '@playwright/test';

test('settings index renders all five groups', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  for (const group of ['General', 'Basic', 'HR', 'Payroll', 'Security']) {
    await expect(page.getByText(group, { exact: true })).toBeVisible();
  }
});

test('search narrows the tiles and drops empty groups', async ({ page }) => {
  await page.goto('/settings');
  await page.getByPlaceholder('Search...').last().fill('role');
  await expect(page.getByRole('link', { name: 'Roles and permissions' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Departments' })).toHaveCount(0);
  await expect(page.getByText('Payroll', { exact: true })).toHaveCount(0);
});

test('a field toggle on People data survives a reload', async ({ page }) => {
  await page.goto('/settings/people-data');
  await page.getByRole('button', { name: 'Personal' }).click();
  const toggle = page.getByRole('switch', { name: 'City of residence' });
  const before = await toggle.getAttribute('aria-checked');
  await toggle.click();
  await page.reload();
  await page.getByRole('button', { name: 'Personal' }).click();
  await expect(toggle).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
});

test('a role permission change survives Save and reload', async ({ page }) => {
  await page.goto('/settings/roles');
  await page.getByRole('link', { name: 'All people' }).click();
  await page.getByRole('checkbox', { name: 'Publish announcements and surveys' }).check();
  await page.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Publish announcements and surveys' })).toBeChecked();
});

test('Cancel discards an unsaved role permission change', async ({ page }) => {
  await page.goto('/settings/roles');
  await page.getByRole('link', { name: 'All people' }).click();
  const checkbox = page.getByRole('checkbox', { name: 'Manage company links' });
  await checkbox.check();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(checkbox).not.toBeChecked();
});
```

- [ ] **Step 2: Run it**

```bash
make app-restart && make app-e2e
```

Expected: all five pass alongside the existing specs.

- [ ] **Step 3: Commit**

```bash
git add e2e/tests/settings.spec.ts
git commit -m "Add settings end-to-end spec"
```

---

### Task 13: Live verification

- [ ] **Step 1:** Run the `app-session` agent to bring up this worktree's stack and hand back an authenticated Preview.
- [ ] **Step 2:** Run the `qa-verifier` agent against that session with the acceptance checklist: index groups and ordering, live search, tile navigation, placeholder route, People data tabs / summary chips / group expansion / toggle persistence / field editor, roles list ordering and counts, Company tab nesting and parent-gating, Employees tab group-level access propagation, Save and Cancel.
- [ ] **Step 3:** Capture light **and** dark screenshots of all four screens. Any contrast or token failure goes back to `tech-lead`.
- [ ] **Step 4:** On a FAIL verdict, loop back to `tech-lead` with the report; on BLOCKED, fix the prerequisite and re-run.

---

## Self-Review

**Spec coverage.** Every spec section maps to a task: data model → 1, seeded system rows → 2, catalog-in-code → 3, the two module tables → 4 and 5, index + registry + sidebar → 7 and 8, People data screen → 9, roles list → 10, editor with both tabs → 11, testing section → 4, 5, 12, 13. The spec's `RolePermission` description said two value columns; the Reports section needs a third for the company-reports multi-select, so the model carries `values String[]` and the spec is amended to match.

**Placeholders.** The service-test bodies in Tasks 4 and 5 are named but not written out — they are handed to the `debugger` agent, which owns test authorship under this repo's rules, and the one test whose logic is non-obvious (parent-clearing) is written in full. Every other step carries its actual content.

**Type consistency.** `AccessValue` is `'NONE' | 'VIEW' | 'EDIT'` in the client and `PermissionAccess` on the server, bridged by orval's generated enum. `PeopleFieldGroupDto.slug` (Task 4) is what Task 11 keys the history checkbox on. `childKeysOf` (Task 3) is used by both the service (Task 5) and the reducer (Task 11).
