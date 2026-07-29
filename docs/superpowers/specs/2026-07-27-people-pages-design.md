# People pages — PeopleForce migration design

Migrates the three pages under the sidebar's **People** menu from `gct.peopleforce.io`
into the in-house app: **Directory**, **Teams**, **Org chart**.

Source captured 2026-07-27 into `server/prisma/seed-data/peopleforce-people.json`
(93 employees, 33 teams, 14 department nodes, 62-position catalogue).

### Deliberate divergence from the source: no personal data

Names, positions, departments, locations, reporting lines and start dates are mirrored
exactly. Two fields are **not**:

- **Profile photos** are not mirrored. Every employee seeds `avatarUrl = null` and renders
  as initials through the existing `ui/avatar` fallback.
- **Email addresses** are synthetic — `firstname.lastname@globalcloudteam.example`, on the
  RFC 2606 reserved TLD, so a `mailto:` can never reach a real mailbox.

This is the one place the pages will not be pixel-identical to PeopleForce, and it is
intentional. QA should treat initials avatars and `.example` addresses as correct.

## Scope

| Page | Route | Source |
| --- | --- | --- |
| Directory | `/people/directory` | `/people/list` |
| Teams | `/people/teams` | `/teams?view=teams` |
| Org chart | `/people/org-chart` | `/people/chart?view=chart` |

`/people` redirects to `/people/directory`, matching PeopleForce's `# → /people` sidebar behaviour.

Out of scope: individual employee profile pages, team detail pages, and every
mutating action (Assign team lead, Quick add, employee edit). Controls that open
those flows are rendered where PeopleForce renders them but are inert.

## Data model

Six new Prisma models plus additive columns on `Employee`. Catalogue tables exist so
filter menus can list options that no employee currently uses — PeopleForce lists all
62 positions while only ~40 are assigned, and reproducing that requires storing the
catalogue rather than deriving it with `DISTINCT`.

```
Department   id, name, parentId?, headId?, sortOrder
Location     id, name, sortOrder
Division     id, name, sortOrder
Position     id, name, sortOrder
Team         id, name, leadId?, sortOrder
TeamMember   teamId, employeeId            @@unique([teamId, employeeId])

Employee  +  positionId?, departmentId?, locationId?, divisionId?
          +  managerId?, email?, workType?, jobLevel?, status
```

`Department.parentId` is self-referential and models both the chart hierarchy and the
Department filter's expandable tree. `workType`, `jobLevel` and `status` are enums
(`WorkType`, `JobLevel`, `EmployeeStatus`) — their value sets are closed and known.

`hireDate` already exists and carries the directory's **Starts on**; it is reused rather
than duplicated.

### Known source-data quirks, preserved as-is

- `Job level` is unset for 92 of 93 employees, so that filter legitimately matches almost nothing.
- Employee department `MetaDialog` has no node in the departments chart.
- Department heads `Michael Barbarich` (MetaMinder) and `Alina Vlasova` (WebApp) are not
  directory employees; they are stored as free-text `Department.headName` fallbacks.
- Two employees (`Lev Shapiro`, `Nikita Kolesnik`) have no position, department or location.

## API

One new Nest module, `people`, alongside the existing `employees` module — `employees`
keeps serving the home page's narrow `EmployeeDto` and is left untouched.

```
GET /people/directory?page&search&sort&direction&<filters>  → { items, total, page, perPage }
GET /people/filter-options                                  → catalogues + department tree
GET /people/teams?search                                    → TeamCardDto[]
GET /people/org-chart                                       → OrgChartNodeDto[]
GET /people/org-chart/departments                           → DepartmentNodeDto[]
```

`perPage` is fixed at 24 to match PeopleForce's pagination. Sort fields: `fullName`,
`position`, `department`, `division`, `location`, `startsOn`. Filters accept repeated
values (`?location=Dnipro&location=Kyiv`) plus the `empty` / `not empty` pseudo-values
that PeopleForce's filter menus offer.

`org-chart` returns the flat `{id, pid, name, position, avatarUrl}` shape the source API
uses; the client builds the tree. Department nodes carry `directHeadcount` and the
derived `descendantHeadcount` so the chart can render `93 people (89)` and the
`5 (8)` child-count badge without a second pass.

