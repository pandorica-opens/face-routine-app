---
phase: 02-quiz-onboarding
plan: "04"
subsystem: quiz-submission
tags: [server-action, drizzle, recommendation-engine, indexeddb, home-page]
dependency_graph:
  requires: [02-02, 02-03]
  provides: [quiz-submission-pipeline, routine-api-steps, home-page-session-wired]
  affects: [app/(app)/page.tsx, components/quiz/quiz-wizard.tsx, app/api/routine/[userId]/route.ts]
tech_stack:
  added: []
  patterns:
    - "Server Action with typed discriminant result (success | error + fieldErrors)"
    - "Zod ZodError mapping to per-field fieldErrors record"
    - "Drizzle onConflictDoUpdate for profile upsert"
    - "IndexedDB write after Server Action success (dynamic import in client)"
    - "useSession() for real userId in client component"
key_files:
  created:
    - lib/actions/quiz.ts
  modified:
    - app/api/routine/[userId]/route.ts
    - components/quiz/quiz-wizard.tsx
    - app/(app)/page.tsx
decisions:
  - "Server Action imported directly in quiz-wizard.tsx (Option A) — cleaner than prop drilling"
  - "userId always read from session.user.id in Server Action, never from client payload (T-02-08)"
  - "ZodError mapped to structured fieldErrors record so client can display per-field toast messages"
  - "Home page routine display left as intentional stub — full RoutineTabs planned in Plan 05"
metrics:
  duration: "~20 minutes"
  completed_date: "2026-04-12"
  tasks_completed: 2
  files_changed: 4
---

# Phase 02 Plan 04: Quiz Submission Integration Summary

**One-liner:** End-to-end quiz submission pipeline — Server Action validates with Zod, upserts profile, generates routine via rule engine, persists routine + steps to Neon, caches to IndexedDB, and redirects to home; API route now returns populated steps; home page wired to real session userId with quiz CTA.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Server Action for quiz submission + routine generation | f47adeb | lib/actions/quiz.ts, app/api/routine/[userId]/route.ts |
| 2 | Wire quiz wizard submission, midpoint preview, and update home page | b63e92c | components/quiz/quiz-wizard.tsx, app/(app)/page.tsx |

## What Was Built

### Task 1: Server Action + API Route

**`lib/actions/quiz.ts`** — `saveQuizAndGenerateRoutine` Server Action:
- `'use server'` directive, auth check reads `session.user.id` (never from client payload)
- Server-side validation via `quizAnswersSchema.parse(rawAnswers)` with `ZodError` catch
- Structured result type: `{ success: true, routineId, steps }` or `{ success: false, error, fieldErrors? }`
- `ZodError` issues mapped to `fieldErrors: Record<string, string[]>` keyed by `issue.path.join('.')`
- Profile upserted via `db.insert(profile).onConflictDoUpdate({ target: profile.userId, ... })`
- Routine generated via `generateRoutine(answers.skinType, answers.conditionTags)`
- Existing routines deactivated before inserting new active routine
- `routineStep` rows inserted with `order` field

**`app/api/routine/[userId]/route.ts`** — Steps now populated:
- Added `routineStep` import from `@/lib/schema`
- Added `asc` import from `drizzle-orm`
- Queries `routineStep` table ordered by `asc(routineStep.order)` after fetching active routine
- Returns `{ routine, steps, cachedAt }` with real steps instead of empty array

### Task 2: Quiz Wizard + Home Page

**`components/quiz/quiz-wizard.tsx`**:
- Removed `onSubmit` prop — wizard calls Server Action directly
- Added `QuizMidpointPreview` import from `./quiz-midpoint-preview` — rendered at step 4
- Added `saveQuizAndGenerateRoutine` import from `@/lib/actions/quiz`
- `handleSubmit` checks `result.success` discriminant before proceeding
- Displays field-level Zod errors via `toast.error(`${firstField}: ${firstMessage}`)` 
- Falls back to `toast.error(result.error)` when no fieldErrors
- Calls `saveQuizAnswersOffline(userId, answers)` after success (QUIZ-09)
- Calls `cacheRoutineOffline(routineId, userId, ...)` for offline reading
- Calls `analytics.quizCompleted()` on success
- Clears `glowify-quiz-draft` sessionStorage key on success
- Redirects to `/` via `window.location.href`

**`app/(app)/page.tsx`**:
- Now `'use client'` with `useSession()` providing real userId
- `Link href="/quiz"` Start skin quiz button (not disabled)
- Loading skeleton while `useRoutineOffline` resolves
- Branches: no routine → quiz CTA, has routine → routine display placeholder
- Fires `analytics.routineViewed()` when steps exist

## Security Coverage (Threat Register)

| Threat | Disposition | Implementation |
|--------|-------------|----------------|
| T-02-08 Spoofing | mitigated | `session.user.id` used — client payload never trusted |
| T-02-09 Tampering | mitigated | `quizAnswersSchema.parse()` strips unknowns, validates types |
| T-02-10 DoS | mitigated | Zod schema limits: max 20 existingProducts, strings max 100 chars |
| T-02-11 Spoofing | pre-existing | Route-level `session.user.id !== userId → 403` check retained |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

| Stub | File | Line | Reason |
|------|------|------|--------|
| Routine display placeholder text | app/(app)/page.tsx | 53 | Full RoutineTabs component planned in Plan 05 |

This stub is intentional — when a user has a routine, the home page shows "Routine data loaded. Full display built in next plan." The data flow is confirmed working; the visual component is Plan 05's deliverable.

## Self-Check: PASSED

- `lib/actions/quiz.ts` exists: FOUND
- `app/api/routine/[userId]/route.ts` updated: FOUND (routineStep queried)
- `components/quiz/quiz-wizard.tsx` updated: FOUND (QuizMidpointPreview + saveQuizAndGenerateRoutine)
- `app/(app)/page.tsx` updated: FOUND (useSession + Link href="/quiz")
- Commit f47adeb: FOUND
- Commit b63e92c: FOUND
