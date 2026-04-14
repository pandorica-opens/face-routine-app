---
phase: 03-routine-product-catalog
reviewed: 2026-04-13T00:00:00Z
depth: standard
files_reviewed: 14
files_reviewed_list:
  - app/(app)/page.tsx
  - app/providers.tsx
  - components/routine/routine-add-sheet.tsx
  - components/routine/routine-confirm-dialog.tsx
  - components/routine/routine-edit-form.tsx
  - components/routine/routine-step-card.tsx
  - components/routine/routine-tabs.tsx
  - lib/actions/routine.ts
  - lib/schema.ts
  - lib/schemas/routine.ts
  - lib/hooks/use-routine-offline.ts
  - tests/affiliate-badge.test.tsx
  - tests/affiliate-utils.test.ts
  - tests/routine-actions.test.ts
findings:
  critical: 1
  warning: 6
  info: 3
  total: 10
status: issues_found
---

# Phase 03: Code Review Report

**Reviewed:** 2026-04-13T00:00:00Z
**Depth:** standard
**Files Reviewed:** 14
**Status:** issues_found

Note: `lib/hooks/use-routine-mutations.ts` and `lib/affiliate-utils.ts` were listed in scope but do not exist on disk. They are not counted in `files_reviewed`. Two test files (`tests/affiliate-badge.test.tsx`, `tests/affiliate-utils.test.ts`) reference the missing `lib/affiliate-utils.ts` — the stubs exist but the implementation does not yet.

## Summary

The server actions are well-structured: auth is read from the session (never the client payload), all inputs are Zod-validated before use, and each mutation verifies step ownership before acting. The offline hook handles cancellation and fallback correctly.

Two issues require attention before production: a TOCTOU race in the server actions, and removed steps leaking over the API. Additionally, several patterns erode reliability without being show-stoppers: silent form-submission swallowing in `RoutineTabs`, premature dialog dismissal before async completion, and entirely vacuous test stubs.

---

## Critical Issues

### CR-01: Removed steps returned over API wire — client filter is the only gate

**File:** `app/api/routine/[userId]/route.ts:38-41`
**Issue:** The steps query fetches all steps for a routine with no status filter. Steps with `status = 'removed'` are included in the JSON response and sent to the client. The `RoutineTabs` component filters them out client-side (`components/routine/routine-tabs.tsx:35`), described explicitly as "defense in depth — server should not send them." But the server does send them. A client that bypasses the filter (or a direct API call) sees deleted product data. This also wastes bandwidth proportional to removal history.
**Fix:**
```ts
// app/api/routine/[userId]/route.ts
import { eq, and, asc, ne } from 'drizzle-orm';

steps = await db
  .select()
  .from(routineStep)
  .where(
    and(
      eq(routineStep.routineId, userRoutine.id),
      ne(routineStep.status, 'removed')   // add this filter
    )
  )
  .orderBy(asc(routineStep.order));
```

---

## Warnings

### WR-01: TOCTOU — ownership check and routineId fetch run outside transaction

**File:** `lib/actions/routine.ts:213-231` and `lib/actions/routine.ts:270-290`
**Issue:** In `removeStep` and `pauseStep`, `verifyStepOwnership` is called, then a second DB query fetches `routineId` from `routineStep`, and only then a transaction begins. Between the ownership check and the transaction, a concurrent mutation could delete or reassign the step. The correct fix is to perform ownership verification and the `routineId` fetch inside the transaction, under a row-lock-equivalent (a `FOR UPDATE`-style read, or a single combined query). At minimum, the `routineId` fetch should be inside the transaction so the mutation operates on data that is still consistent with the ownership check.
**Fix:**
```ts
// removeStep / pauseStep — inline ownership + routineId fetch inside the transaction
await db.transaction(async (tx) => {
  // Combine ownership check and routineId fetch in one query inside the tx
  const [step] = await tx
    .select({ routineId: routineStep.routineId })
    .from(routineStep)
    .innerJoin(routine, eq(routineStep.routineId, routine.id))
    .where(and(eq(routineStep.id, stepId), eq(routine.userId, userId)))
    .limit(1);

  if (!step) throw new Error('Step not found or access denied.');

  await ensureRetroactiveIntroducedEvents(tx, step.routineId, userId);
  // ... rest of mutations
});
```

### WR-02: Concurrent addStep can produce duplicate order values

**File:** `lib/actions/routine.ts:157-163` and `lib/schema.ts:67-83`
**Issue:** Inside `addStep`, `max(routineStep.order)` is read within a transaction, but Postgres snapshot isolation (the default) means two concurrent transactions both read the same `maxOrder` and both compute `nextOrder = N + 1`. The resulting two rows have identical `order` values, corrupting the ordering. The `routineStep` table has no unique constraint on `(routineId, order)` to catch this.
**Fix (two-part):**

1. Add a unique constraint to the schema:
```ts
// lib/schema.ts — routineStep table
(t) => [uniqueIndex('routine_step_order_unique').on(t.routineId, t.order)]
```

2. Use `INSERT ... ON CONFLICT` or switch to a sequence/advisory lock approach. At minimum, the unique constraint turns the race into a detectable error instead of silent data corruption.

### WR-03: `RoutineTabs` silently swallows form submissions when `onAdd` is not wired

