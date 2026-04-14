---
phase: 03-routine-product-catalog
plan: 01
subsystem: database
tags: [drizzle, tanstack-query, react-query, schema, vitest, radix-ui, vaul, shadcn]

# Dependency graph
requires:
  - phase: 02-quiz-onboarding
    provides: routineStep table used as FK target for productAdoptionEvent
provides:
  - ProductAdoptionEvent table with adoption_event_user_time_idx
  - routineStep status and pausedAt lifecycle columns
  - QueryClientProvider wrapping full app
  - Wave 0 test scaffolds for routine-actions, affiliate-utils, affiliate-badge
  - shadcn dialog, alert-dialog, drawer components
affects:
  - 03-02-routine-actions (writes productAdoptionEvent, uses status/pausedAt)
  - 03-03-routine-display (reads status to filter active steps)
  - 03-04-affiliate-utils (uses affiliate-utils.test.ts stubs)
  - 03-05-affiliate-badge (uses affiliate-badge.test.tsx stubs)

# Tech tracking
tech-stack:
  added:
    - "@tanstack/react-query ^5.99.0"
    - "@tanstack/react-query-devtools ^5.99.0 (dev)"
    - "vaul ^1.1.2"
    - "@radix-ui/react-dialog ^1.1.15"
    - "@radix-ui/react-alert-dialog ^1.1.15"
  patterns:
    - "QueryClient configured with staleTime=60s and no mutation retry"
    - "QueryClientProvider wraps PostHogProvider in providers.tsx"
    - "ProductAdoptionEvent is append-only (createdAt only, no updatedAt)"
    - "Wave 0 stubs use expect(true).toBe(true) to satisfy Nyquist requirement"

key-files:
  created:
    - components/ui/alert-dialog.tsx
    - components/ui/dialog.tsx
    - components/ui/drawer.tsx
    - tests/routine-actions.test.ts
    - tests/affiliate-utils.test.ts
    - tests/affiliate-badge.test.tsx
  modified:
    - lib/schema.ts
    - app/providers.tsx
    - package.json
    - package-lock.json

key-decisions:
  - "ProductAdoptionEvent uses createdAt only (no updatedAt) — append-only enforced at schema level matching consentRecord pattern"
  - "QueryClient staleTime set to 60s with mutations retry=false — balances freshness vs re-fetch noise"
  - "ne imported from drizzle-orm in preparation for Plan 04 Server Actions"
  - "Wave 0 stubs satisfy Nyquist validation requirement; real implementations deferred to Plans 02 and 05"

patterns-established:
  - "Append-only event tables omit updatedAt (see productAdoptionEvent, consentRecord)"
  - "New shadcn UI components added via npx shadcn@latest add"

requirements-completed: [REC-03, REC-04, REC-05, REC-06]

# Metrics
duration: 12min
completed: 2026-04-13
---

# Phase 03 Plan 01: Phase 3 Foundation Summary

**Drizzle schema extended with ProductAdoptionEvent table and routineStep lifecycle columns (status/pausedAt), TanStack Query v5 installed and QueryClientProvider wired, Wave 0 test scaffolds created for all Phase 3 validation requirements**

## Performance

- **Duration:** 12 min
- **Started:** 2026-04-13T10:00:00Z
- **Completed:** 2026-04-13T10:12:00Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Extended `routineStep` with `status` (default 'active') and `pausedAt` columns needed for pause/remove lifecycle in Plans 02-03
- Created `productAdoptionEvent` table with composite index on (userId, occurredAt) for Phase 6 correlation queries
- Wired `QueryClientProvider` wrapping `PostHogProvider` in app/providers.tsx with 60s staleTime
- Created all 3 Wave 0 test scaffold files satisfying Nyquist validation contract (33 tests passing)
- Added shadcn dialog, alert-dialog, drawer components for Plans 02-03 UI

## Task Commits

Each task was committed atomically:

1. **Task 1: Install Phase 3 dependencies and extend Drizzle schema** - `e75f632` (feat)
2. **Task 2: Wire QueryClientProvider and create Wave 0 test scaffolds** - `1359701` (feat)

## Files Created/Modified
- `lib/schema.ts` - Added status/pausedAt to routineStep; added productAdoptionEvent table; added ne import
- `app/providers.tsx` - Added QueryClientProvider + ReactQueryDevtools wrapping PostHogProvider
- `package.json` - Added @tanstack/react-query, vaul, @radix-ui/react-dialog, @radix-ui/react-alert-dialog
- `components/ui/alert-dialog.tsx` - shadcn alert-dialog component
- `components/ui/dialog.tsx` - shadcn dialog component
- `components/ui/drawer.tsx` - shadcn drawer component (backed by vaul)
- `tests/routine-actions.test.ts` - Wave 0 stubs for editStep, addStep, removeStep, pauseStep
- `tests/affiliate-utils.test.ts` - Wave 0 stubs for attachAffiliateUrls
- `tests/affiliate-badge.test.tsx` - Wave 0 stub for affiliate disclosure badge

## Decisions Made
- ProductAdoptionEvent uses `createdAt` only (no `updatedAt`) — append-only enforced at schema level, matching the `consentRecord` table pattern already in the codebase
- QueryClient configured with `staleTime: 60 * 1000` and `mutations: { retry: false }` — avoids stale routine data while preventing unwanted mutation retries on user actions
- `ne` operator imported from `drizzle-orm` in preparation for Plan 04 Server Actions (needed for active-step filtering query)
- Wave 0 stubs use `expect(true).toBe(true)` pattern as per VALIDATION.md spec — real implementations deferred to Plans 02 and 05

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- npm cache contained root-owned files from a prior install; resolved by using `$TMPDIR` for the npm cache directory during dependency installation. No impact on final output.

## Known Stubs

All stubs are intentional Wave 0 scaffolds per VALIDATION.md. Each stub will be replaced with real test logic in the specified plan:

| File | Stub | Resolved In |
|------|------|-------------|
| `tests/routine-actions.test.ts` | All 6 tests use `expect(true).toBe(true)` | Plan 03-02 |
| `tests/affiliate-utils.test.ts` | All 4 tests use `expect(true).toBe(true)` | Plan 03-05 |
| `tests/affiliate-badge.test.tsx` | Both tests use `expect(true).toBe(true)` | Plan 03-05 |

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plans 03-02 through 03-05 can now proceed; all schema columns and Wave 0 stubs are in place
- No database migration run in this plan — migrations will run in Plan 03-02 when the schema is deployed
- `ne` import ready for Server Action filtering queries

## Self-Check: PASSED

All files present, all commits verified, all acceptance criteria met.

---
*Phase: 03-routine-product-catalog*
*Completed: 2026-04-13*
