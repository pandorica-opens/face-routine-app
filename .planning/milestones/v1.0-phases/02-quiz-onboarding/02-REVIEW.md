---
phase: 02-quiz-onboarding
reviewed: 2026-04-11T00:00:00Z
depth: standard
files_reviewed: 18
files_reviewed_list:
  - app/quiz/page.tsx
  - components/quiz/quiz-wizard.tsx
  - components/quiz/quiz-step-conditions.tsx
  - components/quiz/quiz-step-skin-type.tsx
  - components/quiz/quiz-step-lifestyle.tsx
  - components/quiz/quiz-step-products.tsx
  - components/quiz/quiz-midpoint-preview.tsx
  - components/routine/routine-tabs.tsx
  - components/routine/routine-step-card.tsx
  - lib/recommendation-engine.ts
  - lib/actions/quiz.ts
  - lib/schemas/quiz.ts
  - lib/offline-db.ts
  - app/(app)/page.tsx
  - app/api/routine/[userId]/route.ts
  - tests/recommendation-engine.test.ts
  - tests/quiz-schema.test.ts
  - vitest.config.ts
findings:
  critical: 0
  warning: 5
  info: 5
  total: 10
status: issues_found
---

# Phase 02: Code Review Report

**Reviewed:** 2026-04-11T00:00:00Z
**Depth:** standard
**Files Reviewed:** 18
**Status:** issues_found

## Summary

The quiz onboarding implementation is well-structured overall. Authentication is properly enforced on both the page and the API route. The server action correctly reads userId from the session rather than from the client payload, and applies server-side Zod validation before any database writes. The recommendation engine is pure and well-tested. The offline caching strategy (IndexedDB via Dexie) is sound.

Five warnings were found, all in the client wizard layer. None are security issues. The most notable are: (1) the client submits unvalidated `Partial<QuizAnswers>` without a pre-submit guard, relying entirely on the server to reject invalid states — this will work, but error feedback is deferred to a round-trip; (2) the offline cache stores pre-validation client answers rather than the server-validated copy; and (3) a dead `onSkip` prop leaks through the conditions step interface. Five info-level style/consistency items round out the report.

---

## Warnings

### WR-01: No client-side pre-submit validation — incomplete answers cast silently to `QuizAnswers`

**File:** `components/quiz/quiz-wizard.tsx:80`

**Issue:** `handleSubmit` casts `answers` (typed as `Partial<QuizAnswers>`) to `QuizAnswers` with `as QuizAnswers` and sends it directly to the server action. If a user somehow reaches step 6 with `skinType` undefined (e.g., via sessionStorage draft restore that was truncated), the server Zod parse will reject it — but the user gets a toast-based error with a field path like `"skinType: Required"` after a full network round-trip. A pre-submit guard on the client would catch this immediately and navigate back to the relevant step.

**Fix:**
```typescript
async function handleSubmit() {
  // Guard: ensure required fields are present before calling the server
  if (!answers.skinType) {
    toast.error('Please select your skin type before continuing.');
    setStep(2);
    return;
  }
  if (!answers.conditionTags || answers.conditionTags.length === 0) {
    toast.error('Please select at least one skin condition before continuing.');
    setStep(1);
    return;
  }
  setIsSubmitting(true);
  // ... rest of handleSubmit unchanged
}
```

---

### WR-02: Offline cache stores pre-validation client answers, not server-validated copy

**File:** `components/quiz/quiz-wizard.tsx:99`

