# Tasks page — design

Migration target: the PeopleForce **Tasks** page at `https://gct.peopleforce.io/my/tasks`.
Goal: an identical in-house copy at `/tasks`.

Extracted from the live tenant on 2026-07-27 (screenshots, DOM, computed styles).

## Scope

In scope: the Tasks **list** page — header, filter bar, three tabs, task rows, empty
state, and the **New task** dialog.

Out of scope: the task **detail** page (`/tasks/:id`), its activity feed, and its
comment composer. The list links to it; the link target is a separate migration.

## Source behaviour

### Tabs

Three server-filtered tabs, rendered as one segmented `input-group`. Filter travels as
`?filter=` on the URL; the To do tab is the default (no param).

| Tab | Query | Contents | Row action | Due badge |
| --- | --- | --- | --- | --- |
| To do | *(none)* | assigned to me, not completed | `Complete task` | yes |
| Created | `filter=created` | created by me **for someone else** | *(none)* | no |
| Completed | `filter=completed` | assigned to me, completed, newest completion first | `Reopen task` | no |

Verified: a task the current user creates **and** assigns to themselves appears under
To do only — never under Created. Verified: the due-date badge renders on To do rows and
is absent from Completed rows even when the task has a due date.

Only the To do tab carries a count badge. The count is of all To do tasks and does not
change when a search filters the list.

### Search

One debounced text input, submitted as `q[name_or_description_cont]`. Matches title OR
description, case-insensitive, substring. Applies within the active tab. No match falls
through to the same "No results found" blank slate as an empty tab.

### Row anatomy

Left to right: a 24px icon box (`#edf2f7`, 4px radius) holding a checklist glyph in the
primary colour, with a tooltip naming the task type (`Task`, `Workflow task`); then a
column of title link (bold, ink), truncated description, and a meta line; then a
right-aligned action button.

Meta line: comment count with a comment glyph, then — on To do rows — a small neutral
due-date badge with a calendar glyph, formatted `31 Jul`.

Above the list: `Displaying 1 - 2 of 2 in total`, with the ranges bold.

### Empty state

Illustration centred in the white card, then bold `No results found`. Same for an empty
tab and for a search with no matches.

### New task dialog

Fields in order: Title (required) · Starts on (defaults to today, `DD.MM.YYYY`) · Due
date (Optional) · Description (Optional, rich text) · a rule · `Assigned to` heading ·
Recipient select · Person picker. Footer holds a single primary `Save`.

Recipient offers `Specific person` and `Group of people`. The Person picker searches
employees and shows avatar, full name, and job title.

### Responsive

Below `sm`, the header stacks: title on its own row, `New task` right-aligned beneath it,
then the search input, then the tab group. Rows keep their structure; the title and
description wrap and the action button stays right-aligned.

## Design tokens

The existing palette in `client/app/globals.css` already matches the source exactly.
Values confirmed against computed styles on the live page:

| Element | Value | Existing token |
| --- | --- | --- |
| Primary / active tab underline / count badge | `#ffc82d` | `--primary` |
| Text | `#000f30` | `--ink` |
| Page background | `#f1f5f8` | `--canvas` |
| Card / idle tab background | `#ffffff` | `--surface` |
| Active tab background | `#f6f9fb` | `--field` |
| Tab + card border | `#e5ecf3` | `--border-strong` |
| Secondary button background | `#e5ecf3` | `--border-strong` |
| Icon box background | `#edf2f7` | `--icon-box` |

Measured: active tab `3px solid #ffc82d` bottom border, 11px/12px padding, 14px/600
text. Count badge 12px/600, white text, 6px radius, 4.2px/8px padding. Secondary button
12px/600, 6px/8px padding, 6px radius. Primary button 14px/600, 12px padding, 6px radius.

Dark mode has no counterpart in the source — PeopleForce is light-only. Dark styling
derives from the existing `:root[data-theme='dark']` token block, which every other page
in this app already uses.

## Data model

