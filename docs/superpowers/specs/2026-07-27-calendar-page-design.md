# Calendar page — migration design

Source of truth: PeopleForce at `gct.peopleforce.io`, extracted 2026-07-27 (live DOM,
computed styles, and network payloads). This document records both the observed
behaviour of the original and the design of our replacement.

## 1. What the original page is

One nav entry, "Calendar", covering three sub-views selected by two controls in the page
header:

- A segmented control **Company | My** next to the page title.
- Under it, for Company only, tabs **Timeline | Calendar**.

| Sub-view | Original URL | Purpose |
| --- | --- | --- |
| Company → Timeline | `/company/calendars` | Employee × day-of-month grid of leave and public holidays |
| Company → Calendar | `/company/calendars/events` | Month grid of birthdays, anniversaries, holidays, events |
| My | `/my/calendars` | Same month grid, scoped to the signed-in employee |

### 1.1 Company → Timeline

Toolbar, left to right: month stepper (`‹` `Jul, 2026` `›`, the label is a disabled
button), a reset-to-current-month button, an `Add filter` dashed-border chip, a right
aligned search input, and a `View settings` chip carrying a count badge. The primary
`Request time off` button sits in the tab row on the right.

Above the grid: `Displaying 1 - 50 of 83 in total` on the left, pagination on the right.
Page size is 50.

The grid is a fixed-layout table:

- First column sticky, 190px wide: 30px round avatar, full name (medium weight, links to
  the person), job title beneath in muted 12px.
- One column per day of the month, ~29px wide, rows 48px tall.
- Cell separators are `inset -1px -1px rgb(222,226,230)` box-shadows rather than borders.
- Day header: day number in 12px semibold over the weekday abbreviation in 8px muted.
  Weekend day numbers are dimmed; weekend body cells get a light grey fill.
- Today's header cell renders the number and weekday inside a `#498BF7` rounded 4px
  badge, and the whole column is outlined down the grid.

Two kinds of marker are drawn inside the day cells:

**Public holiday** — a rounded 6px block inset 2px on all sides, filled
`rgba(82, 226, 140, 0.25)`, containing a 10px `#2BD060` star. Tooltip is the holiday name.
Holidays are per employee (they follow the employee's location), so two rows in the same
column can disagree.

**Leave request** — absolutely positioned at `top: 13px`, `left: 2px`, width
`calc(<days> * 100% - 5px)`, so a multi-day request renders as one bar spanning its days
and is clipped to the visible month.

- Approved: fill and 1px border both at ~19% alpha of the leave type's colour
  (the original literally appends `30` to the hex), icon at full colour.
- Pending: white fill, 1px solid border at full colour, icon at `opacity: 0.4`.
- The leave-type name is rendered inside the bar only when it spans more than one day;
  single-day bars are icon-only. Text truncates.
- Tooltip is `<Leave type> - <Approved|Pending>`.

Observed leave types and their colours/icons:

| Leave type | Colour | Icon |
| --- | --- | --- |
| Paid leave | `#23ded0` | plane |
| Sick leave | `#f40000` | briefcase-medical |
| The absence and working off on another day | `#0036b6` | shoe-prints |
| Unpaid leave, Business trip, Maternity leave, Отгул с отработкой | — | not observed in July 2026 |

`Add filter` opens a dropdown with a search field and eight groups: People, Position,
Department, Division, Location, Team, Leave type, Status. All are multi-select; Department
is hierarchical (options carry `parentId` and `hasChildren`); People is a remote
(server-searched) select. Status has exactly two values, Pending and Approved.

`View settings` opens a menu of three switches, defaults in parentheses: Show empty rows
(off), Show public holidays (on), Show leave requests (on). The chip's badge counts the
enabled ones.

### 1.2 Company → Calendar

Toolbar: `Current month` button, `‹` `›` stepper, the month label as plain muted text,
`Share` button top right, `Filter` button with an applied count.

Month grid, Monday-first, seven columns, six rows, cells 110px tall. Days outside the
month are empty and unstyled; days inside get a white background and are clickable. The
date label sits top-left as `1 Jul`; today's label is wrapped in a primary badge.

At the bottom of each cell, a wrapping row of count chips — one per event type present.
A chip is a rounded, light-grey block containing the count and an icon tinted with the
brand primary: birthday-cake for birthdays, briefcase for anniversaries, calendar-days for
public holidays. Custom events have their own chip; this org has none.

Clicking a day opens a right-hand side panel titled `Jul 13, 2026` with a section per
event type, each headed by its name and a count badge:

- **Holidays & Events** — rows on a light-green rounded background with the green star,
  the holiday name, and beneath it the country on the left and `All day` on the right.
  Custom events use a `#f8eed9` background instead.
- **Birthdays** — avatar, name, job title.
- **Anniversaries** — same row, with the year count (`8 years`) right-aligned.

`Filter` opens a right-hand drawer: a type select (All types / Birthdays / Anniversaries /
Events / Public holidays) followed by multi-selects for Team, Position, Department,
Division, Location.

`Share` opens a modal, "Share calendar": an amber info note, a read-only
`Google calendar iCal URL` field with a copy button, and `Subscribe to calendar` buttons
under `Apple devices` and `Android devices`. The URL is an `/ical?sid=…` feed that honours
the applied filters.

### 1.3 My

No sub-tabs and no `Request time off`. Toolbar is `Current month`, the stepper, the month
label, a single-option `Mine` select, and `Share`. The grid is the same month grid,
showing only the signed-in employee's events.

## 2. What we are building

### 2.1 Schema

New models, each with `id` and a `sortOrder` where the original presents an ordered list:

- `Position { name }`
- `Department { name, parentId → Department, children }` — self-relation, matching the
  original's nested departments.
- `Division { name }`, `Location { name }`, `Team { name }`
- `PublicHoliday { name, date @db.Date, country, locationId? }` — `locationId` is what
  makes holidays differ per employee.
- `CompanyEvent { title, date @db.Date }`

`Employee` changes:

- gains `birthDate DateTime? @db.Date`
- gains optional `positionId`, `departmentId`, `divisionId`, `locationId`, `teamId`
- **loses `jobTitle`**, which becomes `position.name`.

The `jobTitle` → `Position` migration backfills: create one `Position` per distinct
existing `jobTitle`, point each employee at it, then drop the column. `EmployeeDto.jobTitle`
is unchanged in the API and is mapped from `position?.name ?? ''`, so the Home page's
Who's-out and Anniversaries cards keep working without edits. This is deliberate — the
original both displays the position under the name and filters on it, and two independent
fields would drift.

Seed data extends the existing five employees with birth dates and org assignments, and
adds a handful of public holidays and one company event in the current and adjacent
months so every marker type is reachable in QA.

### 2.2 Server

A `calendar` module following the existing module/controller/service/dto layout.

```
GET /calendar/timeline
  month=YYYY-MM  page  perPage  q
  employeeIds[] positionIds[] departmentIds[] divisionIds[] locationIds[] teamIds[]
  leaveTypeIds[] statuses[]
  showEmptyRows showPublicHolidays showLeaveRequests
→ { month, days: [{ date, dayOfMonth, weekday, isWeekend, isToday }],
    rows: [{ employee, items: [ LeaveBar | HolidayMarker ] }],
    total, page, perPage }
```

`LeaveBar` carries `{ kind: 'leave', leaveRequestId, leaveType, status, startColumn,
span, continuesBefore, continuesAfter }`. The service clips requests to the month
boundary and emits `startColumn`/`span` directly, so the client never re-derives dates —
this is where the off-by-one risks live and it is unit-testable.

`HolidayMarker` carries `{ kind: 'holiday', name, date, column }`.

```
GET /calendar/events?month=YYYY-MM&type=&teamIds[]…
→ { days: [{ date, counts: { birthdays, anniversaries, holidays, events } }] }

GET /calendar/events/day?date=YYYY-MM-DD
→ { holidaysAndEvents: [{ kind, title, country?, allDay }],
    birthdays: [Employee],
    anniversaries: [{ employee, years }] }

GET /calendar/my?month=YYYY-MM
→ same shape as /calendar/events, scoped to the current employee

GET /calendar/filters
→ { people, positions, departments (with parentId), divisions, locations, teams,
    leaveTypes, statuses }

GET /calendar/ical?…same filters…
→ text/calendar feed
```

Anniversary years are computed from `hireDate` in UTC; an employee hired on the queried
day in a prior year appears with `years = thisYear - hireYear`, and a zeroth anniversary
(the hire day itself) is not an anniversary.

### 2.3 Client

Routes:

| Route | Sub-view |
| --- | --- |
| `/calendar` | Company → Timeline |
| `/calendar/events` | Company → Calendar |
| `/calendar/my` | My |

Components in `src/components/calendar/`, each with one job:

- `calendar-page-header` — title, Company/My segmented control, Timeline/Calendar tabs,
  right-hand action slot (`Request time off` or `Share`).
- `timeline-toolbar` — month stepper, reset, filter dropdown, search, view settings.
- `timeline-grid` — the table: sticky people column, day columns, weekend and today
  styling. Owns no data fetching.
- `timeline-leave-bar`, `timeline-holiday-marker` — the two cell markers.
- `calendar-filter-dropdown` — the eight-group multi-select with search and nesting.
- `view-settings-menu`, `pagination-bar`.
- `month-grid`, `month-day-chips` — the events/My grid.
- `day-detail-panel` — the right-hand day side panel.
- `events-filter-drawer`, `share-calendar-dialog`.

The `Request time off` button reuses the existing `RequestTimeOffProvider` dialog rather
than introducing a second implementation.

### 2.4 Styling

All colour goes through the existing token layer in `app/globals.css`; no raw hex in
components. Leave-type colours already map to `--tone-*` tokens via
`leave-type-visuals.ts`, which gains a helper returning the tone's CSS variable so bars can
build their fill with `color-mix(in srgb, var(--tone-x) 19%, transparent)` — matching the
original's `30` alpha suffix while staying theme-aware.

New tokens: `--holiday` (the green fill), `--holiday-icon`, `--today` (the blue badge),
and `--event` (the amber custom-event fill), each with a dark-mode value.

Every view is checked in light and dark mode with screenshots before it is called done.

### 2.5 Tests

Jest unit tests on `CalendarService`:

- month boundaries, including a 31-day month and a leap February
- a leave request starting before and ending after the month renders one full-width bar
  with both `continuesBefore` and `continuesAfter`
- a single-day request renders `span: 1` and no label
- pagination: page 2 of 83 rows returns 33 rows
- each filter narrows the row set; combined filters intersect
- `showEmptyRows: false` drops rows with no items; `true` keeps them
- `showPublicHolidays` / `showLeaveRequests` each drop only their own marker kind
- anniversary years, and the hire day itself producing no anniversary
- day panel groups birthdays, anniversaries and holidays into the right sections

Playwright e2e covering: the page loads at `/calendar` with the timeline rendered, the
month stepper moves the grid, a filter narrows the rows, a view-settings toggle removes
holiday markers, the Calendar tab shows the month grid, and clicking a day opens the
detail panel.

## 3. Out of scope

- Creating, editing or approving leave from the calendar — clicking a bar in the original
  opens a leave-request preview, which belongs to the Requests page migration.
- Employee profile pages behind the name links; names link to the existing People route.
- The original's per-country holiday calendars as a configurable admin surface. We store
  `country` and an optional `locationId` on holidays, which is enough to render the page,
  but there is no UI for managing them.
