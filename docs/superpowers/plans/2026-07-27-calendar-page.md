# Calendar Page Implementation Plan

> **For agentic workers:** This repository's `CLAUDE.md` mandates the pipeline
> `debugger` → `tech-lead` (→ `engineer`) → `app-session` → `qa-verifier` for every task
> that changes app behaviour. That pipeline replaces the generic subagent-driven execution
> skill here. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the PeopleForce "Calendar" page — all three sub-views — in our stack, so
it matches the original in behaviour and appearance.

**Architecture:** Prisma gains the org-structure, birthday, holiday and event data the page
needs. A new NestJS `calendar` module serves five read endpoints plus an iCal feed; it
computes all date geometry server-side (which column a bar starts in, how many columns it
spans) so the client renders without re-deriving dates. The client adds three routes under
`/calendar` sharing one page header, with presentational components that receive data as
props.

**Tech Stack:** NestJS 11, Prisma 7 (postgres), Next.js App Router + next-intl, TanStack
Query via Orval-generated hooks, Tailwind v4 with CSS-custom-property tokens, Jest
(server unit), Playwright (e2e).

## Global Constraints

- **Never write code comments.** Self-documenting names only. The rare exception is one
  short line when the *why* is a hidden constraint or an external-bug workaround.
- Author files with the editor/Write tool. Never a shell heredoc (`cat <<EOF`, `echo >`).
- Never read, edit, or traverse the repo-root `config/` directory. Infer variables from
  `process.env.*`.
- Every UI change is verified in **both light and dark mode** with screenshots.
- Every Prisma migration gets a matching `describe` block in
  `server/src/migrations/migration-integrity.spec.ts` (a Stop hook enforces this).
- After any server DTO change, regenerate the client API:
  `cd server && npm run export:openapi` then `cd client && npm run generate:api`.
- Dates are handled in UTC throughout, matching `TimeOffService`'s existing
  `toUtcDate` / `todayUtc` / `formatUtcDate` helpers.
- Colours in client components come from CSS tokens, never raw hex.
- Both `client/messages/en.json` and `client/messages/uk.json` get every new key.
- Commands run from the worktree root unless a step says otherwise.
- **Test ids the e2e suite depends on** — these exact values must appear on these
  elements: `calendar-timeline` (the timeline table), `calendar-leave-bar` (each leave
  bar), `calendar-holiday` (each holiday marker), `calendar-month-label` (the month text
  in every month stepper), `calendar-month-grid` (the month table),
  `calendar-month-day` (each in-month day cell), `calendar-day-panel` (the day detail
  side panel). Buttons carry accessible names from the `Calendar` message namespace, so
  the previous/next month buttons are labelled `previousMonth` / `nextMonth`.

---

## File Structure

**Server — created**

| File | Responsibility |
| --- | --- |
| `server/src/calendar/calendar.module.ts` | Module wiring |
| `server/src/calendar/calendar.controller.ts` | Six routes, Swagger annotations |
| `server/src/calendar/calendar.service.ts` | Timeline assembly, delegating to helpers |
| `server/src/calendar/calendar-month.ts` | Pure month/geometry helpers, no Prisma |
| `server/src/calendar/calendar-events.service.ts` | Month counts, day detail, My view |
| `server/src/calendar/calendar-filters.service.ts` | Filter option lists |
| `server/src/calendar/calendar-ical.service.ts` | iCal text generation |
| `server/src/calendar/dto/*.dto.ts` | One DTO class per response shape |
| `server/src/calendar/calendar-month.spec.ts` | Geometry unit tests |
| `server/src/calendar/calendar.service.spec.ts` | Timeline unit tests |
| `server/src/calendar/calendar-events.service.spec.ts` | Events/day/My unit tests |

**Server — modified**

- `server/prisma/schema.prisma`, `server/prisma/seed.ts`
- `server/src/employees/employee.mapper.ts`, `server/src/employees/dto/employee.dto.ts`
- `server/src/app.module.ts`
- `server/src/migrations/migration-integrity.spec.ts`

**Client — created**, all under `client/src/components/calendar/` unless noted:

| File | Responsibility |
| --- | --- |
| `client/app/[locale]/calendar/events/page.tsx` | Company → Calendar route |
| `client/app/[locale]/calendar/my/page.tsx` | My route |
| `calendar-page-header.tsx` | Title, Company/My control, Timeline/Calendar tabs, action slot |
| `calendar-month-nav.tsx` | Month stepper shared by all sub-views |
| `timeline-toolbar.tsx` | Month nav, reset, filter dropdown, search, view settings |
| `timeline-grid.tsx` | The table: sticky people column, day columns, cell styling |
| `timeline-leave-bar.tsx` | One leave bar |
| `timeline-holiday-marker.tsx` | One holiday star |
| `calendar-filter-dropdown.tsx` | Eight-group multi-select with search and nesting |
| `view-settings-menu.tsx` | Three switches |
| `pagination-bar.tsx` | "Displaying x - y of n" + page links |
| `month-grid.tsx` | Mon-first 6×7 month grid |
| `month-day-chips.tsx` | Per-day count chips |
| `day-detail-panel.tsx` | Right-hand day side panel |
| `events-filter-drawer.tsx` | Right-hand filter drawer |
| `share-calendar-dialog.tsx` | Share modal |
| `client/src/shared/calendar-state.ts` | URL-query state helpers (month, filters, settings) |
| `client/src/components/ui/side-panel.tsx` | Right-hand sheet primitive, reused by panel + drawer |
| `client/src/components/ui/switch.tsx` | Toggle switch primitive |

**Client — modified**

- `client/app/[locale]/calendar/page.tsx`, `client/app/globals.css`
- `client/src/shared/leave-type-visuals.ts`
- `client/messages/en.json`, `client/messages/uk.json`

**E2E — created**: `e2e/tests/calendar.spec.ts`

---

### Task 1: Data layer — org entities, birthdays, holidays, events

Dropping `Employee.jobTitle` breaks the mapper and seed at compile time, so schema,
migration, mapper and seed move together in one task.

**Files:**
- Modify: `server/prisma/schema.prisma`
- Create: `server/prisma/migrations/<timestamp>_calendar_models/migration.sql` (generated)
- Modify: `server/prisma/seed.ts`
- Modify: `server/src/employees/employee.mapper.ts`
- Modify: `server/src/employees/employees.service.ts`
- Modify: `server/src/migrations/migration-integrity.spec.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: Prisma models `Position`, `Department`, `Division`, `Location`, `Team`,
  `PublicHoliday`, `CompanyEvent`; `Employee.birthDate`, `Employee.positionId`,
  `Employee.departmentId`, `Employee.divisionId`, `Employee.locationId`,
  `Employee.teamId`. `toEmployeeDto(employee: EmployeeRow): EmployeeDto` where
  `EmployeeRow` is `{ id, fullName, avatarUrl, position?: { name: string } | null }`.

- [ ] **Step 1: Add the models to the schema**

In `server/prisma/schema.prisma`, add:

```prisma
model Position {
  id        String     @id @default(uuid())
  name      String     @unique
  sortOrder Int        @default(0)
  employees Employee[]
}

model Department {
  id        String       @id @default(uuid())
  name      String
  parentId  String?
  sortOrder Int          @default(0)
  parent    Department?  @relation("DepartmentHierarchy", fields: [parentId], references: [id])
  children  Department[] @relation("DepartmentHierarchy")
  employees Employee[]
}

model Division {
  id        String     @id @default(uuid())
  name      String     @unique
  sortOrder Int        @default(0)
  employees Employee[]
}

model Location {
  id        String          @id @default(uuid())
  name      String          @unique
  sortOrder Int             @default(0)
  employees Employee[]
  holidays  PublicHoliday[]
}

model Team {
  id        String     @id @default(uuid())
  name      String     @unique
  sortOrder Int        @default(0)
  employees Employee[]
}

model PublicHoliday {
  id         String    @id @default(uuid())
  name       String
  date       DateTime  @db.Date
  country    String
  locationId String?
  location   Location? @relation(fields: [locationId], references: [id], onDelete: SetNull)

  @@index([date])
}

model CompanyEvent {
  id    String   @id @default(uuid())
  title String
  date  DateTime @db.Date

  @@index([date])
}
```

Replace the `Employee` model's `jobTitle` line and add the new relations, so the model
reads:

```prisma
model Employee {
  id            String          @id @default(uuid())
  fullName      String
  avatarUrl     String?
  hireDate      DateTime        @db.Date
  birthDate     DateTime?       @db.Date
  isCurrentUser Boolean         @default(false)
  createdAt     DateTime        @default(now())
  positionId    String?
  departmentId  String?
  divisionId    String?
  locationId    String?
  teamId        String?
  position      Position?       @relation(fields: [positionId], references: [id], onDelete: SetNull)
  department    Department?     @relation(fields: [departmentId], references: [id], onDelete: SetNull)
  division      Division?       @relation(fields: [divisionId], references: [id], onDelete: SetNull)
  location      Location?       @relation(fields: [locationId], references: [id], onDelete: SetNull)
  team          Team?           @relation(fields: [teamId], references: [id], onDelete: SetNull)
  posts         Post[]
  reactions     PostReaction[]
  balances      LeaveBalance[]
  leaveRequests LeaveRequest[]
}
```

- [ ] **Step 2: Generate the migration**

```bash
cd server && npx prisma migrate dev --name calendar_models --create-only
```

Expected: a new folder under `server/prisma/migrations/` containing `migration.sql`.

- [ ] **Step 3: Make the migration backfill positions instead of dropping data**

Prisma's generated SQL will drop `jobTitle` outright. Edit `migration.sql` so the
`ALTER TABLE "Employee" DROP COLUMN "jobTitle";` statement is preceded by a backfill, and
appears after `Position` is created and `positionId` is added:

```sql
INSERT INTO "Position" ("id", "name", "sortOrder")
SELECT gen_random_uuid(), "jobTitle", 0
FROM (SELECT DISTINCT "jobTitle" FROM "Employee") AS distinct_titles;

