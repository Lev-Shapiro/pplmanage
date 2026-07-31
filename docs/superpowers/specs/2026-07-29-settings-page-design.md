# Settings page — design

Brings the **Settings** area of `gct.peopleforce.io` into the in-house app: the settings
index and the three detail screens that were captured — **People data**, **Roles and
permissions**, and the **role permission editor**.

Source captured 2026-07-29 as 13 screenshots of the Russian-language PeopleForce UI.
The app ships English and Ukrainian, so every label in the screenshots is translated
directly (`Настройки` → `Settings`, `Данные о людях` → `People data`, `Роли и права
доступа` → `Roles and permissions`). Layout, grouping and ordering are mirrored exactly.

## Scope

| Screen | Route | Source |
| --- | --- | --- |
| Settings index | `/settings` | `/settings` |
| People data | `/settings/people-data` | `/settings/people_fields` |
| Roles and permissions | `/settings/roles` | `/settings/roles` |
| Role permission editor | `/settings/roles/[id]` | `/settings/roles/:id/edit` |
| Undesigned tiles | `/settings/[slug]` | — |

The index lists 32 tiles. Two of them — People data and Roles and permissions — have
designed screens; the remaining 30 were never captured, so they resolve through a dynamic
`[slug]` route to a titled page carrying the existing `EmptyState`. Static segments win over the dynamic one in the Next router, so
adding a real screen later is a matter of dropping in `settings/<slug>/page.tsx` and
deleting nothing.

Out of scope: the `New table` control on People data (the source shows `0 tables` and no
table UI anywhere, so there is nothing to build against — the button renders inert), and
the `...` overflow menu on the roles list header.

## Data model

Seven new Prisma models. System rows — the fields PeopleForce labels `Система`, and the
five system roles — are seeded rather than code-resident, because the screens list them
interleaved with custom rows and order them by the same `order` column.

```
enum PeopleFieldTab   { PERSONAL, WORK, COMPENSATION }
enum PeopleFieldType  { SYSTEM, SINGLE_LINE_TEXT, MULTI_LINE_TEXT,
                        SINGLE_SELECT, MULTI_SELECT, DATE, NUMBER }
enum RoleType         { SYSTEM, CUSTOM }
enum PermissionAccess { NONE, VIEW, EDIT }

PeopleFieldGroup     id, tab, name, order, isSystem
PeopleField          id, groupId, name, type, isSystem, isRequired, isEnabled,
                     order, description?, options String[]
ProfileSummaryField  id, fieldId @unique, order

Role                 id, name, description?, type, order
EmployeeRole         employeeId, roleId              @@unique([employeeId, roleId])
RolePermission       roleId, key, enabled?, access?, values String[]
                                                     @@unique([roleId, key])
RoleFieldPermission  roleId, fieldId, access         @@unique([roleId, fieldId])
```

`options` carries the choices for `SINGLE_SELECT` / `MULTI_SELECT` fields and is empty
otherwise. `description` backs the ⓘ affordance that the source renders on
`City of residence` and nowhere else.

`EmployeeRole` is many-to-many, not a column on `Employee`: the source shows
`All people` and `People about themselves` both at 94 while the company has 94
employees, so every person holds several roles at once.

`RolePermission` carries three value columns because the Company tab mixes three control
types — checkboxes (`Publish announcements and surveys`), None/View/Edit selectors
(`Manage teams`), and one multi-select (`Company reports`, under Reports). Exactly one
column is populated per row, decided by the catalog entry's `kind`: `enabled` for
`toggle`, `access` for `access`, `values` for `multiSelect`.

### The permission catalog lives in code

`server/src/roles/permission-catalog.ts` declares the Company tab's tree and is served
from `GET /roles/permission-catalog`. The database stores only role → key → value.

```ts
type PermissionKind = 'toggle' | 'access' | 'multiSelect';

interface PermissionCatalogItem {
  key: string;              // 'calendar.access', 'hr.manageTeams'
  kind: PermissionKind;
  children?: PermissionCatalogItem[];
}

interface PermissionCatalogGroup { key: string; items: PermissionCatalogItem[] }
interface PermissionCatalogSection { key: string; groups: PermissionCatalogGroup[] }
```

Three reasons to keep it out of the database: a ~60-item checkbox tree becomes a
migration that has to be re-run every time a permission is added; labels and the
secondary descriptions under each checkbox are per-locale and belong in
`messages/*.json` keyed by permission key; and the tree's shape (which items nest under
which parent) is behaviour, not data. The client renders the catalog generically, so
adding a permission touches one server file and two message files.

Nested children are gated by their parent: unchecking `Allow access to company calendar`
disables and clears its seven children. This is enforced in the service on write, not
only in the UI.

## Server

Two modules, following the `company-links` / `people` pattern.

**`people-data`**

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/people-data/tabs/:tab` | groups + fields + summary chips for one tab |
| POST | `/people-data/groups` | create custom group |
| PATCH | `/people-data/groups/:id` | rename, reorder |
| DELETE | `/people-data/groups/:id` | custom groups only |
| POST | `/people-data/fields` | create custom field |
| PATCH | `/people-data/fields/:id` | rename, retype, toggle, reorder, options |
| DELETE | `/people-data/fields/:id` | custom fields only |
| PUT | `/people-data/summary` | replace the summary chip set |

**`roles`**

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/roles` | list with member counts |
| GET | `/roles/permission-catalog` | the static tree |
| GET | `/roles/:id` | role + company permissions + field permissions |
| POST | `/roles` | create custom role |
| PUT | `/roles/:id/permissions` | save the whole editor in one transaction |
| DELETE | `/roles/:id` | custom roles only |

