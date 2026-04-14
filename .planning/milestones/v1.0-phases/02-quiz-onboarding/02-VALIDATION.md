---
phase: 02
slug: quiz-onboarding
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-04-11
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (installed in Plan 02-01 Wave 0) |
| **Config file** | `vitest.config.ts` (created in Plan 02-01 Task 1) |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run && npm run lint:clinical` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run && npm run lint:clinical`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | QUIZ-03, QUIZ-04 | T-02-01 | Zod schema rejects invalid skinType/conditionTags enum values | unit | `npx tsx -e "import { quizAnswersSchema } from './lib/schemas/quiz'; quizAnswersSchema.parse({ skinType: 'invalid', conditionTags: [] })"` | Wave 0 gap | pending |
| 02-01-02 | 01 | 1 | QUIZ-09 | T-02-02 | Dexie v2 does not break v1 stores; existingProducts capped at 20 | smoke | `grep -n "version(2)" lib/offline-db.ts && grep -n "version(1)" lib/offline-db.ts` | Wave 0 gap | pending |
| 02-02-01 | 02 | 2 | QUIZ-01, QUIZ-02, QUIZ-07 | T-02-03, T-02-05 | Auth guard redirects unauthenticated users; /quiz not in publicPaths | integration | `grep -c "auth.api.getSession" app/quiz/page.tsx && grep -c "redirect" app/quiz/page.tsx` | Wave 0 gap | pending |
| 02-02-02 | 02 | 2 | QUIZ-03, QUIZ-04, QUIZ-05, QUIZ-06 | T-02-04 | Quiz answers stay in local state until submission | build | `npm run build 2>&1 \| tail -5` | Wave 0 gap | pending |
| 02-03-01 | 03 | 2 | REC-07, REC-08 | T-02-06 | Clinical language lint passes; no banned words in recommendation copy | unit | `npx vitest run tests/recommendation-engine.test.ts --reporter=verbose` | Wave 0 gap | pending |
| 02-03-02 | 03 | 2 | QUIZ-08 | T-02-07 | Static mock data only; no user data in preview | build | `npm run build 2>&1 \| tail -5` | exists (static) | pending |
| 02-04-01 | 04 | 3 | QUIZ-09, REC-01, REC-02 | T-02-08, T-02-09, T-02-10 | Server Action validates via Zod parse; userId from session not client; DoS limits enforced by schema | integration | `grep -c "quizAnswersSchema.parse" lib/actions/quiz.ts && grep -c "session.user.id" lib/actions/quiz.ts` | Wave 0 gap | pending |
| 02-04-02 | 04 | 3 | REC-01 | T-02-11 | API route checks session userId matches param | integration | `grep -c "routineStep" app/api/routine/*/route.ts` | exists | pending |
| 02-05-01 | 05 | 4 | REC-01, REC-02, REC-08 | T-02-12, T-02-13 | Instructions from engine only (not user input); clinical lint enforced | build | `npm run build && npm run lint:clinical` | exists | pending |
| 02-05-02 | 05 | 4 | — | — | N/A (human checkpoint) | manual | `npx vitest run && npm run lint:clinical && npm run build` | — | pending |

*Status: pending -- all tasks awaiting execution*

---

## Wave 0 Requirements

- [x] `vitest.config.ts` -- framework setup (Plan 02-01, Task 1)
- [x] `vitest`, `@vitejs/plugin-react` -- dev dependencies (Plan 02-01, Task 1)
- [ ] `tests/recommendation-engine.test.ts` -- covers REC-07 (Plan 02-03, Task 1 TDD)
- [ ] `lib/schemas/quiz.ts` -- Zod schema enables validation tests (Plan 02-01, Task 1)

*Wave 0 is covered by Plan 02-01 (infrastructure) and Plan 02-03 (TDD test creation).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Quiz completable in under 3 minutes | QUIZ-01 | Timing is subjective/UX | Complete quiz end-to-end, time it |
| Progress indicator visually correct | QUIZ-02 | Visual verification | Check step counter matches position |
| Midpoint preview motivates completion | QUIZ-08 | UX/visual | Verify preview card renders at step 4 |
| Full end-to-end flow | QUIZ-09, REC-01 | Integration across all plans | Plan 02-05 Task 2 (checkpoint:human-verify) |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