**Issue:** `saveQuizAnswersOffline(userId, answers)` saves the original `Partial<QuizAnswers>` object that was passed to the server action. The server may have coerced or stripped fields during `quizAnswersSchema.parse()` (e.g., a `stressLevel` of `5.7` passes the lifestyle component's `parseFloat` check but could be stored as a float). The offline copy diverges from what was actually persisted server-side. If the offline answers are ever used to re-hydrate the quiz, the data will be from the raw client state rather than the canonical server-parsed version.

**Fix:** The server action already returns `steps` — extend `QuizResult` to also return the parsed answers, and save those instead:

In `lib/actions/quiz.ts`, add `answers: answers` to the success return (where `answers` is the Zod-parsed value from line 41).

In `quiz-wizard.tsx`, replace line 99:
```typescript
// Before
await saveQuizAnswersOffline(userId, answers);

// After — use the server-validated answers
await saveQuizAnswersOffline(userId, result.answers);
```

---

### WR-03: `analytics.quizStarted()` fires again when restoring a draft

**File:** `components/quiz/quiz-wizard.tsx:49`

**Issue:** `analytics.quizStarted()` is called unconditionally inside the mount `useEffect`, after the draft restore logic. If a user has a saved draft (step > 0), the event fires again on page reload, producing duplicate "quiz started" events in PostHog. The analytics event should only fire for genuinely new quiz sessions.

**Fix:**
```typescript
useEffect(() => {
  try {
    const draft = sessionStorage.getItem(DRAFT_KEY);
    if (draft) {
      const parsed = JSON.parse(draft) as { step?: number; answers?: Partial<QuizAnswers> };
      if (parsed.answers) setAnswers(parsed.answers);
      if (typeof parsed.step === 'number' && parsed.step > 0) {
        setStep(parsed.step);
        return; // Resuming draft — do NOT fire quizStarted again
      }
    }
  } catch {
    // Ignore parse errors
  }
  analytics.quizStarted(); // Only fires for fresh sessions
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);
```

---

### WR-04: Spurious analytics event fires for the loading pseudo-step

**File:** `components/quiz/quiz-wizard.tsx:63-66`

**Issue:** The step analytics effect fires `analytics.quizStepCompleted(step, TOTAL_STEPS)` whenever `step > 0 && step <= TOTAL_STEPS`. With `TOTAL_STEPS = 7`, step 7 is the loading/submitting state (rendered by `step > TOTAL_STEPS` at line 280 — wait, `step > 7` means step 8+). Actually step 7 IS within the `<= TOTAL_STEPS` condition and IS rendered as loading when `step > TOTAL_STEPS` is false — but step 7 is never reached via normal flow because the review step (step 6) calls `handleSubmit` directly rather than `goNext`. However, `goNext` has a cap of `TOTAL_STEPS + 1 = 8`, and the progress bar shows at `step <= TOTAL_STEPS` (step 7 would show progress). The analytics condition at step 7 fires `quizStepCompleted(7, 7)` — a 100% progress event — which is misleading since step 7 isn't a real interactive step. This is dead but confusing.

**Fix:** Tighten the analytics condition to only fire for the interactive steps (0 through 6):
```typescript
useEffect(() => {
  if (step > 0 && step < TOTAL_STEPS) {
    analytics.quizStepCompleted(step, TOTAL_STEPS);
  }
}, [step]);
```

---

### WR-05: `fieldErrors` first entry indexing without empty-array guard

**File:** `components/quiz/quiz-wizard.tsx:87-89`

**Issue:** The toast for field errors does `result.fieldErrors[firstField][0]`. If the server ever returns a `fieldErrors` map where a key maps to an empty array (not expected from current server code, but not structurally prevented by the `QuizResult` type), this renders `undefined` in the toast message — e.g., `"skinType: undefined"`.

**Fix:**
```typescript
const firstField = Object.keys(result.fieldErrors)[0];
const firstMessage = result.fieldErrors[firstField]?.[0] ?? 'Invalid value';
toast.error(`${firstField}: ${firstMessage}`);
```

---

## Info

### IN-01: `onSkip` prop declared in `StepProps` but unused in `QuizStepConditions`

**File:** `components/quiz/quiz-step-conditions.tsx:10-13`

**Issue:** The `StepProps` interface includes `onSkip: () => void`, and the wizard passes it (line 169 of `quiz-wizard.tsx`). However, `QuizStepConditions` does not destructure or use `onSkip` — it enforces selection and has no Skip button. The prop is dead code. The same interface is shared by `QuizStepSkinType` (also no Skip button), which has the same issue.

**Fix:** Either remove `onSkip` from the shared interface and the call sites, or create a narrower interface for steps that don't support skipping:
```typescript
// Narrow interface for required steps
interface RequiredStepProps {
  onComplete: (data: Partial<QuizAnswers>) => void;
  onBack: () => void;
  defaultValues?: Partial<QuizAnswers>;
}
```

---

### IN-02: `generateRoutine` parameter typed as `string` instead of `SkinType`

**File:** `lib/recommendation-engine.ts:264`

**Issue:** The function signature is `generateRoutine(skinType: string, conditions: string[])`. The engine falls back gracefully on unknown skin types, but the loose type allows any string at compile time. Since all call sites already use the `SkinType` enum, tightening the signature catches future misuse at compile time and makes the API contract explicit.

**Fix:**
```typescript
import type { SkinType, SkinCondition } from '@/lib/schemas/quiz';

export function generateRoutine(skinType: SkinType | string, conditions: (SkinCondition | string)[]): StepTemplate[] {
```
Or simply import the types and use them directly if the engine is allowed to depend on the schema.

---

### IN-03: Temporary step IDs stored in IndexedDB cache

**File:** `lib/actions/quiz.ts:119`

**Issue:** The server action returns `id: \`temp-${i}\`` for each step, which the client stores in IndexedDB as part of `cacheRoutineOffline`. When the cached routine is displayed offline, the step IDs are `temp-0`, `temp-1`, etc. — these are used as React keys in `RoutineTabs` (line 51), which works correctly but could cause confusion in future code that assumes step IDs are real database UUIDs.

**Fix:** Either fetch the actual inserted step IDs using `.returning()` in the `db.insert(routineStep)` call, or document clearly that cached step IDs are ephemeral:
```typescript
// In lib/actions/quiz.ts — use .returning() to get real IDs
const insertedSteps = await db.insert(routineStep).values(...).returning();

return {
  success: true,
  routineId: newRoutine.id,
  steps: insertedSteps,
};
```

---

### IN-04: Double cast in home page steps length check

**File:** `app/(app)/page.tsx:44`

**Issue:** `(data.steps as unknown[]).length` casts `data.steps` to `unknown[]` solely to check `.length`. This suggests the TypeScript type of `data.steps` from `useRoutineOffline` is not strongly typed, requiring an escape hatch. If `data.steps` is actually `unknown` from the offline cache path, the cast silently succeeds even for non-array values.

**Fix:** Widen the type check defensively:
```typescript
const hasRoutine = Array.isArray(data?.steps) && (data.steps as RoutineStep[]).length > 0;
```
This avoids the `as unknown[]` cast and correctly handles the case where `data.steps` is `undefined` or not an array (e.g., corrupt IndexedDB data).

---

### IN-05: `console.error` left in production path

**File:** `components/quiz/quiz-wizard.tsx:122`

**Issue:** `console.error('Quiz submission failed:', error)` is called on the unexpected error path. In production, this leaks internal error details to the browser console.

**Fix:** Route the error through the analytics/monitoring layer or suppress it in production:
```typescript
} catch (error) {
  if (process.env.NODE_ENV === 'development') {
    console.error('Quiz submission failed:', error);
  }
  toast.error('Something went wrong. Please try again.');
  setIsSubmitting(false);
}
```

---

_Reviewed: 2026-04-11T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