System rows reject destructive and renaming operations with `403`. Their permissions
remain editable — the source lets you edit `All people`, which is the role every
screenshot of the editor shows.

`PUT /roles/:id/permissions` takes the full permission set rather than a patch, because
the editor is a form with Cancel/Save and a partial save would leave a half-applied
permission tree. The service replaces both permission tables for that role in one
transaction.

Member counts come from a `_count` on `EmployeeRole`, not a second query per row.

## Client

### Index

`src/components/settings/settings-entries.ts` is the single registry — group key, slug,
icon, tone — feeding both the tile grid and the search box. Search filters tiles live on
the translated label and hides groups that end up empty; no request is involved.

Five groups, tiles in source order, three columns, row-major:

- **General** — General, Notifications, Integrations, Import, Export, Billing
- **Basic** — Home, Calendars, Positions, Seniority level, Departments, Divisions,
  Locations, Holiday policies, Work types, Gender, Skills, Forms
- **HR** — Absence policies, Work schedules, Onboarding (classic), Offboarding (classic),
  Probation policies, Termination reasons, Termination types, Documents, People data,
  Asset fields, Asset categories
- **Payroll** — Compensation
- **Security** — Roles and permissions, Authentication

The sidebar gains a pinned **Settings** entry at the bottom, gear icon, sitting to the
left of the existing collapse toggle. It is not part of `NAV_ITEMS` — those scroll, this
one is pinned — so it lives in `sidebar-nav.tsx`'s footer row with its own `labelKey`.

### People data

Header: back link, title, `{n} fields · {m} tables` subtitle, and the three header
buttons. Tabs Personal / Work / Compensation switch `tab` in the URL query so the screen
is linkable and a browser refresh keeps position.

The Summary card renders `ProfileSummaryField` rows as chips with an eye icon in the
`tone-teal` tint. Below it, one collapsible card per group with a drag handle, chevron,
and `...` menu. Expanding a group reveals its `Fields` header, an `+ Field` button, and
one row per field: name with a red asterisk when required, type label beneath, and on the
right ⓘ (only when `description` is set), delete (custom only), edit, and the toggle.

Reordering uses native HTML5 drag events — no new dependency. A `useFieldReorder` hook
owns the drag state and issues the `PATCH` on drop, ordering optimistically so the row
does not snap back while the request is in flight.

Field create and edit share one `field-editor-panel.tsx` built on `ui/side-panel.tsx`,
switching on type to show the options editor for the two select types.

### Roles

The list is a plain table — Name, Type (monitor icon + `system`, or shield icon +
`Custom`), Employees (link-coloured count), Description, and a `...` cell on custom rows
only.

The editor is a form with a sticky footer holding Cancel and Save. State is held in one
`useRolePermissions` reducer so Cancel is a reset and Save is a single `PUT`. Two tabs:

**Company** — left sub-nav (General, HR, Reports, Settings), right pane rendering the
catalog section. Checkboxes nest one level; a parent unchecking disables its children.
`Manage teams` and `Manage assets` render the None/View/Edit control instead.

**Employees** — left sub-nav (Personal, Work, Compensation, Absences, Documents,
Workflow, Other), right pane listing the same groups People data defines, each
collapsible into per-field None/View/Edit rows. The group header carries its own
None/View/Edit control plus a `Custom` label that appears when its fields disagree;
setting the group control writes every field beneath it.

`access-control.tsx` is the shared segmented control. It is a `radiogroup` with three
radios, so arrow keys move between options and screen readers announce the selection —
the source renders it as three buttons, which is not reachable by keyboard.

The Work sub-tab additionally carries the `Show historical records table` checkbox under
the Positions and Employment status groups, persisted as ordinary `RolePermission` keys.

The Settings section of the Company tab was never captured. It ships with four
permissions inferred from the app's own surface area — view settings, manage company
settings, manage roles, manage integrations — and is flagged in the plan as the one place
the screens are not source-derived.

## Copy

All new strings land in `messages/en.json` and `messages/uk.json` under two namespaces,
`Settings` and `Permissions`. Permission labels and their secondary descriptions are
keyed by catalog key (`Permissions.calendar.access`,
`Permissions.calendar.access.description`) so the server never carries display text.

## Testing

**Server jest** — `people-data.service.spec.ts` covers tab assembly ordering, the
system-row guards, and summary replacement. `roles.service.spec.ts` covers member
counting, the transactional permission save, parent-child gating on write, and the
system-role guards.

**Migration integrity** — a new `describe` block asserting all seven tables, their
columns, and the four enums' value sets.

**Playwright** — `settings.spec.ts`: the index renders all five groups; search narrows
tiles and empties groups; a tile navigates; a People data field toggle survives reload; a
role permission change survives Save + reload; Cancel discards.

**Dark mode** — every screen is checked in both themes. The screens introduce no new
colour tokens; chips reuse `tone-teal`, the segmented control reuses `surface`/`border`,
and the required-field asterisk reuses `tone-red`.
