---
phase: 04-symptom-trigger-logging
plan: 01
subsystem: database
tags: [zod, dexie, drizzle, indexeddb, validation, push-notifications, offline]

# Dependency graph
requires:
  - phase: 02-quiz-onboarding
    provides: lib/offline-db.ts at version 2, lib/schema.ts with profile/symptomLog/triggerLog tables

provides:
  - Zod schemas for symptom and trigger log validation (lib/schemas/log.ts)
  - symptomEntrySchema, triggerEntrySchema, submitLogSchema, editLogSchema exports
  - bodyRegionEnum, triggerTypeEnum, productEventEnum enums
  - pushSubscription Drizzle table for Web Push storage
  - notificationCadence and lastNotifiedAt columns on profile table
  - Dexie v3 with pendingSyncLogs offline sync outbox
  - PendingSyncLog TypeScript interface (exported)
  - Wave 0 test scaffolds: log-schemas.test.ts, log-actions.test.ts, log-sync.test.ts

affects:
  - 04-02 through 04-07 (all downstream symptom/trigger logging plans import these schemas)
  - Phase 5 progress graphs (uses symptomLog shape)
  - Phase 6 trigger correlation (uses triggerLog and submitLogSchema)
  - Phase 7 photo vault (push notifications use pushSubscription table)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Zod schemas in lib/schemas/*.ts mirror Drizzle table columns for server-side validation"
    - "Dexie schema versions are monotonically increasing; all prior stores redeclared in each version"
    - "Client-generated UUIDs (crypto.randomUUID()) used as PKs for idempotent offline sync"
    - "Decimal values stored as strings in Zod schema to match Drizzle decimal column type"

key-files:
  created:
    - lib/schemas/log.ts
    - tests/log-schemas.test.ts
    - tests/log-actions.test.ts
    - tests/log-sync.test.ts
  modified:
    - lib/schema.ts
    - lib/offline-db.ts

key-decisions:
  - "editLogSchema uses logGroupDate (datetime) rather than logId UUID to identify the session — matches D-04 single-session-per-day constraint"
  - "quantity in triggerEntrySchema stored as string (not number) to match Drizzle decimal column representation"
  - "PendingSyncLog exported as interface (not type alias) for Dexie EntityTable compatibility"
  - "notificationCadence defaults to 'daily' to opt users in passively; lastNotifiedAt tracks when to next send"

patterns-established:
  - "Wave 0 TDD pattern: failing test first, then minimal implementation to pass (RED-GREEN cycle)"
  - "Todo stubs in test files serve as living spec for future plan implementations"

requirements-completed: [LOG-01, LOG-02, LOG-09]

# Metrics
duration: 3min
completed: 2026-04-13
---

# Phase 4 Plan 01: Foundation Schemas, DB Extensions, and Dexie v3 Summary

**Zod validation schemas (symptomEntry/triggerEntry/submitLog/editLog), pushSubscription Drizzle table, profile notification columns, and Dexie v3 pendingSyncLogs store — all data contracts for Phase 4 downstream plans**

## Performance

- **Duration:** 3 min
- **Started:** 2026-04-13T16:03:49Z
- **Completed:** 2026-04-13T16:05:50Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Created lib/schemas/log.ts with 7 exports: 4 Zod schemas + 3 enum schemas, with 21 passing test assertions
- Extended lib/schema.ts with pushSubscription table (Web Push storage) and notificationCadence/lastNotifiedAt on profile
- Upgraded lib/offline-db.ts to Dexie v3 with pendingSyncLogs sync outbox store (v1/v2 blocks untouched)
- Created Wave 0 test scaffolds: log-schemas.test.ts (real assertions), log-actions.test.ts and log-sync.test.ts (todo stubs)

## Task Commits

Each task was committed atomically:

1. **Task 1: Zod validation schemas and Wave 0 test scaffolds** - `856c572` (feat, TDD)
2. **Task 2: Drizzle schema extensions and Dexie v3 upgrade** - `9e6dd8e` (feat)

**Plan metadata:** (see final metadata commit)

_Note: TDD tasks may have multiple commits (test -> feat -> refactor). Task 1 used RED-GREEN cycle._

## Files Created/Modified
- `lib/schemas/log.ts` - Zod schemas: symptomEntrySchema, triggerEntrySchema, submitLogSchema, editLogSchema, bodyRegionEnum, triggerTypeEnum, productEventEnum
- `lib/schema.ts` - Added pushSubscription table with push_sub_user_idx; notificationCadence and lastNotifiedAt on profile
- `lib/offline-db.ts` - PendingSyncLog interface, pendingSyncLogs EntityTable property, Dexie version(3) block
- `tests/log-schemas.test.ts` - 21 assertions covering all schema validation rules
- `tests/log-actions.test.ts` - Todo stubs for submitLog/editLog/deleteLog server actions
- `tests/log-sync.test.ts` - Todo stubs for flushSyncQueue behavior

## Decisions Made
- editLogSchema uses `logGroupDate: z.string().datetime()` (not a UUID) to identify the log session to edit, matching the plan's D-04 single-session-per-day design
- `quantity` kept as `z.string().optional()` in triggerEntrySchema to match Drizzle's decimal column (avoids float precision issues)
- `PendingSyncLog` exported as `interface` (not `type`) for compatibility with Dexie's EntityTable generic
- No `drizzle-kit push` run — schema push is deferred to the final blocking plan (04-07) per plan instructions

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All downstream plans (04-02 through 04-07) can now import from `@/lib/schemas/log` without any foundation work
- lib/offline-db.ts pendingSyncLogs store ready for the sync queue implementation in 04-03
- Drizzle schema has pushSubscription table defined — will be migrated in 04-07 (blocking schema push plan)
- Wave 0 test stubs in log-actions.test.ts and log-sync.test.ts will be filled in by 04-02 and 04-03

---
*Phase: 04-symptom-trigger-logging*
*Completed: 2026-04-13*