UPDATE "Employee"
SET "positionId" = "Position"."id"
FROM "Position"
WHERE "Position"."name" = "Employee"."jobTitle";

ALTER TABLE "Employee" DROP COLUMN "jobTitle";
```

- [ ] **Step 4: Apply the migration**

```bash
cd server && npx prisma migrate deploy && npx prisma generate
```

Expected: `All migrations have been successfully applied.`

- [ ] **Step 5: Add the migration-integrity describe block**

Append to `server/src/migrations/migration-integrity.spec.ts`, substituting the real
folder name generated in Step 2:

```typescript
describe('<timestamp>_calendar_models', () => {
  it.each([
    'Position',
    'Department',
    'Division',
    'Location',
    'Team',
    'PublicHoliday',
    'CompanyEvent',
  ])('%s table exists', async (table) => {
    expect(await tableExists(table)).toBe(true);
  });

  it('Department carries the self-referencing parent column', async () => {
    expect(await tableColumns('Department')).toEqual(
      expect.arrayContaining(['id', 'name', 'parentId', 'sortOrder']),
    );
  });

  it('PublicHoliday has its columns', async () => {
    expect(await tableColumns('PublicHoliday')).toEqual(
      expect.arrayContaining(['id', 'name', 'date', 'country', 'locationId']),
    );
  });

  it('CompanyEvent has its columns', async () => {
    expect(await tableColumns('CompanyEvent')).toEqual(
      expect.arrayContaining(['id', 'title', 'date']),
    );
  });

  it('Employee gained birthDate and org foreign keys and lost jobTitle', async () => {
    const columns = await tableColumns('Employee');
    expect(columns).toEqual(
      expect.arrayContaining([
        'birthDate',
        'positionId',
        'departmentId',
        'divisionId',
        'locationId',
        'teamId',
      ]),
    );
    expect(columns).not.toContain('jobTitle');
  });
});
```

- [ ] **Step 6: Run the migration-integrity suite**

```bash
cd server && npm run test:migration
```

Expected: PASS, including the new describe block.

- [ ] **Step 7: Update the employee mapper**

Replace `server/src/employees/employee.mapper.ts` with:

```typescript
import { EmployeeDto } from './dto/employee.dto';

interface EmployeeRow {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  position?: { name: string } | null;
}

export function toEmployeeDto(employee: EmployeeRow): EmployeeDto {
  return {
    id: employee.id,
    fullName: employee.fullName,
    jobTitle: employee.position?.name ?? '',
    avatarUrl: employee.avatarUrl,
  };
}
```

`EmployeeDto` is unchanged — `jobTitle` stays in the API contract.

- [ ] **Step 8: Include the position relation wherever employees are read**

In `server/src/employees/employees.service.ts` and `server/src/time-off/time-off.service.ts`,
every `prisma.employee.findMany` / `findFirst` and every `include: { employee: true }`
becomes `include: { employee: { include: { position: true } } }` (or
`include: { position: true }` for direct employee queries).

- [ ] **Step 9: Run the server suite to find every remaining compile error**

```bash
cd server && npx tsc --noEmit
```

Expected: no errors. Fix any other `jobTitle` reference the compiler reports.

- [ ] **Step 10: Extend the seed**

In `server/prisma/seed.ts`, add the reference data above the `employees` array:

```typescript
const positions = [
  'Software Engineer',
  'Head of HR',
  'Backend Engineer',
  'Project Manager',
  'QA Engineer',
];

const divisions = ['RnD', 'Operations'];
const locations = ['Kyiv', 'Warsaw', 'Remote'];
const teams = ['Platform', 'People Ops'];

const departments = [
  { name: 'Engineering', parent: null },
  { name: 'Frontend', parent: 'Engineering' },
  { name: 'Backend', parent: 'Engineering' },
  { name: 'Administrative', parent: null },
];

const publicHolidays = [
  { name: 'Constitution Day', country: 'Ukraine', location: 'Kyiv', monthDay: '06-28' },
  { name: 'Independence Day', country: 'Ukraine', location: 'Kyiv', monthDay: '08-24' },
  { name: 'Constitution Day', country: 'Poland', location: 'Warsaw', monthDay: '05-03' },
];

const companyEvents = [{ title: 'All-hands', monthDay: '07-15' }];
```

Change each entry of the `employees` array to carry `position`, `department`, `division`,
`location`, `team` and `birthDate` names instead of `jobTitle`, for example:

```typescript
{
  fullName: 'Lev Shapiro',
  position: 'Software Engineer',
  department: 'Backend',
  division: 'RnD',
  location: 'Kyiv',
  team: 'Platform',
  avatarUrl: null,
  hireDate: utcDate('2024-03-18'),
  birthDate: utcDate('1995-07-13'),
  isCurrentUser: true,
},
```

Give the other four employees birth dates and hire dates that land in the **current
month** so the Calendar sub-view is never empty during QA: derive them with a helper

```typescript
function monthDayInCurrentMonth(day: number, year: number): Date {
  const now = new Date();
  return new Date(Date.UTC(year, now.getUTCMonth(), day));
}
```

and give at least one employee a birthday and one an anniversary in the current month.
Add `seedOrgUnits`, `seedPublicHolidays` and `seedCompanyEvents` functions following the
existing upsert-by-natural-key style, resolve employees' foreign keys through the returned
name→id maps, and call them from `main()` before `seedEmployees`.

Also add one **pending** leave request and one **multi-month** approved request to
`seedLeaveRequest` so the timeline shows both bar styles and a clipped bar:

```typescript
await prisma.leaveRequest.create({
  data: {
    employeeId: employeeIds.get('Daniel Weber')!,
    leaveTypeId: leaveTypeIds.get('sick-leave')!,
    startDate: addDays(today, 3),
    endDate: addDays(today, 4),
    status: 'PENDING',
  },
});
```

- [ ] **Step 11: Run the seed**

```bash
cd server && npm run db:seed
```

Expected: `Seed complete`.

- [ ] **Step 12: Run the full server suite**

```bash
cd server && npm test
```

Expected: PASS. `time-off.service.spec.ts` fixtures that set `jobTitle` on employee
objects need updating to `position: { name: '…' }`.

- [ ] **Step 13: Commit**

```bash
git add server/prisma server/src && git commit -m "feat(server): add org, holiday and event models for the calendar"
```

---

### Task 2: Month geometry helpers

Pure functions, no Prisma. This is where every off-by-one lives, so it is tested alone.

**Files:**
- Create: `server/src/calendar/calendar-month.ts`
- Test: `server/src/calendar/calendar-month.spec.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `parseMonth(month: string): { year: number; monthIndex: number }` — throws
    `BadRequestException` on anything but `YYYY-MM`.
  - `monthRange(month: string): { start: Date; end: Date }` — UTC midnight of the first
    and last day.
  - `buildDays(month: string, today: Date): CalendarDay[]` where
    `CalendarDay = { date: string; dayOfMonth: number; weekday: string; isWeekend: boolean; isToday: boolean }`,
    `weekday` being the three-letter English abbreviation `Mon`…`Sun`.
  - `placeInterval(startDate: Date, endDate: Date, month: string): { startColumn: number; span: number; continuesBefore: boolean; continuesAfter: boolean } | null`
    — `startColumn` is 1-based; returns `null` when the interval misses the month.
  - `buildMonthGridDates(month: string): string[]` — 42 ISO dates, Monday-first, covering
    the weeks that contain the month.

- [ ] **Step 1: Write the failing tests**

Create `server/src/calendar/calendar-month.spec.ts`:

