# Task detail page — design

Migration target: the PeopleForce **task detail** page at
`https://gct.peopleforce.io/tasks/:id`.
Goal: an identical in-house copy at `/tasks/:id`, functional end to end.

Follow-up to [the Tasks list page](2026-07-27-tasks-page-design.md), which links here.

## Evidence

Extracted from the live tenant on 2026-07-27: DOM, computed styles and captures of a
completed workflow task (`Check out the English policy`) and the same plain task
(`[test] migration reference task`) in both its open and completed states.

Both behaviours originally listed as open questions have since been confirmed against
the live page; see "Confirmed behaviours" below.

## Layout

Two columns, Bootstrap `col-md-9` + `col-md-3` — main content left, field sidebar
right, a 3:1 split.

### Header

- A `‹ Back` link above everything, with a chevron-left glyph.
- A status glyph left of the title, rendered at `2x`: a filled green circle-check
  (tooltip `Completed`) when completed, an empty grey outline circle (tooltip
  `Incomplete`) when open.
- The title at `font-medium` / `text-lg` — medium weight, 18px. Not a large bold
  heading.
- Actions right, in a `gap-1` row:
  - Open: a `⋯` overflow button (light button style) then a **primary**
    `Complete task` with a check glyph.
  - Completed: a single `Reopen task` with a repeat glyph. Note this is styled
    **white with an inset ring and a shadow** — not the grey secondary fill the list
    page's row action uses.

### Overflow menu

Only present on an open task. Anchored bottom-end:

| Item | Glyph | Action |
| --- | --- | --- |
| `Edit` | pencil | opens `/tasks/:id/edit` |
| *divider* | | |
| `Delete` | trash, in the danger colour | `DELETE /tasks/:id`, guarded by an `Are you sure?` confirm |

### Main column

**Description card** — the task's stored HTML, rendered. Links render in the link
colour.

**Activity card** —
- Heading `Activity`, with a `Show all activity` checkbox right-aligned on the same
  row. The checkbox renders in the primary colour when checked, and is **checked by
  default**.
- A vertical timeline: each entry is a small dot on a rule, then a line of text.
  Confirmed phrasing per activity kind:

  | Kind | Renders as |
  | --- | --- |
  | `CREATED` | `<actor> created task` |
  | `COMPLETED` | `<actor> completed the task` |
  | `REOPENED` | `<actor> marked the task as incomplete` |

  The actor renders as a link; the relative timestamp is muted and separated by a
  `·`, and carries a tooltip with the absolute datetime (`Jul 27, 2026 13:03`). A
  system actor with no employee record renders as plain text — the source shows
  `API created task` for API-created tasks. Newest first.
- A comment composer below the timeline: a bordered box with the placeholder
  `Click here to add a note. Use @name to mention someone.`, a formatting toolbar
  **below the input** (not above it), and a primary `Comment` button right-aligned
  beneath that.

The composer toolbar is a **subset** of the New task dialog's: bold, italic,
underline, bullet list, then link, file, emoji. No text colour, image, or video.

### Sidebar

A single card. Each field is a `<dl>` — a muted `<dt>` label above a `<dd>` value.

| Field | Value | Shown when |
| --- | --- | --- |
| Type | small icon box + type name (`Task`, `Adaptation period`) | always |
| Assignee | avatar + full name | always |
| Completed by | avatar + full name | completed only |
| Associated to | avatar + full name | workflow-sourced tasks only |
| Starts on | neutral badge, calendar glyph, `27 Jul` | always |
| Due on | neutral badge, `31 Jul` | when the task has a due date |
| Completed at | **green** badge, calendar glyph, `Jul 27, 2026 13:03` | completed only |

`Completed at` uses a longer format than the other date badges — full month, year and
time, not the list page's `31 Jul`.

## Data model

Extends the models added for the list page. `Task` and `TaskComment` already exist;
`TaskComment` currently only backs the row's comment count and now becomes readable
and writable.

```
enum TaskActivityKind { CREATED, COMPLETED, REOPENED, COMMENTED }

model TaskActivity {
  id        String           @id @default(uuid())
  taskId    String
  kind      TaskActivityKind
  actorId   String?
  commentId String?
  createdAt DateTime         @default(now())
}
```

