---
phase: 02-quiz-onboarding
plan: 05
subsystem: ui
tags: [react, shadcn, tabs, routine, wellness-badge, offline]

# Dependency graph
requires:
  - phase: 02-quiz-onboarding
    provides: useRoutineOffline hook, RoutineData shape, offline cache, home page placeholder
  - phase: 01-foundation
    provides: WellnessBadge component (PRIV-05), shadcn Tabs/Badge/Card components
provides:
  - RoutineStepCard component — step display with number, productName, productCategory, instructions
  - RoutineTabs component — AM/PM tab view with Starting point badge and WellnessBadge
  - Home page fully wired to render RoutineTabs from real routine data
affects: [03-progress-tracking, ui, routine-display]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Routine display uses shadcn Tabs for AM/PM split"
    - "WellnessBadge always rendered on recommendation surfaces (PRIV-05)"
    - "Steps cast from unknown[] to RoutineStep[] at render boundary"

key-files:
  created:
    - components/routine/routine-step-card.tsx
    - components/routine/routine-tabs.tsx
  modified:
    - app/(app)/page.tsx

key-decisions:
  - "Starting point badge (REC-08) placed inline in the header row alongside the routine title"
  - "WellnessBadge rendered in compact variant on routine display surface per PRIV-05"
  - "Steps sorted by order within each AM/PM filter — deterministic display order"

patterns-established:
  - "RoutineStep type defined locally in component files — not a shared type yet (quiz phase scope)"
  - "Offline cache banner shown conditionally above RoutineTabs when source === cache"

requirements-completed: [REC-01, REC-02, REC-08, QUIZ-08]

# Metrics
duration: 15min
completed: 2026-04-11
---

# Phase 02 Plan 05: Routine Display Components Summary

**AM/PM routine tabs with RoutineStepCard and RoutineTabs, Starting point framing badge (REC-08), WellnessBadge (PRIV-05), and home page fully wired to real routine data**

## Performance

- **Duration:** 15 min
- **Started:** 2026-04-11T00:00:00Z
- **Completed:** 2026-04-11T00:15:00Z
- **Tasks:** 1 of 2 completed (Task 2 is human-verify checkpoint — awaiting verification)
- **Files modified:** 3

## Accomplishments
- Created RoutineStepCard rendering step number, productName, productCategory, and instructions
- Created RoutineTabs with shadcn Tabs (AM/PM), "Starting point based on your quiz answers" badge per REC-08, and WellnessBadge per PRIV-05
- Replaced home page placeholder with full RoutineTabs rendering from useRoutineOffline data
- Offline cache banner preserved above RoutineTabs when source === 'cache'
- TypeScript type-check passes with no errors

## Task Commits

1. **Task 1: Routine display components and home page integration** - `bb735f9` (feat)
2. **Task 2: Verify full quiz-to-routine end-to-end flow** - PENDING (checkpoint:human-verify)

## Files Created/Modified
- `components/routine/routine-step-card.tsx` - Single step card with step number, product name, category, and instructions
- `components/routine/routine-tabs.tsx` - AM/PM tab view with Starting point badge and WellnessBadge
- `app/(app)/page.tsx` - Home page updated to render RoutineTabs instead of placeholder

## Decisions Made
- Starting point badge uses shadcn `Badge` with `variant="outline"` placed inline alongside routine title — keeps framing visible without dominating layout
- WellnessBadge rendered in default compact variant on routine surface per PRIV-05 requirement
- RoutineStep type defined locally in component files (not a global shared type) — scoped to quiz/routine phase

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
- `npm run build` fails due to pre-existing network issues (Google Fonts fetch, serwist route config) — not caused by this plan's changes. TypeScript type-check passes clean with `npx tsc --noEmit`.

## Checkpoint: Human Verification Required

**Task 2 is a `checkpoint:human-verify` gate.** The following needs manual verification:

- Quiz UI: 8 steps, progress indicator, skip affordance, midpoint preview
- Server Action: profile save, routine generation, DB persistence
- Routine display: AM/PM tabs, step cards, "Starting point" badge, wellness badge visible
- Guards: auth redirect, quiz completion redirect, IndexedDB persistence
- Tests: `npx vitest run` passes, `npm run lint:clinical` passes, `npm run build` passes
- Full flow completes in under 3 minutes
- Quiz is not re-prompted after completion

## Known Stubs
None - RoutineTabs renders real data from useRoutineOffline. No hardcoded placeholders remain.

## Threat Surface Scan
No new network endpoints, auth paths, or schema changes introduced. New UI components only consume data already fetched by useRoutineOffline from /api/routine/[userId]. React auto-escaping mitigates XSS from instructions text (T-02-13: clinical lint enforced at build time via existing lint:clinical script).

## Next Phase Readiness
- Routine display is complete and ready for Phase 3 progress tracking
- RoutineStepCard and RoutineTabs can be extended for product link integration (affiliate URLs already in schema)
- Human verification of end-to-end quiz flow still pending (Task 2 checkpoint)

---
*Phase: 02-quiz-onboarding*
*Completed: 2026-04-11*
