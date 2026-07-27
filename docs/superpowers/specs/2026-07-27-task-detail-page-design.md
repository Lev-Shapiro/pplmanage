# Task detail page — design

Migration target: the PeopleForce **task detail** page at
`https://gct.peopleforce.io/tasks/:id`.
Goal: an identical in-house copy at `/tasks/:id`, functional end to end.

Follow-up to [the Tasks list page](2026-07-27-tasks-page-design.md), which links here.

## Evidence

Derived from two full-page captures taken on 2026-07-27 during the list-page
migration: a completed workflow task (`Check out the English policy`) and an open
plain task (`[test] migration reference task`).

Two behaviours were **not** observable in those captures and are implemented under
stated assumptions, flagged in "Open questions" below. They must be checked against
the live page before this is called done.

## Layout

Two columns. Main content left, a field sidebar right, roughly 2:1.

### Header

- A `‹ Back` link above everything.
- A status glyph left of the title: a filled green circle with a white check when
  completed, an empty grey outline circle when open.
- The title, large and bold.
- Actions right: an open task shows a `⋯` overflow button then a primary
  `Complete task`; a completed task shows a secondary `Reopen task`.

### Main column

**Description card** — the task's stored HTML, rendered. Links render in the link
colour.

**Activity card** —
- Heading `Activity`, with a `Show all activity` checkbox right-aligned on the same
  row. The checkbox renders in the primary colour when checked.
- A vertical timeline: each entry is a small dot on a rule, then a line of text.
  Observed entries:
  - `Lev Shapiro completed the task · about 3 hours ago`
  - `API created task · about 6 hours ago`
  - `Lev Shapiro created task · less than a minute ago`
  The actor renders as a link; the relative timestamp is muted and separated by `·`.
  A system actor with no employee record renders as plain text (`API`).
- A comment composer below the timeline: a bordered box with the placeholder
  `Click here to add a note. Use @name to mention someone.`, a formatting toolbar
  (bold, italic, underline, bullet list, link, file, emoji), and a primary `Comment`
  button right-aligned beneath.

Note the composer toolbar is a **subset** of the New task dialog's — no text colour,
image, or video.

### Sidebar

A single card, a stack of labelled fields. Label small and muted above the value.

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
| `GET` | `/tasks/:id` | Full detail — task, assignee, completedBy, associatedTo, activity, comments. |
| `POST` | `/tasks/:id/comments` | Add a comment; writes the comment and its activity row. |

`POST /tasks/:id/complete` and `/incomplete` already exist and gain activity writes.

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
  task-activity-feed.tsx             timeline + Show all activity toggle
  task-comment-composer.tsx          composer + Comment button
  task-detail-sidebar.tsx            the field stack
```

The comment composer reuses `rich-text-editor.tsx` from the list page with a reduced
toolbar, rather than a second editor implementation.

Relative timestamps reuse `src/shared/relative-time.ts`, which already exists and backs
the company feed's `3mo ago` rendering.

## Open questions — must be resolved against the live page

1. **`Show all activity` semantics.** Assumed: checked shows system events and
   comments; unchecked shows comments only. The label supports this reading, but it was
   never toggled during extraction. If wrong, only the filter predicate changes.
2. **The `⋯` overflow menu.** Its contents were never opened. Assumed: `Edit` and
   `Delete` for a task the current user created. Until confirmed, the button renders
   with `Edit` only — deleting is destructive and is not being guessed at.

Both are isolated: neither changes the data model or the page structure.

## Testing

- Server unit tests for the detail service: 404 on unknown id, activity ordering,
  activity written on complete / reopen / comment, comment creation returning the
  updated feed.
- Playwright e2e: open a task from the list, see description, sidebar fields, and
  activity; post a comment and see it in the feed and the list row's count; complete
  from the detail page and see the status glyph, the action button, and `Completed at`
  all change.
- Both light and dark mode verified before this is called done.

## Seed data

The existing fixtures gain activity rows so the timeline is non-empty on first load:
a `CREATED` entry for every task, a `COMPLETED` entry for `Renew NDA with Acme Corp`,
and `COMMENTED` entries matching the comment counts the list page already shows
(`Submit Q3 budget review` has 2, `Complete security training` has 1).