```typescript
import { BadRequestException } from '@nestjs/common';
import {
  buildDays,
  buildMonthGridDates,
  monthRange,
  parseMonth,
  placeInterval,
} from './calendar-month';

const utc = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('parseMonth', () => {
  it('parses a valid month', () => {
    expect(parseMonth('2026-07')).toEqual({ year: 2026, monthIndex: 6 });
  });

  it.each(['2026-7', '2026-13', 'July', ''])('rejects %s', (value) => {
    expect(() => parseMonth(value)).toThrow(BadRequestException);
  });
});

describe('monthRange', () => {
  it('spans the whole month', () => {
    expect(monthRange('2026-07')).toEqual({
      start: utc('2026-07-01'),
      end: utc('2026-07-31'),
    });
  });

  it('handles a leap February', () => {
    expect(monthRange('2024-02').end).toEqual(utc('2024-02-29'));
  });
});

describe('buildDays', () => {
  it('produces one entry per day with weekday labels', () => {
    const days = buildDays('2026-07', utc('2026-07-27'));

    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({
      date: '2026-07-01',
      dayOfMonth: 1,
      weekday: 'Wed',
      isWeekend: false,
      isToday: false,
    });
  });

  it('marks weekends and today', () => {
    const days = buildDays('2026-07', utc('2026-07-27'));

    expect(days[3].weekday).toBe('Sat');
    expect(days[3].isWeekend).toBe(true);
    expect(days[4].isWeekend).toBe(true);
    expect(days[26]).toMatchObject({ dayOfMonth: 27, isToday: true });
  });

  it('marks nothing as today when today is in another month', () => {
    const days = buildDays('2026-07', utc('2026-08-03'));

    expect(days.some((day) => day.isToday)).toBe(false);
  });
});

describe('placeInterval', () => {
  it('places a single-day interval', () => {
    expect(placeInterval(utc('2026-07-10'), utc('2026-07-10'), '2026-07')).toEqual({
      startColumn: 10,
      span: 1,
      continuesBefore: false,
      continuesAfter: false,
    });
  });

  it('places a multi-day interval inside the month', () => {
    expect(placeInterval(utc('2026-07-10'), utc('2026-07-12'), '2026-07')).toEqual({
      startColumn: 10,
      span: 3,
      continuesBefore: false,
      continuesAfter: false,
    });
  });

  it('clips an interval that starts before the month', () => {
    expect(placeInterval(utc('2026-06-28'), utc('2026-07-02'), '2026-07')).toEqual({
      startColumn: 1,
      span: 2,
      continuesBefore: true,
      continuesAfter: false,
    });
  });

  it('clips an interval that ends after the month', () => {
    expect(placeInterval(utc('2026-07-30'), utc('2026-08-04'), '2026-07')).toEqual({
      startColumn: 30,
      span: 2,
      continuesBefore: false,
      continuesAfter: true,
    });
  });

  it('clips an interval that swallows the whole month', () => {
    expect(placeInterval(utc('2026-06-01'), utc('2026-08-31'), '2026-07')).toEqual({
      startColumn: 1,
      span: 31,
      continuesBefore: true,
      continuesAfter: true,
    });
  });

  it('returns null for an interval outside the month', () => {
    expect(placeInterval(utc('2026-05-01'), utc('2026-05-03'), '2026-07')).toBeNull();
  });
});

describe('buildMonthGridDates', () => {
  it('returns 42 Monday-first dates covering the month', () => {
    const dates = buildMonthGridDates('2026-07');

    expect(dates).toHaveLength(42);
    expect(dates[0]).toBe('2026-06-29');
    expect(dates).toContain('2026-07-01');
    expect(dates).toContain('2026-07-31');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
cd server && npx jest src/calendar/calendar-month.spec.ts
```

Expected: FAIL — `Cannot find module './calendar-month'`.

- [ ] **Step 3: Implement the helpers**

Create `server/src/calendar/calendar-month.ts`:

```typescript
import { BadRequestException } from '@nestjs/common';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_GRID_DAYS = 42;

export interface CalendarDay {
  date: string;
  dayOfMonth: number;
  weekday: string;
  isWeekend: boolean;
  isToday: boolean;
}

export interface IntervalPlacement {
  startColumn: number;
  span: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
}

export function parseMonth(month: string): { year: number; monthIndex: number } {
  const match = MONTH_PATTERN.exec(month ?? '');
  if (!match) {
    throw new BadRequestException('month must be formatted as YYYY-MM');
  }
  return { year: Number(match[1]), monthIndex: Number(match[2]) - 1 };
}

export function monthRange(month: string): { start: Date; end: Date } {
  const { year, monthIndex } = parseMonth(month);
  return {
    start: new Date(Date.UTC(year, monthIndex, 1)),
    end: new Date(Date.UTC(year, monthIndex + 1, 0)),
  };
}

export function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildDays(month: string, today: Date): CalendarDay[] {
  const { start, end } = monthRange(month);
  const todayIso = formatUtcDate(today);
  const days: CalendarDay[] = [];

  for (let day = 1; day <= end.getUTCDate(); day += 1) {
    const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), day));
    const weekdayIndex = date.getUTCDay();
    days.push({
      date: formatUtcDate(date),
      dayOfMonth: day,
      weekday: WEEKDAY_LABELS[weekdayIndex],
      isWeekend: weekdayIndex === 0 || weekdayIndex === 6,
      isToday: formatUtcDate(date) === todayIso,
    });
  }

  return days;
}

export function placeInterval(
  startDate: Date,
  endDate: Date,
  month: string,
): IntervalPlacement | null {
  const { start, end } = monthRange(month);
  if (endDate.getTime() < start.getTime() || startDate.getTime() > end.getTime()) {
    return null;
  }

  const clippedStart = startDate.getTime() < start.getTime() ? start : startDate;
  const clippedEnd = endDate.getTime() > end.getTime() ? end : endDate;

  return {
    startColumn: clippedStart.getUTCDate(),
    span: Math.round((clippedEnd.getTime() - clippedStart.getTime()) / DAY_MS) + 1,
    continuesBefore: startDate.getTime() < start.getTime(),
    continuesAfter: endDate.getTime() > end.getTime(),
  };
}

export function buildMonthGridDates(month: string): string[] {
  const { start } = monthRange(month);
  const weekdayIndex = start.getUTCDay();
  const offsetToMonday = (weekdayIndex + 6) % 7;
  const gridStart = new Date(start.getTime() - offsetToMonday * DAY_MS);

  return Array.from({ length: MONTH_GRID_DAYS }, (_, index) =>
    formatUtcDate(new Date(gridStart.getTime() + index * DAY_MS)),
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
cd server && npx jest src/calendar/calendar-month.spec.ts
```

Expected: PASS, 15 tests.

- [ ] **Step 5: Commit**

```bash
git add server/src/calendar && git commit -m "feat(server): add calendar month geometry helpers"
```

---

### Task 3: Timeline DTOs and service

**Files:**
- Create: `server/src/calendar/dto/calendar-day.dto.ts`,
  `calendar-leave-bar.dto.ts`, `calendar-holiday-marker.dto.ts`, `calendar-row.dto.ts`,
  `calendar-timeline.dto.ts`, `calendar-timeline-query.dto.ts`
- Create: `server/src/calendar/calendar.service.ts`
- Test: `server/src/calendar/calendar.service.spec.ts`

**Interfaces:**
- Consumes: `parseMonth`, `monthRange`, `buildDays`, `placeInterval`, `formatUtcDate`
  from `./calendar-month`; `toEmployeeDto` from `../employees/employee.mapper`;
  `toLeaveTypeDto` from `../time-off/leave-type.mapper`.
- Produces: `CalendarService.timeline(query: CalendarTimelineQueryDto): Promise<CalendarTimelineDto>`.
  A row carries **two arrays**, `leaveBars` and `holidays`, rather than one union array —
  discriminated unions round-trip badly through Orval.

- [ ] **Step 1: Write the DTOs**

`server/src/calendar/dto/calendar-day.dto.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';

export class CalendarDayDto {
  @ApiProperty({ type: String })
  date!: string;

  @ApiProperty({ type: Number })
  dayOfMonth!: number;

  @ApiProperty({ type: String })
  weekday!: string;

  @ApiProperty({ type: Boolean })
  isWeekend!: boolean;

  @ApiProperty({ type: Boolean })
  isToday!: boolean;
}
```

`server/src/calendar/dto/calendar-leave-bar.dto.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { LeaveTypeDto } from '../../time-off/dto/leave-type.dto';

export class CalendarLeaveBarDto {
  @ApiProperty({ type: String })
  leaveRequestId!: string;

  @ApiProperty({ type: LeaveTypeDto })
  leaveType!: LeaveTypeDto;

  @ApiProperty({ enum: ['PENDING', 'APPROVED'] })
  status!: 'PENDING' | 'APPROVED';

  @ApiProperty({ type: Number })
  startColumn!: number;

  @ApiProperty({ type: Number })
  span!: number;

  @ApiProperty({ type: Boolean })
  continuesBefore!: boolean;

  @ApiProperty({ type: Boolean })
  continuesAfter!: boolean;
}
```

`server/src/calendar/dto/calendar-holiday-marker.dto.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';

export class CalendarHolidayMarkerDto {
  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String })
  date!: string;

  @ApiProperty({ type: Number })
  column!: number;
}
```

`server/src/calendar/dto/calendar-row.dto.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';
import { CalendarHolidayMarkerDto } from './calendar-holiday-marker.dto';
import { CalendarLeaveBarDto } from './calendar-leave-bar.dto';

export class CalendarRowDto {
  @ApiProperty({ type: EmployeeDto })
  employee!: EmployeeDto;

  @ApiProperty({ type: CalendarLeaveBarDto, isArray: true })
  leaveBars!: CalendarLeaveBarDto[];

  @ApiProperty({ type: CalendarHolidayMarkerDto, isArray: true })
  holidays!: CalendarHolidayMarkerDto[];
}
```

`server/src/calendar/dto/calendar-timeline.dto.ts`:

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { CalendarDayDto } from './calendar-day.dto';
import { CalendarRowDto } from './calendar-row.dto';

export class CalendarTimelineDto {
  @ApiProperty({ type: String })
  month!: string;

  @ApiProperty({ type: CalendarDayDto, isArray: true })
  days!: CalendarDayDto[];

  @ApiProperty({ type: CalendarRowDto, isArray: true })
  rows!: CalendarRowDto[];

  @ApiProperty({ type: Number })
  total!: number;

  @ApiProperty({ type: Number })
  page!: number;

  @ApiProperty({ type: Number })
  perPage!: number;
}
```

`server/src/calendar/dto/calendar-timeline-query.dto.ts`:

```typescript
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

const toArray = ({ value }: { value: unknown }): string[] => {
  if (Array.isArray(value)) {
    return value as string[];
  }
  if (typeof value === 'string' && value.length > 0) {
    return value.split(',');
  }
  return [];
};

const toBoolean = ({ value }: { value: unknown }): boolean | undefined =>
  value === undefined ? undefined : value === 'true' || value === true;

