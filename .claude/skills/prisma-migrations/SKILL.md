---
name: prisma-migrations
description: Use when creating or editing a Prisma migration, changing schema.prisma, adding a table/column/enum, or when migration-check / test:migration fails or a Stop hook reports a missing migration-integrity describe block. Keywords: prisma migrate, migration.sql, migration-integrity.spec.ts, tableExists, enumValues, deploy blocked.
---

# Adding a Prisma Migration

## Overview

**MANDATORY:** every migration under `server/prisma/migrations/` must have a matching `describe` block in `server/src/migrations/migration-integrity.spec.ts` before the task is complete. The CI `migration-check` job applies migrations against a real Postgres DB and runs `npm run test:migration` (server) — a missing or failing test **blocks the deploy**.

Two local hooks back this up: a `PostToolUse` reminder fires when a `migration.sql` is written, and a `Stop` hook refuses to end the task while an uncommitted migration has no describe block. CI is the hard gate; the hooks are fast local feedback.

For schema changes that add a `PracticeQuestionType` enum value, also see [[adding-question-type]].

## Rules for migration tests

- Name the `describe` block with the **exact migration directory name** (e.g. `'20260424202105_add_parts_of_speech_to_word'`).
- Assert every structural change the migration introduces:
  - New tables → `expect(await tableExists('TableName')).toBe(true)`
  - New columns → `expect(await tableColumns('TableName')).toContain('columnName')`
  - New enums → `expect(await enumValues('TypeName')).toEqual([...full ordered list...])`
  - Altered or dropped columns → assert the new state explicitly
- Test **schema structure only** — no row counts, no data assertions.
- Enum value order matters: list values in the same order they appear in the `CREATE TYPE` SQL.

## Helpers already defined in `migration-integrity.spec.ts`

```typescript
tableExists(tableName: string): Promise<boolean>
tableColumns(tableName: string): Promise<string[]>
enumValues(typeName: string): Promise<string[]>  // labels in creation order
```

## Example describe block

```typescript
describe('20260501120000_add_status_to_collection', () => {
  it('Collection.status column exists', async () => {
    const cols = await tableColumns('Collection');
    expect(cols).toContain('status');
  });

  it('CollectionStatus enum has correct values', async () => {
    expect(await enumValues('CollectionStatus')).toEqual(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
  });
});
```

## Verify locally

```bash
cd server && npm run test:migration
```
`npm test` excludes `src/migrations/` (jest `testPathIgnorePatterns`), so the integrity suite only runs via `test:migration` and in CI.