Two new Prisma models, following the existing `time-off` conventions.

```
enum TaskType { TASK, WORKFLOW }

model Task {
  id             String    @id @default(uuid())
  title          String
  descriptionHtml String?
  type           TaskType  @default(TASK)
  startsOn       DateTime  @db.Date
  dueOn          DateTime? @db.Date
  assigneeId     String
  creatorId      String
  completedAt    DateTime?
  completedById  String?
  createdAt      DateTime  @default(now())
  comments       TaskComment[]
}

model TaskComment {
  id         String   @id @default(uuid())
  taskId     String
  authorId   String
  body       String
  createdAt  DateTime @default(now())
}
```

`TaskComment` exists so the row's comment count is a real number rather than a hardcoded
zero. The list page never creates comments — that belongs to the out-of-scope detail
page — so seed data supplies the counts.

Task ordering: To do by `dueOn` ascending with nulls last, then `startsOn` ascending.
Completed by `completedAt` descending. Created by `createdAt` descending.

## API

New `tasks` Nest module, structured like `time-off` (controller → service → Prisma, DTOs
under `dto/`, mapper for the row shape).

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/tasks?filter=&search=` | List for a tab. `filter` ∈ `todo` \| `created` \| `completed`, default `todo`. |
| `GET` | `/tasks/counts` | `{ todo: number }` for the tab badge, unaffected by `search`. |
| `POST` | `/tasks` | Create. Accepts one assignee or many. |
| `POST` | `/tasks/:id/complete` | Mark complete; stamps `completedAt`/`completedById`. |
| `POST` | `/tasks/:id/incomplete` | Reopen; clears both. |

`TaskDto`: `id`, `title`, `descriptionText` (plain-text preview for the row), `type`,
`startsOn`, `dueOn`, `commentCount`, `completedAt`, `assignee` (`EmployeeDto`).

`CreateTaskDto`: `title`, `startsOn`, `dueOn?`, `descriptionHtml?`, `assigneeIds`
(non-empty array of UUIDs). A group assignment posts several ids and the service creates
one task per assignee, so the two Recipient modes share a single endpoint.

The current employee comes from the existing `CurrentEmployeeService`, matching how
`time-off` resolves the acting user.

## Client structure

```
app/[locale]/tasks/page.tsx        route, tab + search state, data fetching
src/components/tasks/
  task-filter-tabs.tsx             segmented control + count badge
  task-row.tsx                     one row incl. action button
  task-list.tsx                    count line, rows, empty state
  new-task-dialog.tsx              the create form
  rich-text-editor.tsx             description editor + toolbar
```

Reused from the existing kit: `Card`, `Button`, `Badge`, `IconBox`, `SearchInput`,
`Dialog`, `DateField`, `Select`, `EmptyState`. The segmented tab control, the task row,
and the rich-text editor are new.

Tab and search state live in the URL query string so a tab is linkable and a refresh
preserves it, matching the source. Search input is debounced before it hits the query.

### Rich-text description

TipTap supplies the editor, with a hand-built toolbar so the button set and order match
the source: bold, italic, underline, bullet list, text colour, link, image, file, video,
emoji.

Constraint worth stating plainly: this app has no file-upload storage. Images embed as
base64 data URIs; file and video insert by URL. That covers the toolbar without inventing
an upload backend.

Descriptions store as HTML. The row preview strips tags and truncates, matching the
source's plain-text preview.

## Testing

- Server unit tests (jest) for the service: each tab's filter, the self-assigned-task
  exclusion from Created, search across title and description, complete/incomplete
  transitions, multi-assignee creation, and ordering.
- Playwright e2e for the page: tab switching, search filtering, completing a task moving
  it between tabs, the empty state, and the create dialog.
- Both light and dark mode verified visually before the work is called done.

## Seed data

Seed enough tasks to exercise every tab against the current user: open tasks with and
without due dates, one workflow-type task, at least one completed task, and one task the
current user created for another employee so Created is non-empty. Some tasks carry
comments so the count varies.