export class CalendarTimelineQueryDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  month?: string;

  @ApiPropertyOptional({ type: Number })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ type: Number })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  perPage?: number;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  employeeIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  positionIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  departmentIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  divisionIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  locationIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  teamIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  leaveTypeIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  statuses?: string[];

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  showEmptyRows?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  showPublicHolidays?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  showLeaveRequests?: boolean;
}
```

- [ ] **Step 2: Write the failing service tests**

Create `server/src/calendar/calendar.service.spec.ts`. Mock Prisma the same way
`time-off.service.spec.ts` does — a plain object of `jest.fn()`s handed to
`Test.createTestingModule`.

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { CalendarService } from './calendar.service';

const utc = (value: string) => new Date(`${value}T00:00:00.000Z`);

const paidLeave = {
  id: 'leave-type-paid',
  slug: 'paid-leave',
  name: 'Paid leave',
  icon: 'plane',
  color: 'teal',
  display: 'AVAILABLE',
  sortOrder: 1,
};

const sofia = {
  id: 'employee-sofia',
  fullName: 'Sofia Rossi',
  avatarUrl: null,
  position: { name: 'Project Manager' },
  locationId: 'location-kyiv',
};

const daniel = {
  id: 'employee-daniel',
  fullName: 'Daniel Weber',
  avatarUrl: null,
  position: { name: 'Backend Engineer' },
  locationId: 'location-kyiv',
};

describe('CalendarService', () => {
  let service: CalendarService;
  let prisma: {
    employee: Record<string, jest.Mock>;
    leaveRequest: Record<string, jest.Mock>;
    publicHoliday: Record<string, jest.Mock>;
  };

  beforeEach(async () => {
    prisma = {
      employee: { findMany: jest.fn().mockResolvedValue([sofia, daniel]), count: jest.fn().mockResolvedValue(2) },
      leaveRequest: { findMany: jest.fn().mockResolvedValue([]) },
      publicHoliday: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [CalendarService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(CalendarService);
  });

  it('returns one day entry per day of the requested month', async () => {
    const result = await service.timeline({ month: '2026-07' });

    expect(result.month).toBe('2026-07');
    expect(result.days).toHaveLength(31);
    expect(result.days[0].weekday).toBe('Wed');
  });

  it('renders a leave request as one bar with a server-computed span', async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([
      {
        id: 'request-1',
        employeeId: sofia.id,
        status: 'APPROVED',
        startDate: utc('2026-07-10'),
        endDate: utc('2026-07-12'),
        leaveType: paidLeave,
      },
    ]);

    const result = await service.timeline({ month: '2026-07' });
    const row = result.rows.find((entry) => entry.employee.id === sofia.id)!;

    expect(row.leaveBars).toHaveLength(1);
    expect(row.leaveBars[0]).toMatchObject({
      leaveRequestId: 'request-1',
      status: 'APPROVED',
      startColumn: 10,
      span: 3,
      continuesBefore: false,
      continuesAfter: false,
    });
  });

  it('clips a request that spans the month boundary on both sides', async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([
      {
        id: 'request-wide',
        employeeId: sofia.id,
        status: 'APPROVED',
        startDate: utc('2026-06-20'),
        endDate: utc('2026-08-05'),
        leaveType: paidLeave,
      },
    ]);

    const result = await service.timeline({ month: '2026-07' });
    const row = result.rows.find((entry) => entry.employee.id === sofia.id)!;

    expect(row.leaveBars[0]).toMatchObject({
      startColumn: 1,
      span: 31,
      continuesBefore: true,
      continuesAfter: true,
    });
  });

  it('places holidays in the row of every employee at that location', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'holiday-1',
        name: 'Constitution Day',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: 'location-kyiv',
      },
    ]);

    const result = await service.timeline({ month: '2026-07' });

    expect(result.rows).toHaveLength(2);
    for (const row of result.rows) {
      expect(row.holidays).toEqual([
        { name: 'Constitution Day', date: '2026-07-15', column: 15 },
      ]);
    }
  });

  it('gives an employee no holiday when the holiday belongs to another location', async () => {
    prisma.employee.findMany.mockResolvedValue([
      sofia,
      { ...daniel, locationId: 'location-warsaw' },
    ]);
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'holiday-1',
        name: 'Constitution Day',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: 'location-kyiv',
      },
    ]);

    const result = await service.timeline({ month: '2026-07' });

    expect(result.rows.find((row) => row.employee.id === daniel.id)!.holidays).toEqual([]);
  });

  it('omits holidays when showPublicHolidays is false', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      { id: 'h', name: 'X', date: utc('2026-07-15'), country: 'Ukraine', locationId: 'location-kyiv' },
    ]);

    const result = await service.timeline({ month: '2026-07', showPublicHolidays: false });

    expect(result.rows.every((row) => row.holidays.length === 0)).toBe(true);
    expect(prisma.publicHoliday.findMany).not.toHaveBeenCalled();
  });

  it('omits leave bars when showLeaveRequests is false', async () => {
    const result = await service.timeline({ month: '2026-07', showLeaveRequests: false });

    expect(result.rows.every((row) => row.leaveBars.length === 0)).toBe(true);
    expect(prisma.leaveRequest.findMany).not.toHaveBeenCalled();
  });

  it('drops rows with no markers unless showEmptyRows is set', async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([
      {
        id: 'request-1',
        employeeId: sofia.id,
        status: 'APPROVED',
        startDate: utc('2026-07-10'),
        endDate: utc('2026-07-10'),
        leaveType: paidLeave,
      },
    ]);

    const withoutEmpty = await service.timeline({ month: '2026-07' });
    expect(withoutEmpty.rows.map((row) => row.employee.id)).toEqual([sofia.id]);

    const withEmpty = await service.timeline({ month: '2026-07', showEmptyRows: true });
    expect(withEmpty.rows).toHaveLength(2);
  });

  it('defaults to the current month when none is given', async () => {
    const result = await service.timeline({});
    const now = new Date();
    const expected = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    expect(result.month).toBe(expected);
  });

  it('reports pagination and passes skip/take to prisma', async () => {
    prisma.employee.count.mockResolvedValue(83);

    const result = await service.timeline({ month: '2026-07', page: 2, showEmptyRows: true });

    expect(result).toMatchObject({ total: 83, page: 2, perPage: 50 });
    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 50, take: 50 }),
    );
  });

  it('passes every filter into the prisma where clause', async () => {
    await service.timeline({
      month: '2026-07',
      q: 'sofia',
      employeeIds: ['e1'],
      positionIds: ['p1'],
      departmentIds: ['d1'],
      divisionIds: ['v1'],
      locationIds: ['l1'],
      teamIds: ['t1'],
      showEmptyRows: true,
    });

    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: ['e1'] },
          positionId: { in: ['p1'] },
          departmentId: { in: ['d1'] },
          divisionId: { in: ['v1'] },
          locationId: { in: ['l1'] },
          teamId: { in: ['t1'] },
          fullName: { contains: 'sofia', mode: 'insensitive' },
        }),
      }),
    );
  });

  it('filters leave requests by type and status', async () => {
    await service.timeline({
      month: '2026-07',
      leaveTypeIds: ['leave-type-paid'],
      statuses: ['PENDING'],
      showEmptyRows: true,
    });

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          leaveTypeId: { in: ['leave-type-paid'] },
          status: { in: ['PENDING'] },
        }),
      }),
    );
  });

  it('excludes declined requests by default', async () => {
    await service.timeline({ month: '2026-07', showEmptyRows: true });

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: { in: ['PENDING', 'APPROVED'] } }),
      }),
    );
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

```bash
cd server && npx jest src/calendar/calendar.service.spec.ts
```

Expected: FAIL — `Cannot find module './calendar.service'`.

- [ ] **Step 4: Implement `CalendarService`**

Create `server/src/calendar/calendar.service.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { toEmployeeDto } from '../employees/employee.mapper';
import { PrismaService } from '../shared/database/prisma.service';
import { toLeaveTypeDto } from '../time-off/leave-type.mapper';
import { buildDays, formatUtcDate, monthRange, placeInterval } from './calendar-month';
import { CalendarHolidayMarkerDto } from './dto/calendar-holiday-marker.dto';
import { CalendarLeaveBarDto } from './dto/calendar-leave-bar.dto';
import { CalendarRowDto } from './dto/calendar-row.dto';
import { CalendarTimelineDto } from './dto/calendar-timeline.dto';
import { CalendarTimelineQueryDto } from './dto/calendar-timeline-query.dto';