## Client

New route group under `client/app/[locale]/people/`, components under
`client/src/components/people/`. Data fetching follows the existing orval-generated
client in `client/src/api/`.

### Shared

- `people-page-header` — title, and the tab strip used only by Org chart.
- `avatar-stack` — up to 6 initials avatars, overlapping, then a `+N` pill. Used by team cards.
- Existing `ui/` primitives (`avatar`, `card`, `badge`, `search-input`, `select`,
  `popover`, `skeleton`, `empty-state`) are reused; none are forked. `ui/avatar` gains
  the larger sizes these pages need (48, 56, 64) — its initials fallback already exists.

### Directory

Toolbar (`Add filter` | search | `View settings`) above a card containing the count
line, pagination, and either the table or the card grid.

- **Add filter** — dropdown with a search box over 10 filter fields, each opening a
  submenu of checkboxes. Department is a nested tree; `Department level` renders the
  real `No Options` empty state. Applied filters become removable chips.
- **View settings** — Display (list/grid segmented toggle) and Sort by (asc/desc toggle
  plus field select). Persisted to `localStorage`, matching PeopleForce's per-user stickiness.
- **List** — 6 columns; sticky first column; header cells are sort links with an arrow on
  the active one; name and manager cells are avatar + link.
- **Grid** — 3-up cards: 64px initials avatar, name, `{position} in {location}`, and a footer
  `mailto:` envelope button.
- Pagination is numbered with prev/next chevrons; `Displaying 1 - 24 of 93 in total`.

### Teams

Sticky header with title and a full-width search input, then a 2-column grid of team
cards. Each card: name header; body split between `Team lead` (avatar, name, position —
or an `Assign team lead` button when null) and `{n} members` over the avatar stack.
No pagination — all 33 render. Search filters client-side on team name.

### Org chart

Tabs **People** / **Departments** over a pan/zoom canvas with a dotted background.

Rendering uses `@balkangraph/orgchart.js`'s data contract, which the source API already
matches, but the chart itself is implemented in-house on SVG + CSS transforms — adding a
commercial-licensed dependency for one page is not justified, and the node markup has to
be custom anyway to match this app's tokens.

- **Canvas** — wheel/pinch zoom, drag to pan, right-rail controls: fit, centre,
  fullscreen, zoom in, zoom out.
- **People nodes** — 240×88 card, avatar overlapping the top edge, name, position.
  Nodes with reports carry a collapse chevron + descendant count; collapsing hides the
  subtree.
- **Department nodes** — 210×150 card with a coloured top bar (`#91A4B7`), name with a
  `>` drill-in, `{n} people ({descendants})` link, head name, and an amber
  `{direct} ({deeper})` badge.
- **Toolbar** — search (highlights and centres a match), `Find me` (centres the current
  user), `View settings`, `Export`. Export renders the current canvas to PNG via an
  offscreen canvas; no server round-trip.
- Layout is a tidy-tree (Reingold–Tilford) pass computed once per expand/collapse.

## Theming

Every surface uses the existing CSS variables in `client/app/globals.css`
(`--surface`, `--border`, `--ink`, `--muted`, `--canvas`, `--link`, `--primary`). The org
chart's dot grid, node fills, and connector strokes resolve from those variables so the
canvas inverts correctly. Both modes are screenshot-verified per the repo's hard rule.

## Testing

- **Server unit** (jest): directory filtering, sorting, pagination boundaries, the
  `empty` / `not empty` pseudo-filters, department descendant-count arithmetic, and the
  team-card member ordering.
- **Client e2e** (Playwright): the three routes render; list↔grid toggle; sort by column;
  filter application and chip removal; pagination to page 4 showing `73 - 93 of 93`;
  team search; org chart tab switch, collapse, and zoom.
- **Migration integrity**: a `migration-integrity.spec.ts` describe block covering the new
  tables and enums, per the repo's `prisma-migrations` rule.

## Delivery

Per `CLAUDE.md` hard rule 5, each page ships through `debugger` → `tech-lead` →
`app-session` → `qa-verifier`, in that order, one page at a time so a failure is isolated
to a single surface. Directory first (it establishes the data model and the shared
filter/table components), then Teams, then Org chart.
