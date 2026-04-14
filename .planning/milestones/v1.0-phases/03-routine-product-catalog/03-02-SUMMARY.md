---
phase: 03-routine-product-catalog
plan: 02
subsystem: api
tags: [server-actions, drizzle, zod, neon, transactions, product-adoption-events]

requires:
  - phase: 03-01
    provides: ProductAdoptionEvent schema + routineStep status/pausedAt columns installed

provides:
  - editStep Server Action (productName, productCategory, instructions, ownership check)
  - addStep Server Action (creates step + introduced event + retroactive events)
  - removeStep Server Action (sets status=removed + removed event)
  - pauseStep Server Action (sets status=paused + pausedAt + paused event)
  - resumeStep Server Action (clears pause, no event per D-08)
  - lib/schemas/routine.ts: editStepSchema, addStepSchema, stepIdSchema, productCategoryEnum
  - verifyStepOwnership helper (IDOR prevention via join)
  - ensureRetroactiveIntroducedEvents helper (D-08 retroactive event backfill)

affects:
  - 03-03 (routine management UI calls these actions)
  - 03-04 (TanStack Query hooks wrap these actions)
  - 06-trigger-correlation (ProductAdoptionEvent data used for correlation)

tech-stack:
  added: []
  patterns:
    - "Server Action pattern: 'use server' + session auth + Zod validation + ownership check + db.transaction()"
    - "Retroactive event backfill: check count(*) of events before writing new ones"
    - "StepResult union type: { success: true; data? } | { success: false; error; fieldErrors? }"

key-files:
  created:
    - lib/actions/routine.ts
    - lib/schemas/routine.ts
  modified:
    - tests/routine-actions.test.ts

key-decisions:
  - "resumeStep writes no ProductAdoptionEvent per D-08 (continued not actively logged)"
  - "ensureRetroactiveIntroducedEvents fires on first mutation to a routine (addStep, removeStep, pauseStep) to backfill quiz-generated steps"
  - "editStep does NOT call ensureRetroactiveIntroducedEvents — editing product metadata is not a lifecycle event"
  - "rawInput: unknown parameter type on all actions — Zod validates at the action boundary, never trusting caller types"

patterns-established:
  - "Pattern 1: All mutation actions follow auth→validate→ownership→transaction order"
  - "Pattern 2: verifyStepOwnership joins routineStep→routine and checks routine.userId before any mutation"
  - "Pattern 3: ProductAdoptionEvent written atomically in same db.transaction() as step mutation"

requirements-completed: [REC-03, REC-04, REC-05, REC-06]

duration: 12min
completed: 2026-04-13
---

# Phase 03 Plan 02: Routine Step Mutation Server Actions Summary

**Five transactional Server Actions (editStep, addStep, removeStep, pauseStep, resumeStep) with Zod validation, ownership verification, and atomic ProductAdoptionEvent writes using db.transaction()**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-04-13T12:05:00Z
- **Completed:** 2026-04-13T12:12:00Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- Created `lib/schemas/routine.ts` with `editStepSchema`, `addStepSchema`, `stepIdSchema`, and `productCategoryEnum` (11 categories)
- Created `lib/actions/routine.ts` with all 5 Server Actions, each with session auth, Zod validation, and ownership checks
- All mutation actions (addStep, removeStep, pauseStep) use `db.transaction()` to atomically write step mutation + ProductAdoptionEvent
- Implemented `ensureRetroactiveIntroducedEvents` helper that backfills "introduced" events for quiz-generated steps on first mutation (D-08)
- Replaced stub tests in `tests/routine-actions.test.ts` with 7 real Zod schema assertions — all passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Zod validation schemas** - `e645651` (feat)
2. **Task 2: Server Actions + test replacement** - `79a8675` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `lib/schemas/routine.ts` - editStepSchema, addStepSchema, stepIdSchema, productCategoryEnum
- `lib/actions/routine.ts` - editStep, addStep, removeStep, pauseStep, resumeStep Server Actions
- `tests/routine-actions.test.ts` - Replaced stubs with real Zod schema validation tests

## Decisions Made

- `editStep` does NOT call `ensureRetroactiveIntroducedEvents` — editing a step's product metadata is not a lifecycle event and should not trigger retroactive backfill
- `resumeStep` intentionally writes no ProductAdoptionEvent per D-08 ("continued" is not actively logged)
- All Server Action parameters typed as `rawInput: unknown` — Zod validates at the boundary, preventing type confusion at call sites
- Used `Parameters<Parameters<typeof db.transaction>[0]>[0]` to correctly type the transaction callback parameter in `ensureRetroactiveIntroducedEvents`

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Worktree `node_modules` was missing — ran `npm install --cache $TMPDIR/npm-cache` to install dependencies before running TypeScript and tests
- File creation via Write tool used main repo path initially; corrected to worktree path for git staging

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All 5 Server Actions ready for consumption by Plan 03 (routine management UI) and Plan 04 (TanStack Query mutation hooks)
- Zod schemas in `lib/schemas/routine.ts` are importable by UI components for client-side pre-validation
- `productCategoryEnum` exported for use in select/radio inputs in the add/edit forms
- No blockers

---
*Phase: 03-routine-product-catalog*
*Completed: 2026-04-13*