const DEFAULT_PER_PAGE = 50;
const DEFAULT_STATUSES = ['PENDING', 'APPROVED'];

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async timeline(query: CalendarTimelineQueryDto): Promise<CalendarTimelineDto> {
    const month = query.month ?? this.currentMonth();
    const page = query.page ?? 1;
    const perPage = query.perPage ?? DEFAULT_PER_PAGE;
    const showPublicHolidays = query.showPublicHolidays ?? true;
    const showLeaveRequests = query.showLeaveRequests ?? true;
    const { start, end } = monthRange(month);

    const where = this.buildEmployeeWhere(query);
    const [employees, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        include: { position: true },
        orderBy: { fullName: 'asc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      this.prisma.employee.count({ where }),
    ]);

    const employeeIds = employees.map((employee) => employee.id);
    const leaveBarsByEmployee = showLeaveRequests
      ? await this.loadLeaveBars(employeeIds, month, start, end, query)
      : new Map<string, CalendarLeaveBarDto[]>();
    const holidaysByLocation = showPublicHolidays
      ? await this.loadHolidays(start, end)
      : new Map<string | null, CalendarHolidayMarkerDto[]>();

    const rows: CalendarRowDto[] = employees.map((employee) => ({
      employee: toEmployeeDto(employee),
      leaveBars: leaveBarsByEmployee.get(employee.id) ?? [],
      holidays: holidaysByLocation.get(employee.locationId) ?? [],
    }));

    return {
      month,
      days: buildDays(month, new Date()),
      rows: query.showEmptyRows
        ? rows
        : rows.filter((row) => row.leaveBars.length > 0 || row.holidays.length > 0),
      total,
      page,
      perPage,
    };
  }

  private buildEmployeeWhere(query: CalendarTimelineQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    const inClause = (values: string[] | undefined) =>
      values && values.length > 0 ? { in: values } : undefined;

    const filters: [string, string[] | undefined][] = [
      ['id', query.employeeIds],
      ['positionId', query.positionIds],
      ['departmentId', query.departmentIds],
      ['divisionId', query.divisionIds],
      ['locationId', query.locationIds],
      ['teamId', query.teamIds],
    ];

    for (const [key, values] of filters) {
      const clause = inClause(values);
      if (clause) {
        where[key] = clause;
      }
    }

    if (query.q) {
      where.fullName = { contains: query.q, mode: 'insensitive' };
    }

    return where;
  }

  private async loadLeaveBars(
    employeeIds: string[],
    month: string,
    start: Date,
    end: Date,
    query: CalendarTimelineQueryDto,
  ): Promise<Map<string, CalendarLeaveBarDto[]>> {
    const statuses =
      query.statuses && query.statuses.length > 0 ? query.statuses : DEFAULT_STATUSES;

    const requests = await this.prisma.leaveRequest.findMany({
      where: {
        employeeId: { in: employeeIds },
        status: { in: statuses },
        startDate: { lte: end },
        endDate: { gte: start },
        ...(query.leaveTypeIds && query.leaveTypeIds.length > 0
          ? { leaveTypeId: { in: query.leaveTypeIds } }
          : {}),
      },
      include: { leaveType: true },
      orderBy: { startDate: 'asc' },
    });

    const byEmployee = new Map<string, CalendarLeaveBarDto[]>();

    for (const request of requests) {
      const placement = placeInterval(request.startDate, request.endDate, month);
      if (!placement) {
        continue;
      }

      const bars = byEmployee.get(request.employeeId) ?? [];
      bars.push({
        leaveRequestId: request.id,
        leaveType: toLeaveTypeDto(request.leaveType),
        status: request.status as 'PENDING' | 'APPROVED',
        ...placement,
      });
      byEmployee.set(request.employeeId, bars);
    }

    return byEmployee;
  }

  private async loadHolidays(
    start: Date,
    end: Date,
  ): Promise<Map<string | null, CalendarHolidayMarkerDto[]>> {
    const holidays = await this.prisma.publicHoliday.findMany({
      where: { date: { gte: start, lte: end } },
      orderBy: { date: 'asc' },
    });

    const byLocation = new Map<string | null, CalendarHolidayMarkerDto[]>();

    for (const holiday of holidays) {
      const marker: CalendarHolidayMarkerDto = {
        name: holiday.name,
        date: formatUtcDate(holiday.date),
        column: holiday.date.getUTCDate(),
      };
      const markers = byLocation.get(holiday.locationId) ?? [];
      markers.push(marker);
      byLocation.set(holiday.locationId, markers);
    }

    return byLocation;
  }

  private currentMonth(): string {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  }
}
```

- [ ] **Step 5: Run the tests to verify they pass**

```bash
cd server && npx jest src/calendar
```

Expected: PASS, all geometry and service tests.

- [ ] **Step 6: Commit**

```bash
git add server/src/calendar && git commit -m "feat(server): add calendar timeline service"
```

---

### Task 4: Events, day-detail and My services

**Files:**
- Create: `server/src/calendar/calendar-events.service.ts`
- Create: `server/src/calendar/dto/calendar-event-counts.dto.ts`,
  `calendar-event-day.dto.ts`, `calendar-events-month.dto.ts`,
  `calendar-day-entry.dto.ts`, `calendar-anniversary.dto.ts`,
  `calendar-day-detail.dto.ts`
- Test: `server/src/calendar/calendar-events.service.spec.ts`

**Interfaces:**
- Consumes: `buildMonthGridDates`, `monthRange`, `formatUtcDate` from `./calendar-month`;
  `toEmployeeDto`; `CurrentEmployeeService.findCurrentOrThrow()` from `../me/current-employee.service`.
- Produces:
  - `CalendarEventsService.month(month: string | undefined, filter: CalendarEventFilter): Promise<CalendarEventsMonthDto>`
  - `CalendarEventsService.day(date: string): Promise<CalendarDayDetailDto>`
  - `CalendarEventsService.myMonth(month: string | undefined): Promise<CalendarEventsMonthDto>`
  - `CalendarEventFilter = { type?: 'birthdays' | 'anniversaries' | 'custom' | 'holidays'; teamIds?: string[]; positionIds?: string[]; departmentIds?: string[]; divisionIds?: string[]; locationIds?: string[] }`
  - `CalendarEventCountsDto = { birthdays: number; anniversaries: number; holidays: number; events: number }`
  - `CalendarEventDayDto = { date: string; isCurrentMonth: boolean; isToday: boolean; counts: CalendarEventCountsDto }`
  - `CalendarEventsMonthDto = { month: string; days: CalendarEventDayDto[] }` — always 42 days.
  - `CalendarDayEntryDto = { kind: 'HOLIDAY' | 'EVENT'; title: string; country: string | null; allDay: boolean }`
  - `CalendarAnniversaryDto = { employee: EmployeeDto; years: number }`
  - `CalendarDayDetailDto = { date: string; holidaysAndEvents: CalendarDayEntryDto[]; birthdays: EmployeeDto[]; anniversaries: CalendarAnniversaryDto[] }`

- [ ] **Step 1: Write the DTOs**

Follow the exact `@ApiProperty` style of Task 3. `CalendarEventCountsDto` has four
`@ApiProperty({ type: Number })` fields; `CalendarDayEntryDto` declares
`@ApiProperty({ enum: ['HOLIDAY', 'EVENT'] }) kind!: 'HOLIDAY' | 'EVENT'`,
`@ApiProperty({ type: String }) title!: string`,
`@ApiProperty({ type: String, nullable: true }) country!: string | null`, and
`@ApiProperty({ type: Boolean }) allDay!: boolean`.

- [ ] **Step 2: Write the failing tests**

Create `server/src/calendar/calendar-events.service.spec.ts`:

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { PrismaService } from '../shared/database/prisma.service';
import { CalendarEventsService } from './calendar-events.service';

const utc = (value: string) => new Date(`${value}T00:00:00.000Z`);

const sofia = {
  id: 'employee-sofia',
  fullName: 'Sofia Rossi',
  avatarUrl: null,
  position: { name: 'Project Manager' },
  birthDate: utc('1990-07-13'),
  hireDate: utc('2018-07-13'),
  locationId: 'location-kyiv',
};

describe('CalendarEventsService', () => {
  let service: CalendarEventsService;
  let prisma: {
    employee: Record<string, jest.Mock>;
    publicHoliday: Record<string, jest.Mock>;
    companyEvent: Record<string, jest.Mock>;
  };

  beforeEach(async () => {
    prisma = {
      employee: { findMany: jest.fn().mockResolvedValue([sofia]) },
      publicHoliday: { findMany: jest.fn().mockResolvedValue([]) },
      companyEvent: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarEventsService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: CurrentEmployeeService,
          useValue: { findCurrentOrThrow: jest.fn().mockResolvedValue(sofia) },
        },
      ],
    }).compile();

    service = module.get(CalendarEventsService);
  });

  it('returns a 42-day Monday-first grid flagging the current month', async () => {
    const result = await service.month('2026-07', {});

    expect(result.days).toHaveLength(42);
    expect(result.days[0].date).toBe('2026-06-29');
    expect(result.days[0].isCurrentMonth).toBe(false);
    expect(result.days[2].date).toBe('2026-07-01');
    expect(result.days[2].isCurrentMonth).toBe(true);
  });

  it('counts a birthday on its month-and-day regardless of birth year', async () => {
    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-13')!;

    expect(day.counts.birthdays).toBe(1);
  });

  it('counts an anniversary on the hire month-and-day', async () => {
    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-13')!;

    expect(day.counts.anniversaries).toBe(1);
  });

  it('does not count the hire year itself as an anniversary', async () => {
    prisma.employee.findMany.mockResolvedValue([
      { ...sofia, hireDate: utc('2026-07-13') },
    ]);

    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-13')!;

    expect(day.counts.anniversaries).toBe(0);
  });

  it('counts holidays and company events', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      { id: 'h', name: 'Constitution Day', date: utc('2026-07-15'), country: 'Ukraine', locationId: null },
    ]);
    prisma.companyEvent.findMany.mockResolvedValue([
      { id: 'e', title: 'All-hands', date: utc('2026-07-15') },
    ]);

    const result = await service.month('2026-07', {});
    const day = result.days.find((entry) => entry.date === '2026-07-15')!;

    expect(day.counts).toMatchObject({ holidays: 1, events: 1 });
  });

  it('zeroes the other counts when a single type is selected', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      { id: 'h', name: 'Constitution Day', date: utc('2026-07-15'), country: 'Ukraine', locationId: null },
    ]);

    const result = await service.month('2026-07', { type: 'holidays' });
    const birthday = result.days.find((entry) => entry.date === '2026-07-13')!;
    const holiday = result.days.find((entry) => entry.date === '2026-07-15')!;

    expect(birthday.counts.birthdays).toBe(0);
    expect(holiday.counts.holidays).toBe(1);
  });

  it('groups a day into holiday, birthday and anniversary sections', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      { id: 'h', name: 'Constitution Day', date: utc('2026-07-13'), country: 'Ukraine', locationId: null },
    ]);

    const result = await service.day('2026-07-13');

    expect(result.holidaysAndEvents).toEqual([
      { kind: 'HOLIDAY', title: 'Constitution Day', country: 'Ukraine', allDay: true },
    ]);
    expect(result.birthdays.map((employee) => employee.id)).toEqual([sofia.id]);
    expect(result.anniversaries).toEqual([
      { employee: expect.objectContaining({ id: sofia.id }), years: 8 },
    ]);
  });

  it('scopes the My view to the current employee', async () => {
    await service.myMonth('2026-07');

    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: sofia.id }) }),
    );
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

```bash
cd server && npx jest src/calendar/calendar-events.service.spec.ts
```

Expected: FAIL — `Cannot find module './calendar-events.service'`.

- [ ] **Step 4: Implement `CalendarEventsService`**

The service loads employees (filtered by the org filters), holidays and company events for
the 42-day grid window, then buckets them by ISO date. Birthdays and anniversaries match
on `MM-DD`, so it compares `formatUtcDate(date).slice(5)` against the employee's
`birthDate` / `hireDate` month-day. Anniversary years are
`gridYear - hireDate.getUTCFullYear()`, and an entry is dropped when that is `0`. When
`filter.type` is set, only that bucket is populated; the others stay `0` and the day
detail omits their sections. `myMonth` calls `findCurrentOrThrow()` and passes
`{ id: employee.id }` as the employee `where`, with no org filters.

- [ ] **Step 5: Run the tests to verify they pass**

```bash
cd server && npx jest src/calendar
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add server/src/calendar && git commit -m "feat(server): add calendar events, day detail and my-month services"
```

---

### Task 5: Filters service, iCal feed, controller and module

**Files:**
- Create: `server/src/calendar/calendar-filters.service.ts`,
  `server/src/calendar/calendar-ical.service.ts`,
  `server/src/calendar/calendar.controller.ts`, `server/src/calendar/calendar.module.ts`
- Create: `server/src/calendar/dto/calendar-filter-option.dto.ts`,
  `calendar-department-option.dto.ts`, `calendar-filters.dto.ts`
- Modify: `server/src/app.module.ts`
- Test: `server/src/calendar/calendar-filters.service.spec.ts`

**Interfaces:**
- Consumes: everything from Tasks 3 and 4.
- Produces: the HTTP surface —
  `GET /calendar/timeline`, `GET /calendar/events`, `GET /calendar/events/day`,
  `GET /calendar/my`, `GET /calendar/filters`, `GET /calendar/ical`.
  `CalendarFiltersService.options(): Promise<CalendarFiltersDto>`.
  `CalendarIcalService.feed(filter): Promise<string>`.

- [ ] **Step 1: Write the failing filters test**

Create `server/src/calendar/calendar-filters.service.spec.ts` asserting that `options()`
returns `{ value, label }` lists ordered by `sortOrder` then `name`, that departments carry
`parentId`, and that `statuses` is exactly
`[{ value: 'PENDING', label: 'Pending' }, { value: 'APPROVED', label: 'Approved' }]`.

```typescript
it('returns statuses matching the source system', async () => {
  const result = await service.options();

  expect(result.statuses).toEqual([
    { value: 'PENDING', label: 'Pending' },
    { value: 'APPROVED', label: 'Approved' },
  ]);
});

