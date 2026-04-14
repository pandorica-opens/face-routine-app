---
phase: 03-routine-product-catalog
plan: "03"
subsystem: ui
tags: [react-hook-form, zod, vaul, radix-ui, swipe-gesture, routine-management]

requires:
  - phase: 03-routine-product-catalog
    plan: "02"
    provides: Zod schemas for routine step mutations (editStepSchema, addStepSchema)

provides:
  - RoutineEditForm: inline edit form with react-hook-form + zodResolver
  - RoutineConfirmDialog: pause (Dialog) + remove (AlertDialog) confirmation dialogs
  - Extended RoutineStepCard: swipe-to-reveal + inline edit + paused state + affiliate badge
  - RoutineAddSheet: vaul Drawer bottom sheet for adding a step per AM/PM tab
  - Updated RoutineTabs: mutation callback props, empty state, RoutineAddSheet per tab

affects:
  - 03-04-routine-mutations (wires TanStack Query hooks to these callback props)

tech-stack:
  added:
    - vaul@1.1.2 (installed — bottom-sheet Drawer primitive)
    - "@radix-ui/react-dialog@1.1.15" (installed — pause confirmation Dialog)
    - "@radix-ui/react-alert-dialog@1.1.15" (installed — remove confirmation AlertDialog)
    - "@tanstack/react-query@5.99.0" (installed — required by providers.tsx, used in Plan 04)
  patterns:
    - Swipe-to-reveal via CSS transform + pointer events (no gesture library)
    - Inline edit expansion via isEditing state toggle on card body click
    - Callback-prop pattern: mutation functions passed as props, wired to TanStack Query in Plan 04
    - Confirmation dialog gate: pause uses Dialog (non-destructive), remove uses AlertDialog (destructive)

key-files:
  created:
    - components/routine/routine-edit-form.tsx
    - components/routine/routine-confirm-dialog.tsx
    - components/routine/routine-add-sheet.tsx
    - lib/schemas/routine.ts
  modified:
    - components/routine/routine-step-card.tsx
    - components/routine/routine-tabs.tsx
    - app/(app)/page.tsx

key-decisions:
  - "CSS transform + pointer events for swipe — no external gesture library needed for this use case"
  - "Dialog for pause (non-destructive), AlertDialog for remove (destructive) — per Radix UI semantics"
  - "Callback prop pattern: all mutation callbacks (onEdit, onAdd, onPause, onRemove, onResume) are optional props — no-ops when not wired yet"
  - "lib/schemas/routine.ts created as deviation fix — was missing from repo despite being referenced in Plan 02"

patterns-established:
  - "Swipe-to-reveal: swipeOffset state + pointer capture + snap thresholds (80px trigger, 160px full reveal)"
  - "Inline edit: isEditing toggle gated by isRevealed check — tap on revealed card dismisses swipe instead of editing"
  - "Paused step: opacity-50 on card container, category label replaced with Paused span"
  - "Empty state: centered text-sm heading + body, py-8, shown when filtered step array length === 0"

requirements-completed: [REC-03, REC-04, REC-05, REC-06]

duration: 15min
completed: "2026-04-13"
---

# Phase 03 Plan 03: Routine Management UI Components Summary

**Swipe-to-reveal step card with inline edit, vaul bottom-sheet add flow, and pause/remove confirmation dialogs — all accepting mutation callbacks as props**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-04-13T10:00:00Z
- **Completed:** 2026-04-13T10:13:03Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- RoutineEditForm with react-hook-form + zodResolver(editStepSchema), three fields (productName, productCategory select, instructions), Save/Discard CTAs
- RoutineConfirmDialog with exact UI spec copy for both pause ("Pause this step?" / "Keep step" / "Pause step") and remove ("Remove this step?" / "Don't remove" / "Remove step") flows
- RoutineStepCard extended with: swipeOffset + pointer events for swipe-to-reveal, isEditing inline expansion, paused state (opacity-50 + "Paused" label), affiliate badge, mutation callbacks
- RoutineAddSheet vaul Drawer bottom sheet with "Add morning step" / "Add evening step" heading, addStepSchema validation
- RoutineTabs updated with per-tab RoutineAddSheet, empty state "No steps yet", all mutation callback props threaded through to cards