**File:** `components/routine/routine-tabs.tsx:86` and `components/routine/routine-tabs.tsx:110`
**Issue:** `onAdd ?? (() => {})` provides a no-op fallback when the parent does not pass `onAdd`. A user who fills in the "Add step" form and taps submit gets no feedback — the sheet closes and nothing happens. `HomePage` passes `steps` to `RoutineTabs` but never passes `onAdd`, `onEdit`, `onPause`, `onRemove`, or `onResume`. All five mutation handlers are silently dropped.
**Fix:** Wire the mutation handlers from `app/(app)/page.tsx` through `RoutineTabs`. The missing `lib/hooks/use-routine-mutations.ts` hook (listed in scope but not yet created) is the intended integration point. Until then, remove the no-op fallback and make `onAdd` required, so TypeScript surfaces the gap at compile time:
```ts
// Remove the optional modifier and provide no default fallback:
interface RoutineTabsProps {
  steps: RoutineStep[];
  onEdit: (values: EditStepInput) => void;  // required
  onAdd: (values: AddStepInput) => void;     // required
  onPause: (stepId: string) => void;         // required
  onRemove: (stepId: string) => void;        // required
  onResume: (stepId: string) => void;        // required
}
```

### WR-04: `handleConfirm` dismisses dialog before async mutation resolves

**File:** `components/routine/routine-step-card.tsx:115-123`
**Issue:** `handleConfirm` calls `onPause?.(step.id)` or `onRemove?.(step.id)` (which are async server action calls), then immediately sets `setConfirmAction(null)` and closes the swipe reveal — all synchronously. If the mutation fails, the dialog has already been dismissed and the user sees no error. The `isPending` prop is correctly threaded to the dialog's buttons, but the confirm handler does not wait for the promise.
**Fix:** The `onPause` / `onRemove` callbacks should return a Promise (or the parent mutation hook should keep the dialog open on failure). At minimum, do not call `setConfirmAction(null)` inside `handleConfirm` — instead close the dialog only via the `isPending → false` transition or an explicit success callback:
```ts
// Move dialog close out of handleConfirm; let the parent signal success
function handleConfirm() {
  if (confirmAction === 'pause') {
    onPause?.(step.id);
  } else if (confirmAction === 'remove') {
    onRemove?.(step.id);
  }
  // Do NOT clear confirmAction here — clear it in the onSuccess callback
  // passed down from the mutation hook
}
```

### WR-05: `stepName` prop received but unused — destructured confirmation dialogs name no product

**File:** `components/routine/routine-confirm-dialog.tsx:37`
**Issue:** The `stepName` prop is renamed to `_stepName` (the underscore prefix signals intentional non-use). Neither dialog variant ("Remove this step?" / "Pause this step?") includes the product name in its body text. Users who swipe multiple cards can lose track of which step they are confirming — especially after a mistouch. Including the product name in the confirmation copy is a low-effort safety improvement that also removes a dead prop.
**Fix:**
```tsx
// Remove the underscore prefix and use it in dialog body copy:
stepName,   // not _stepName

// AlertDialogDescription:
<AlertDialogDescription className="text-sm">
  Remove <strong>{stepName}</strong>? Today&apos;s date will be logged. This cannot be undone.
</AlertDialogDescription>
```

### WR-06: Unused import `ne` in `lib/schema.ts`

**File:** `lib/schema.ts:17`
**Issue:** `ne` is imported from `drizzle-orm` at the top of the schema file but is never used within it. `ne` is used in `lib/actions/routine.ts`, which has its own import. This will cause a TypeScript/lint error and indicates a stale import left over from a refactor.
**Fix:**
```ts
// lib/schema.ts — remove ne from the import:
import { pgTable, uuid, text, integer, boolean, timestamp, jsonb, decimal, index, uniqueIndex } from 'drizzle-orm/pg-core';
// Remove: import { ne } from 'drizzle-orm';
```

---

## Info

### IN-01: Stub tests pass vacuously — provide zero coverage

**File:** `tests/affiliate-badge.test.tsx:1-11` and `tests/affiliate-utils.test.ts:1-19`
**Issue:** All assertions in both test files are `expect(true).toBe(true)`. These tests always pass regardless of implementation correctness. The comments acknowledge this ("Stub — implemented in Plan 05") but the stubs should be tracked so they are not forgotten. They currently give a false green signal in CI.
**Fix:** Either delete the stub files until the implementation exists, or use `it.todo(...)` which explicitly marks tests as pending rather than pretending they pass:
```ts
it.todo('should display affiliate badge when affiliateUrl is present');
it.todo('should not render badge when affiliateUrl is null');
```

### IN-02: `use-routine-offline` inner `catch` silently drops IndexedDB errors

**File:** `lib/hooks/use-routine-offline.ts:76`
**Issue:** The inner `catch {}` block (offline fallback within the error handler) discards the IndexedDB error entirely with no logging. If IndexedDB itself is unavailable or corrupted, the user sees the original fetch error — but the actual root cause (IndexedDB failure) is invisible to developers.
**Fix:**
```ts
} catch (idbErr) {
  // Log the IndexedDB failure for debugging; surface the original fetch error to the user
  console.error('[offline-db] getCachedRoutine failed', idbErr);
  setError(err instanceof Error ? err : new Error('Unknown error'));
}
```

### IN-03: `PRODUCT_CATEGORY_LABELS` duplicated across two components

**File:** `components/routine/routine-add-sheet.tsx:19-31` and `components/routine/routine-edit-form.tsx:22-34`
**Issue:** The exact same `PRODUCT_CATEGORY_LABELS` record is defined identically in both components. A change to the category list (adding `eye_cream` display name, for example) must be made in two places.
**Fix:** Extract to a shared constant in `lib/schemas/routine.ts` or a dedicated `lib/constants/product-categories.ts` and import from both components.

---

_Reviewed: 2026-04-13_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