it('carries the department hierarchy', async () => {
  prisma.department.findMany.mockResolvedValue([
    { id: 'd1', name: 'Engineering', parentId: null, sortOrder: 0 },
    { id: 'd2', name: 'Backend', parentId: 'd1', sortOrder: 1 },
  ]);

  const result = await service.options();

  expect(result.departments).toEqual([
    { value: 'd1', label: 'Engineering', parentId: null },
    { value: 'd2', label: 'Backend', parentId: 'd1' },
  ]);
});
```

- [ ] **Step 2: Run it to verify it fails**

```bash
cd server && npx jest src/calendar/calendar-filters.service.spec.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement the filters service**

`options()` runs six `findMany` calls in one `Promise.all`, each
`orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]`, maps rows to `{ value: id, label: name }`
(departments additionally carry `parentId`), reads leave types via
`orderBy: { sortOrder: 'asc' }`, and returns the constant `statuses` array. People come
from `employee.findMany({ orderBy: { fullName: 'asc' } })` mapped to
`{ value: id, label: fullName }`.

- [ ] **Step 4: Implement the iCal service**

`feed()` reuses `CalendarEventsService` to collect the entries for a twelve-month window
around today and emits RFC 5545 text: `BEGIN:VCALENDAR`, `VERSION:2.0`,
`PRODID:-//Globalcloud//Calendar//EN`, then one `VEVENT` per entry with `UID`, `DTSTART;VALUE=DATE`,
`DTEND;VALUE=DATE` (the following day, since all-day events are half-open), and `SUMMARY`.
Lines are joined with CRLF.

- [ ] **Step 5: Write the controller**

Create `server/src/calendar/calendar.controller.ts`:

```typescript
import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CalendarEventsService } from './calendar-events.service';
import { CalendarFiltersService } from './calendar-filters.service';
import { CalendarIcalService } from './calendar-ical.service';
import { CalendarService } from './calendar.service';
import { CalendarDayDetailDto } from './dto/calendar-day-detail.dto';
import { CalendarEventsMonthDto } from './dto/calendar-events-month.dto';
import { CalendarFiltersDto } from './dto/calendar-filters.dto';
import { CalendarTimelineDto } from './dto/calendar-timeline.dto';
import { CalendarTimelineQueryDto } from './dto/calendar-timeline-query.dto';

@ApiTags('calendar')
@Controller('calendar')
export class CalendarController {
  constructor(
    private readonly calendarService: CalendarService,
    private readonly eventsService: CalendarEventsService,
    private readonly filtersService: CalendarFiltersService,
    private readonly icalService: CalendarIcalService,
  ) {}

  @Get('timeline')
  @ApiOkResponse({ type: CalendarTimelineDto })
  timeline(@Query() query: CalendarTimelineQueryDto) {
    return this.calendarService.timeline(query);
  }

  @Get('events')
  @ApiQuery({ name: 'month', type: String, required: false })
  @ApiQuery({ name: 'type', type: String, required: false })
  @ApiOkResponse({ type: CalendarEventsMonthDto })
  events(@Query('month') month?: string, @Query('type') type?: string) {
    return this.eventsService.month(month, { type: type as never });
  }

  @Get('events/day')
  @ApiQuery({ name: 'date', type: String, required: true })
  @ApiOkResponse({ type: CalendarDayDetailDto })
  day(@Query('date') date: string) {
    return this.eventsService.day(date);
  }

  @Get('my')
  @ApiQuery({ name: 'month', type: String, required: false })
  @ApiOkResponse({ type: CalendarEventsMonthDto })
  my(@Query('month') month?: string) {
    return this.eventsService.myMonth(month);
  }

  @Get('filters')
  @ApiOkResponse({ type: CalendarFiltersDto })
  filters() {
    return this.filtersService.options();
  }

  @Get('ical')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @ApiOkResponse({ type: String })
  ical(@Query('type') type?: string) {
    return this.icalService.feed({ type: type as never });
  }
}
```

`events` also accepts the five org-filter query params; declare each with `@ApiQuery` and
pass them through in the filter object, matching `CalendarEventFilter`.

- [ ] **Step 6: Wire the module**

Create `server/src/calendar/calendar.module.ts` exporting a `@Module` with the four
services as providers and `CalendarController` as the controller, importing `MeModule`
for `CurrentEmployeeService`. Add `CalendarModule` to `app.module.ts`'s `imports`.

- [ ] **Step 7: Run the server suite and boot check**

```bash
cd server && npm test && npm run build
```

Expected: PASS and a clean build.

- [ ] **Step 8: Regenerate the API client**

```bash
cd server && npm run export:openapi
```

```bash
cd client && npm run generate:api
```

Expected: new files under `client/src/api/calendar/` and new models under
`client/src/api/model/`.

- [ ] **Step 9: Commit**

```bash
git add server client/src/api swagger && git commit -m "feat(server): expose the calendar API and regenerate the client"
```

---

### Task 6: Client foundations — tokens, state helpers, UI primitives

**Files:**
- Modify: `client/app/globals.css`, `client/src/shared/leave-type-visuals.ts`
- Create: `client/src/shared/calendar-state.ts`,
  `client/src/components/ui/switch.tsx`, `client/src/components/ui/side-panel.tsx`

**Interfaces:**
- Produces:
  - CSS tokens `--color-holiday`, `--color-holiday-icon`, `--color-today`,
    `--color-event`, usable as `bg-holiday`, `text-holiday-icon`, `bg-today`, `bg-event`.
  - `getLeaveTypeToneVariable(color: string): string` returning e.g. `var(--tone-teal)`.
  - `useCalendarQueryState()` returning
    `{ month, setMonth, resetMonth, filters, toggleFilter, clearFilters, settings, toggleSetting, search, setSearch, page, setPage }`,
    all persisted in the URL query string via `next/navigation`'s `useRouter` +
    `useSearchParams`.
  - `<Switch checked onCheckedChange label />` and
    `<SidePanel open onClose title>{children}</SidePanel>`.

- [ ] **Step 1: Add the tokens**

In `client/app/globals.css`, inside `:root`:

```css
  --holiday: rgba(82, 226, 140, 0.25);
  --holiday-icon: #2bd060;
  --today: #498bf7;
  --event: #f8eed9;
```

inside `@theme inline`:

```css
  --color-holiday: var(--holiday);
  --color-holiday-icon: var(--holiday-icon);
  --color-today: var(--today);
  --color-event: var(--event);
```

and inside `:root[data-theme='dark']`:

```css
  --holiday: rgba(82, 226, 140, 0.18);
  --holiday-icon: #3ddc7a;
  --today: #4a78f0;
  --event: rgba(248, 238, 217, 0.14);
```

- [ ] **Step 2: Add the tone-variable helper**

Append to `client/src/shared/leave-type-visuals.ts`:

```typescript
const TONE_VARIABLES: Record<string, string> = {
  yellow: 'var(--tone-yellow)',
  teal: 'var(--tone-teal)',
  orange: 'var(--tone-orange)',
  red: 'var(--tone-red)',
  blue: 'var(--tone-blue)',
  slate: 'var(--tone-slate)',
};

export function getLeaveTypeToneVariable(color: string): string {
  return TONE_VARIABLES[color] ?? TONE_VARIABLES.slate;
}
```

- [ ] **Step 3: Write the URL-state hook**

`client/src/shared/calendar-state.ts` exposes `useCalendarQueryState`. It reads
`useSearchParams()`, exposes typed getters, and writes with
`router.replace(\`${pathname}?${params}\`, { scroll: false })`. Filters serialise as
comma-joined ids per key (`positionIds=a,b`), settings as `showEmptyRows=true`.
`month` defaults to the current month formatted `YYYY-MM`; `resetMonth` deletes the param.
Changing any filter, setting or search resets `page` to 1.

- [ ] **Step 4: Write the primitives**

`switch.tsx` renders a `button` with `role="switch"` and `aria-checked`, a 36×20 track
(`bg-primary` when on, `bg-border` when off) and a translating 16px thumb.
`side-panel.tsx` renders a fixed right-hand panel `w-full sm:w-[420px]` over a
`bg-black/20` backdrop, with a header (`title` + close button) and a scrollable body; it
closes on backdrop click and `Escape`, and traps focus.

- [ ] **Step 5: Verify the client compiles**

```bash
cd client && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add client && git commit -m "feat(client): add calendar tokens, url state and ui primitives"
```

---

### Task 7: Client — page header and the three routes

**Files:**
- Create: `client/src/components/calendar/calendar-page-header.tsx`,
  `client/src/components/calendar/calendar-month-nav.tsx`
- Modify: `client/app/[locale]/calendar/page.tsx`
- Create: `client/app/[locale]/calendar/events/page.tsx`,
  `client/app/[locale]/calendar/my/page.tsx`
- Modify: `client/messages/en.json`, `client/messages/uk.json`

**Interfaces:**
- Consumes: `useCalendarQueryState`.
- Produces: `<CalendarPageHeader scope="company" | "my" tab="timeline" | "calendar" action={ReactNode} />`
  and `<CalendarMonthNav month onChange onReset variant="stepper" | "buttons" />`.

- [ ] **Step 1: Add the message keys**

Add a `Calendar` namespace to `client/messages/en.json`:

```json
  "Calendar": {
    "title": "Calendar",
    "scopeCompany": "Company",
    "scopeMy": "My",
    "tabTimeline": "Timeline",
    "tabCalendar": "Calendar",
    "requestTimeOff": "Request time off",
    "share": "Share",
    "currentMonth": "Current month",
    "previousMonth": "Previous month",
    "nextMonth": "Next month",
    "resetMonth": "Reset to current month",
    "addFilter": "Add filter",
    "filters": "Filters",
    "searchPlaceholder": "Search...",
    "viewSettings": "View settings",
    "showEmptyRows": "Show empty rows",
    "showPublicHolidays": "Show public holidays",
    "showLeaveRequests": "Show leave requests",
    "displaying": "Displaying {from} - {to} of {total} in total",
    "filterPeople": "People",
    "filterPosition": "Position",
    "filterDepartment": "Department",
    "filterDivision": "Division",
    "filterLocation": "Location",
    "filterTeam": "Team",
    "filterLeaveType": "Leave type",
    "filterStatus": "Status",
    "statusPending": "Pending",
    "statusApproved": "Approved",
    "typeAll": "All types",
    "typeBirthdays": "Birthdays",
    "typeAnniversaries": "Anniversaries",
    "typeEvents": "Events",
    "typeHolidays": "Public holidays",
    "sectionHolidaysEvents": "Holidays & Events",
    "sectionBirthdays": "Birthdays",
    "sectionAnniversaries": "Anniversaries",
    "allDay": "All day",
    "years": "{count} years",
    "mine": "Mine",
    "shareTitle": "Share calendar",
    "shareNote": "Shared calendar will show all selected events in your calendar as per filters applied.",
    "shareIcalLabel": "Google calendar iCal URL",
    "shareCopy": "Copy",
    "shareApple": "Apple devices",
    "shareAndroid": "Android devices",
    "shareSubscribe": "Subscribe to calendar",
    "noResults": "No results found",
    "empty": "Nothing scheduled this month."
  },
```

Add the same keys to `client/messages/uk.json` with Ukrainian values, matching the
existing file's tone.

- [ ] **Step 2: Write the page header**

`calendar-page-header.tsx` renders a sticky header band
(`border-b border-border bg-header px-5 py-3`) containing:
the title (`text-xl font-semibold text-ink`); the Company/My segmented control — a
`rounded bg-field p-0.5 border border-border` wrapper with two `Link`s, the active one
`rounded-md bg-surface text-ink shadow-card border border-border`, the inactive
`text-muted`, each `min-w-24 py-1 text-center text-xs`; and, for `scope="company"`, the
tab row: `flex h-9 items-center border-b border-border`, each tab
`px-[9px] pt-1 pb-2 border-b-[3px] font-medium`, active `text-ink border-b-primary`,
inactive `text-muted border-b-transparent`. The `action` node is right-aligned.

- [ ] **Step 3: Rewrite the timeline route**

`client/app/[locale]/calendar/page.tsx` becomes a client component that composes
`CalendarPageHeader` (scope `company`, tab `timeline`, action = the existing
`Request time off` trigger), `TimelineToolbar`, `PaginationBar` and `TimelineGrid`, and
fetches with `useCalendarControllerTimeline(params)` from `@/api/calendar/calendar`.

Until Tasks 8 and 9 land, render the toolbar and grid as `null` placeholders so the route
compiles.

- [ ] **Step 4: Add the two new routes**

`events/page.tsx` composes the header (scope `company`, tab `calendar`, action = the
Share button) with `MonthGrid`; `my/page.tsx` composes the header (scope `my`, action =
Share) with `MonthGrid` fed by `useCalendarControllerMy`.

- [ ] **Step 5: Verify all three routes render**

```bash
cd client && npm run build
```

Expected: build succeeds and lists `/[locale]/calendar`, `/[locale]/calendar/events`,
`/[locale]/calendar/my`.

- [ ] **Step 6: Commit**

```bash
git add client && git commit -m "feat(client): add calendar routes and shared page header"
```

---

### Task 8: Client — timeline grid and markers

**Files:**
- Create: `client/src/components/calendar/timeline-grid.tsx`,
  `timeline-leave-bar.tsx`, `timeline-holiday-marker.tsx`
- Modify: `client/app/[locale]/calendar/page.tsx`

**Interfaces:**
- Consumes: `CalendarTimelineDto`, `CalendarRowDto`, `CalendarLeaveBarDto`,
  `CalendarHolidayMarkerDto` from `@/api/model`; `getLeaveTypeIcon`,
  `getLeaveTypeToneVariable`.
- Produces: `<TimelineGrid days rows isLoading />`.

- [ ] **Step 1: Build the grid**

`timeline-grid.tsx` renders a `table` with `table-fixed` inside an `overflow-x-auto`
wrapper, `data-testid="calendar-timeline"`.

- Header: an empty sticky `th` of `w-[190px]`, then one `th` per day, each
  `w-[29px] text-center`, containing the day number
  (`text-xs font-semibold`, `text-muted` when `isWeekend`) above the weekday
  (`text-[8px] text-muted`). When `isToday`, wrap both in
  `rounded bg-today px-1 text-white`.
- Body: one `tr` per row, each cell `h-12 relative`, `bg-field` when the day is a weekend,
  and every cell carrying `shadow-[inset_-1px_-1px_0_var(--color-border)]` for the grid
  lines.
- The first cell of each row is a sticky `th`
  (`sticky left-0 z-10 w-[190px] bg-surface`) with a 30px `Avatar`, the name
  (`truncate font-medium text-ink`) and the job title
  (`truncate text-xs text-muted`).
- Markers are absolutely positioned inside their starting cell, which is `relative`.

- [ ] **Step 2: Build the leave bar**

`timeline-leave-bar.tsx` receives `bar: CalendarLeaveBarDto` and renders:

```tsx
const tone = getLeaveTypeToneVariable(bar.leaveType.color);
const Icon = getLeaveTypeIcon(bar.leaveType.icon);
const isApproved = bar.status === 'APPROVED';

return (
  <div
    className="absolute left-0.5 top-[13px] z-[2] flex items-center gap-1 overflow-hidden rounded-sm px-1"
    style={{
      width: `calc(${bar.span} * 100% - 5px)`,
      backgroundColor: isApproved ? `color-mix(in srgb, ${tone} 19%, transparent)` : 'var(--color-surface)',
      border: `1px solid ${isApproved ? `color-mix(in srgb, ${tone} 19%, transparent)` : tone}`,
    }}
    title={`${bar.leaveType.name} - ${isApproved ? 'Approved' : 'Pending'}`}
    data-testid="calendar-leave-bar"
  >
    <Icon size={12} style={{ color: tone, opacity: isApproved ? 1 : 0.4 }} />
    {bar.span > 1 ? (
      <span className="truncate text-xs font-medium" style={{ color: tone }}>
        {bar.leaveType.name}
      </span>
    ) : null}
  </div>
);
```