## Task Commits

1. **Task 1: RoutineEditForm and RoutineConfirmDialog** - `5309072` (feat)
2. **Task 2: RoutineStepCard + RoutineAddSheet + RoutineTabs** - `6ba2133` (feat)

## Files Created/Modified

- `components/routine/routine-edit-form.tsx` — Inline edit form, react-hook-form + Zod, Save/Discard
- `components/routine/routine-confirm-dialog.tsx` — Pause (Dialog) and remove (AlertDialog) confirmations
- `components/routine/routine-step-card.tsx` — Extended: swipe-to-reveal, inline edit, paused state, affiliate badge
- `components/routine/routine-add-sheet.tsx` — vaul Drawer bottom sheet for adding steps
- `components/routine/routine-tabs.tsx` — Updated: RoutineAddSheet per tab, empty state, mutation props
- `lib/schemas/routine.ts` — Created missing Zod schemas (editStepSchema, addStepSchema, productCategoryEnum)
- `app/(app)/page.tsx` — Updated local RoutineStep interface with status/pausedAt/affiliate fields

## Decisions Made

- CSS transform + pointer events for swipe (no library) — sufficient for this use case, upgradeable to react-swipeable if iOS Safari issues arise in testing
- Dialog for pause (non-destructive semantic), AlertDialog for remove (destructive semantic) — matches Radix UI intent
- All mutation callbacks are optional props defaulting to no-ops — components are fully renderable without Plan 04 wiring

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Missing lib/schemas/routine.ts in main repo**
- **Found during:** Task 1 (RoutineEditForm imports editStepSchema)
- **Issue:** `lib/schemas/routine.ts` existed in worktree git history but not in main repo's working tree. TypeScript could not resolve `@/lib/schemas/routine`.
- **Fix:** Created `lib/schemas/routine.ts` with productCategoryEnum, editStepSchema, addStepSchema, stepIdSchema, and exported types matching the schema defined in Plan 02's context
- **Files modified:** lib/schemas/routine.ts (created)
- **Verification:** `npx tsc --noEmit` exits 0
- **Committed in:** 6ba2133 (Task 2 commit)

**2. [Rule 3 - Blocking] Missing npm packages (vaul, @radix-ui/react-dialog, @radix-ui/react-alert-dialog, @tanstack/react-query)**
- **Found during:** Task 1 verification — TypeScript reported module not found for all four packages
- **Issue:** Packages in package.json but not installed in node_modules
- **Fix:** Ran `npm install` from project root
- **Files modified:** package-lock.json (updated)
- **Verification:** `npx tsc --noEmit` exits 0 after install
- **Committed in:** 5309072 (Task 1 commit — packages installed as part of task)

**3. [Rule 1 - Bug] app/(app)/page.tsx RoutineStep interface out of sync**
- **Found during:** Task 2 verification
- **Issue:** page.tsx had a local RoutineStep interface missing status, pausedAt, affiliateUrl, affiliateExpiry, affiliateFallbackUrl — TypeScript error TS2719 (incompatible RoutineStep types)
- **Fix:** Added the five missing fields to page.tsx's local RoutineStep interface
- **Files modified:** app/(app)/page.tsx
- **Verification:** `npx tsc --noEmit` exits 0
- **Committed in:** 6ba2133 (Task 2 commit)

---

**Total deviations:** 3 auto-fixed (2 blocking, 1 bug)
**Impact on plan:** All auto-fixes necessary for build correctness. No scope creep.

## Issues Encountered

- TypeScript strict mode required explicit `(cat: string)` annotation on `.options.map()` callback — zod v4 enum options tuple type doesn't propagate string type through `.map()` without annotation in strict mode

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- All five component files exist with correct interfaces and exact UI spec copy
- All mutation callbacks are optional props (onEdit, onAdd, onPause, onRemove, onResume) — Plan 04 wires TanStack Query useMutation to these
- TypeScript passes cleanly with `npx tsc --noEmit`
- RoutineTabs is the single composition root — Plan 04 only needs to update the steps data source and add mutation callbacks at the RoutineTabs call site

---
*Phase: 03-routine-product-catalog*
*Completed: 2026-04-13*