`actorId` is nullable so system-generated events (the observed `API created task`)
render without an employee. `commentId` links a `COMMENTED` entry to its comment so
the timeline and the comment body stay one record, not two sources of truth.

Fields the detail page needs that the list page did not: `Task.completedById` (already
present), and a `Task.associatedToId` for the workflow-only "Associated to" field.

Every mutation writes an activity row: creating a task writes `CREATED`, completing
writes `COMPLETED`, reopening writes `REOPENED`, commenting writes `COMMENTED`.

## API

Extends the existing `tasks` module.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/tasks/:id?kind=` | Full detail — task, assignee, completedBy, associatedTo, activity, comments. `kind=COMMENTED` backs the unchecked `Show all activity` state. |
| `POST` | `/tasks/:id/comments` | Add a comment; writes the comment and its activity row. |
| `PATCH` | `/tasks/:id` | Edit — backs the overflow menu's `Edit`. Same field set as create. |
| `DELETE` | `/tasks/:id` | Delete — backs the overflow menu's `Delete`. |

`POST /tasks/:id/complete` and `/incomplete` already exist and gain activity writes.

`Edit` reuses the New task dialog from the list page, populated from the task, rather
than a second form implementation. `Delete` is confirmed before it fires and returns
to the list page.

`GET /tasks/:id` returns 404 for an unknown id; the page renders Next.js `notFound()`.

`TaskDetailDto` extends the list `TaskDto` with `descriptionHtml` (the full HTML, not
the stripped preview), `completedBy`, `associatedTo`, and `activity` — an ordered array
of `{ id, kind, actor, commentBodyHtml, createdAt }`, newest first, matching the
observed order.

## Client structure

```
app/[locale]/tasks/[id]/page.tsx     route, data fetching, notFound handling
src/components/tasks/
  task-detail-header.tsx             back link, status glyph, title, actions
  task-actions-menu.tsx              the ⋯ overflow: Edit, Delete
  task-activity-feed.tsx             timeline + Show all activity toggle
  task-comment-composer.tsx          composer + Comment button
  task-detail-sidebar.tsx            the field stack
```

The comment composer reuses `rich-text-editor.tsx` from the list page with a reduced
toolbar, rather than a second editor implementation.

Relative timestamps reuse `src/shared/relative-time.ts`, which already exists and backs
the company feed's `3mo ago` rendering.

## Confirmed behaviours

Both previously-open questions were resolved by driving the live page.

1. **`Show all activity`** is a server-side filter, not a client-side toggle. The
   source submits it as `q[actionable_type_eq]` against the same route, re-rendering
   only the feed. Checked (the default) sends an empty value and returns every
   activity kind; unchecked sends `Comment` and returns comments only. Our
   equivalent: a `kind` query parameter on the detail request, defaulting to all.

2. **The `⋯` overflow menu** contains `Edit`, a divider, then `Delete` in the danger
   colour, guarded by a confirm. Documented in "Overflow menu" above.

`Associated to` was confirmed absent on a plain task and present on the workflow
task, so it is workflow-only as specified.

## Testing

- Server unit tests for the detail service: 404 on unknown id, activity ordering,
  activity written on complete / reopen / comment, comment creation returning the
  updated feed, the `kind` filter returning comments only, and edit / delete.
- Playwright e2e: open a task from the list, see description, sidebar fields, and
  activity; post a comment and see it in the feed and the list row's count; complete
  from the detail page and see the status glyph, the action button, and `Completed at`
  all change; toggle `Show all activity` and see system entries disappear; edit a task
  and see the change; delete a task and land back on the list without it.
- Both light and dark mode verified before this is called done.

## Seed data

The existing fixtures gain activity rows so the timeline is non-empty on first load:
a `CREATED` entry for every task, a `COMPLETED` entry for `Renew NDA with Acme Corp`,
and `COMMENTED` entries matching the comment counts the list page already shows
(`Submit Q3 budget review` has 2, `Complete security training` has 1).