- [ ] **Step 3: Build the holiday marker**

```tsx
<div
  className="absolute inset-0.5 z-[1] flex items-start rounded-md bg-holiday px-1"
  title={holiday.name}
  data-testid="calendar-holiday"
>
  <Star size={10} className="fill-holiday-icon text-holiday-icon" />
</div>
```

- [ ] **Step 4: Wire the grid into the route and check both themes**

Run the app (Task 12 covers the shared session) and confirm the grid renders in light and
dark mode with a screenshot of each.

- [ ] **Step 5: Commit**

```bash
git add client && git commit -m "feat(client): render the calendar timeline grid"
```

---

### Task 9: Client — toolbar, filters, view settings, pagination

**Files:**
- Create: `client/src/components/calendar/timeline-toolbar.tsx`,
  `calendar-filter-dropdown.tsx`, `view-settings-menu.tsx`, `pagination-bar.tsx`
- Modify: `client/app/[locale]/calendar/page.tsx`

**Interfaces:**
- Consumes: `useCalendarControllerFilters` from `@/api/calendar/calendar`;
  `useCalendarQueryState`; `Switch`; `Popover` from `@/components/ui/popover`;
  `SearchInput` from `@/components/ui/search-input`.
- Produces: `<TimelineToolbar />` (self-contained, reads and writes URL state) and
  `<PaginationBar total page perPage onPageChange />`.

- [ ] **Step 1: Build the filter dropdown**

Eight groups keyed to the DTO fields, each opening a submenu of checkboxes. A search field
at the top filters across all groups, showing `Group → Option` rows exactly as the source
does. Department options indent by their `parentId` depth. The trigger is a dashed-border
chip reading `Add filter`; once anything is applied it reads `Filters` with a count badge
and loses the dashed border.

- [ ] **Step 2: Build the view-settings menu**

A chip (`bg-field text-xs rounded-md px-2 py-1`) showing `View settings` plus a count badge
of enabled settings, opening a `Popover` with three `Switch` rows: Show empty rows
(default off), Show public holidays (default on), Show leave requests (default on).

- [ ] **Step 3: Build the pagination bar**

Left: `t('displaying', { from, to, total })` in `text-xs text-muted`, with `from`/`to`
clamped to `total`. Right: previous chevron, numbered page links (active `font-bold`),
next chevron. Chevrons are `text-border` and inert at the ends.

- [ ] **Step 4: Assemble the toolbar**

`rounded-card border border-border bg-surface shadow-card`, a single row of
`px-3 py-2`: month stepper (`‹` / label / `›` as one segmented button group), reset
button, filter dropdown, then right-aligned search input and view-settings chip.

- [ ] **Step 5: Verify behaviour in the browser**

Confirm: stepping the month refetches; a filter narrows the rows and the chip shows a
count; toggling Show public holidays removes the stars; page 2 loads. Screenshot light and
dark.

- [ ] **Step 6: Commit**

```bash
git add client && git commit -m "feat(client): add calendar timeline toolbar, filters and pagination"
```

---

### Task 10: Client — month grid, day chips and day panel

**Files:**
- Create: `client/src/components/calendar/month-grid.tsx`,
  `month-day-chips.tsx`, `day-detail-panel.tsx`
- Modify: `client/app/[locale]/calendar/events/page.tsx`,
  `client/app/[locale]/calendar/my/page.tsx`

**Interfaces:**
- Consumes: `CalendarEventsMonthDto`, `CalendarEventDayDto`, `CalendarDayDetailDto`;
  `useCalendarControllerDay`; `SidePanel`.
- Produces: `<MonthGrid days onSelectDay />`, `<MonthDayChips counts />`,
  `<DayDetailPanel date onClose />`.

- [ ] **Step 1: Build the month grid**

A `table` with a header row of `Mon`…`Sun` (`text-center font-semibold`, `h-[35px]`) and
six body rows of seven `td`s, each `h-[110px] align-top p-2`. Days where
`isCurrentMonth` is false render empty with no background; the rest get `bg-surface`,
a clickable full-cell button, the date label top-left
(`text-xs font-medium`, formatted `1 Jul`), and the chips row at the bottom. When
`isToday`, the label sits inside `rounded bg-primary px-1.5 text-ink`.

- [ ] **Step 2: Build the chips**

One chip per non-zero count: `rounded bg-field p-1 inline-flex items-center gap-1` with the
count (`text-xs font-medium`) and a `text-primary` icon —
`Cake` for birthdays, `Briefcase` for anniversaries, `CalendarDays` for holidays,
`Sparkles` for events.

- [ ] **Step 3: Build the day panel**

A `SidePanel` titled with the long date (`Jul 13, 2026`), containing up to three sections,
each `border-b p-4` with an `h5`-scale heading plus a count badge:
`Holidays & Events` (rows on `bg-holiday` — or `bg-event` for `kind === 'EVENT'` — with the
star, the title, and a muted line of country on the left and `All day` on the right),
`Birthdays` (avatar, name, job title) and `Anniversaries` (the same row with
`t('years', { count })` right-aligned). Empty sections are omitted entirely.

- [ ] **Step 4: Wire into both routes and check both themes**

Screenshot light and dark for `/calendar/events` and `/calendar/my`, with the panel open.

- [ ] **Step 5: Commit**

```bash
git add client && git commit -m "feat(client): add the calendar month grid and day detail panel"
```

---

### Task 11: Client — events filter drawer and share dialog

**Files:**
- Create: `client/src/components/calendar/events-filter-drawer.tsx`,
  `share-calendar-dialog.tsx`
- Modify: `client/app/[locale]/calendar/events/page.tsx`,
  `client/app/[locale]/calendar/my/page.tsx`

**Interfaces:**
- Consumes: `SidePanel`, `Dialog` from `@/components/ui/dialog`, `Select` from
  `@/components/ui/select`, `useCalendarControllerFilters`.
- Produces: `<EventsFilterDrawer />`, `<ShareCalendarDialog />`.

- [ ] **Step 1: Build the drawer**

A `SidePanel` titled `Filters` holding a type `Select`
(All types / Birthdays / Anniversaries / Events / Public holidays) and multi-selects for
Team, Position, Department, Division, Location. The trigger is an outlined
`Filter` button showing an applied count when non-zero.

- [ ] **Step 2: Build the share dialog**

Title `Share calendar`. Body: an amber note
(`rounded-md border border-primary bg-primary-soft p-3 text-sm`), a read-only input holding
`${NEXT_PUBLIC_API_URL}/calendar/ical` with the current filters appended and a copy button
that writes to `navigator.clipboard`, then `Apple devices` and `Android devices` labels
each above a `Subscribe to calendar` button linking to the same URL with the `webcal://`
scheme.

- [ ] **Step 3: Verify and screenshot both themes**

- [ ] **Step 4: Commit**

```bash
git add client && git commit -m "feat(client): add the calendar events filter drawer and share dialog"
```

---

### Task 12: End-to-end tests and full verification

**Files:**
- Create: `e2e/tests/calendar.spec.ts`

- [ ] **Step 1: Write the e2e spec**

```typescript
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.goto('/calendar');
});

test('renders the timeline with the people column and day headers', async ({ page }) => {
  const timeline = page.getByTestId('calendar-timeline');
  await expect(timeline).toBeVisible();
  await expect(timeline.getByText('Sofia Rossi')).toBeVisible();
});

test('shows a leave bar for the seeded approved request', async ({ page }) => {
  await expect(page.getByTestId('calendar-leave-bar').first()).toBeVisible();
});

test('stepping to the next month changes the month label', async ({ page }) => {
  const label = page.getByTestId('calendar-month-label');
  const before = await label.textContent();

  await page.getByRole('button', { name: 'Next month' }).click();

  await expect(label).not.toHaveText(before ?? '');
});

test('turning off public holidays removes the holiday markers', async ({ page }) => {
  await page.getByRole('button', { name: /View settings/ }).click();
  await page.getByRole('switch', { name: 'Show public holidays' }).click();

  await expect(page.getByTestId('calendar-holiday')).toHaveCount(0);
});

test('the calendar tab shows a month grid and a day opens the detail panel', async ({ page }) => {
  await page.getByRole('link', { name: 'Calendar', exact: true }).click();

  const grid = page.getByTestId('calendar-month-grid');
  await expect(grid).toBeVisible();

  await grid.getByTestId('calendar-month-day').filter({ hasText: /\d/ }).first().click();
  await expect(page.getByTestId('calendar-day-panel')).toBeVisible();
});

test('the my view renders a month grid without the timeline tabs', async ({ page }) => {
  await page.getByRole('link', { name: 'My', exact: true }).click();

  await expect(page.getByTestId('calendar-month-grid')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Timeline' })).toHaveCount(0);
});
```

- [ ] **Step 2: Run the suite against the built stack**

```bash
make app-restart && make app-e2e
```

Expected: all calendar tests pass, and the existing home/items suites stay green.

- [ ] **Step 3: Run every gate the pre-push hook runs**

```bash
cd server && npm run lint:check && npm run audit && npm test && npm run build
```

```bash
cd client && npm run lint && npm run audit && npm run build
```

Expected: all pass.

- [ ] **Step 4: Commit**

```bash
git add e2e && git commit -m "test(e2e): cover the calendar page"
```

---

## Verification checklist

Before the work is called done:

- [ ] `make app-e2e` green, including the pre-existing suites
- [ ] `npm test` green in `server`, including `test:migration`
- [ ] Lint, audit and build green in both `server` and `client`
- [ ] Screenshots captured in **light and dark** mode for `/calendar`,
      `/calendar/events` (with the day panel open) and `/calendar/my`
- [ ] `qa-verifier` returns PASS
