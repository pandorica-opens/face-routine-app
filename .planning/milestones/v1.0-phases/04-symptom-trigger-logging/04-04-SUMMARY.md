---
phase: 04-symptom-trigger-logging
plan: "04"
subsystem: api
tags: [drizzle, indexeddb, dexie, tanstack-query, offline-sync, server-actions, zod]

# Dependency graph
requires:
  - phase: 04-symptom-trigger-logging
    provides: "lib/schemas/log.ts (submitLogSchema, editLogSchema), lib/offline-db.ts (v3 with pendingSyncLogs)"
provides:
  - "submitLog, editLog, deleteLog Server Actions with auth, Zod validation, IDOR protection"
  - "useLogSync hook — flushes pending IndexedDB entries on online/visibility/mount events"
  - "useLogMutations hook — IndexedDB-first writes + server sync with offline toast"
  - "POST /api/log — batch sync route with idempotent upsert on UUID PK"
affects: [05-progress-graphs, 06-trigger-correlation]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "IndexedDB-first write: write to pendingSyncLogs before server call, mark synced on success"
    - "onConflictDoNothing on UUID PK for idempotent batch sync"
    - "flushSyncQueue triggered on: mount, wasOffline transition, visibilitychange to visible"

key-files:
  created:
    - lib/actions/log.ts
    - lib/hooks/use-log-sync.ts
    - lib/hooks/use-log-mutations.ts
    - app/api/log/route.ts
  modified:
    - tests/log-actions.test.ts
    - tests/log-sync.test.ts

key-decisions:
  - "editLog and deleteLog are online-only operations — no offline edit/delete to avoid conflict complexity"
  - "useLogSync uses isFlushing ref to prevent concurrent flush races"
  - "Zod v4 requires z.record(z.string(), z.unknown()) — two arguments, not one"

patterns-established:
  - "IndexedDB-first pattern: pendingSyncLogs written before server call in useLogMutations"
  - "Offline toast: 'Log saved locally — will sync when you're back online' on navigator.onLine false"
  - "Sync triggers: mount + wasOffline + visibilitychange (three-trigger pattern for mobile PWA)"

requirements-completed: [LOG-08, LOG-09]

# Metrics
duration: 25min
completed: 2026-04-13
---

# Phase 04 Plan 04: Log Submission Pipeline Summary

**Offline-first log submission pipeline: Server Actions with idempotent UUID upsert, IndexedDB outbox, and automatic sync queue flush on connectivity events**

## Performance

- **Duration:** 25 min
- **Started:** 2026-04-13T18:10:00Z
- **Completed:** 2026-04-13T18:35:00Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- submitLog, editLog, deleteLog Server Actions with auth check, Zod validation, and IDOR ownership verification
- useLogSync hook flushing pendingSyncLogs on mount, wasOffline, and visibilitychange events
- useLogMutations hook writing to IndexedDB first (offline-first), then attempting server sync
- POST /api/log batch sync route re-validating all entries server-side with onConflictDoNothing

## Task Commits

Each task was committed atomically:

1. **Task 1: submitLog, editLog, deleteLog Server Actions** - `a0da93a` (feat)
2. **Task 2: useLogSync, useLogMutations, POST /api/log** - `f45fd0b` (feat)

## Files Created/Modified
- `lib/actions/log.ts` - Three Server Actions (submitLog, editLog, deleteLog) with auth + IDOR protection
- `lib/hooks/use-log-sync.ts` - useLogSync hook with flushSyncQueue and pendingCount state
- `lib/hooks/use-log-mutations.ts` - useLogMutations hook with IndexedDB-first write pattern
- `app/api/log/route.ts` - POST batch sync handler with Zod re-validation and idempotent upsert
- `tests/log-actions.test.ts` - Tests for auth rejection, invalid input, and ownership verification
- `tests/log-sync.test.ts` - Tests for flush queue behavior (send, mark synced, skip empty)

## Decisions Made
- editLog and deleteLog are online-only: offline edit/delete would require conflict resolution that is out of scope for MVP; only submitLog is offline-first
- useLogSync uses an isFlushing ref to prevent concurrent flush attempts during rapid visibility/online events
- Zod v4 requires `z.record(z.string(), z.unknown())` with two arguments (caught as TypeScript error, fixed inline)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed z.record() call for Zod v4 API**
- **Found during:** Task 2 (POST /api/log route)
- **Issue:** `z.record(z.unknown())` compiled but TypeScript reported "Expected 2-3 arguments, but got 1" under Zod v4
- **Fix:** Changed to `z.record(z.string(), z.unknown())` — Zod v4 requires explicit key schema
- **Files modified:** app/api/log/route.ts
- **Verification:** `npx tsc --noEmit` no longer reports error for this file
- **Committed in:** f45fd0b (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Minor — Zod v4 API compliance fix. No scope creep.

## Issues Encountered
- Pre-existing TypeScript errors in components/log/ (SubmitLogData export missing from schemas) and UI components (missing module types) — confirmed pre-existing and out of scope for this plan

## Known Stubs
None — all data flows are wired to real Server Actions and IndexedDB.

## Next Phase Readiness
- Log submission pipeline is complete and ready for Plan 05 (log history display)
- useLogMutations is ready to be wired into LogForm (Plan 02/03 form components)
- Sync queue flush is ready; pendingCount can be used to show a badge in the UI

---
*Phase: 04-symptom-trigger-logging*
*Completed: 2026-04-13*
