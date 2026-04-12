---
phase: 02-quiz-onboarding
plan: "01"
subsystem: infrastructure
tags: [vitest, zod, shadcn, dexie, drizzle, schema]
dependency_graph:
  requires: []
  provides:
    - vitest test framework (tests/**/*.test.ts)
    - quizAnswersSchema, skinTypeEnum, skinConditionEnum (lib/schemas/quiz.ts)
    - Dexie v2 with quizAnswers offline store (lib/offline-db.ts)
    - profile.userId uniqueIndex enabling upsert (lib/schema.ts)
    - shadcn UI: tabs, progress, checkbox, radio-group, badge
  affects:
    - lib/offline-db.ts (v2 migration added)
    - lib/schema.ts (uniqueIndex added)
tech_stack:
  added:
    - vitest@4.1.4
    - "@vitejs/plugin-react@6.0.1"
    - "@radix-ui/react-tabs"
    - "@radix-ui/react-progress"
    - "@radix-ui/react-checkbox"
    - "@radix-ui/react-radio-group"
  patterns:
    - Dexie monotonically increasing version blocks (v1 untouched, v2 additive)
    - Zod enum validation matching DB column values exactly
key_files:
  created:
    - vitest.config.ts
    - lib/schemas/quiz.ts
    - tests/quiz-schema.test.ts
    - drizzle/meta/_journal.json
    - drizzle/meta/0000_snapshot.json
    - components/ui/tabs.tsx
    - components/ui/progress.tsx
    - components/ui/checkbox.tsx
    - components/ui/radio-group.tsx
    - components/ui/badge.tsx
  modified:
    - package.json (added test/test:watch scripts, vitest/plugin-react devDeps)
    - lib/offline-db.ts (added v2 block, OfflineQuizAnswers, save/get helpers)
    - lib/schema.ts (added uniqueIndex on profile.userId)
decisions:
  - "Generated drizzle SQL migration is gitignored by project convention; drizzle-kit push applies schema changes from lib/schema.ts directly"
  - "Created tests/quiz-schema.test.ts with 5 tests so vitest exits 0 instead of code 1 (no files found)"
  - "Dexie v2 repeats routines store definition (required by Dexie for continuity)"
metrics:
  duration: "~15 minutes"
  completed_date: "2026-04-12"
  tasks: 2
  files_created: 11
  files_modified: 3
---

# Phase 02 Plan 01: Infrastructure Foundation Summary

**One-liner:** Vitest test framework, quiz Zod schemas with enum validation, Dexie v2 quizAnswers store, and profile.userId unique constraint for upsert-safe server actions.

## What Was Built

### Task 1: Vitest, shadcn components, quiz Zod schemas

- Installed `vitest@4.1.4` and `@vitejs/plugin-react` as dev dependencies
- Created `vitest.config.ts` with React plugin, `node` environment, `@` alias pointing to project root, and `tests/**/*.test.ts` include pattern
- Added `"test": "vitest run"` and `"test:watch": "vitest"` to package.json scripts
- Installed 5 shadcn components: `tabs`, `progress`, `checkbox`, `radio-group`, `badge`
- Created `lib/schemas/quiz.ts` exporting: `quizAnswersSchema`, `QuizAnswers`, `skinConditionEnum`, `skinTypeEnum`, `SkinCondition`, `SkinType`
- Created `tests/quiz-schema.test.ts` with 5 passing tests covering valid input, invalid skinType, empty conditionTags, optional lifestyle fields, and existingProducts size limit

### Task 2: Dexie v2 migration and profile.userId unique constraint

- Added `OfflineQuizAnswers` interface to `lib/offline-db.ts`
- Added `quizAnswers!: EntityTable<OfflineQuizAnswers, 'userId'>` property to GlowifyDB class
- Added `this.version(2).stores({...})` block AFTER the untouched v1 block, adding `quizAnswers` store
- Added `saveQuizAnswersOffline()` and `getQuizAnswersOffline()` helper functions
- Updated `lib/schema.ts` to import `uniqueIndex` from `drizzle-orm/pg-core`
- Added `uniqueIndex('profile_user_id_unique').on(t.userId)` to profile table constraints
- Generated Drizzle migration (gitignored per project convention; drizzle-kit push applies from schema)

## Verification Results

- `npx vitest run` — 5 tests passed (1 file)
- All 5 shadcn components confirmed present in `components/ui/`
- `npx tsc --noEmit` — zero TypeScript errors
- Dexie v1 block unchanged; v2 block added after it
- `uniqueIndex` present in lib/schema.ts

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Vitest exits code 1 with no test files**
- **Found during:** Task 1 verification
- **Issue:** vitest exits with code 1 when no test files match the include pattern, failing the "exits cleanly" criterion
- **Fix:** Created `tests/quiz-schema.test.ts` with 5 meaningful schema validation tests; this also exercises the schema and satisfies QUIZ-03 (validation coverage)
- **Files modified:** tests/quiz-schema.test.ts (created)
- **Commit:** eef77b3

**2. [Rule 3 - Blocking] Drizzle SQL migrations are gitignored**
- **Found during:** Task 2 commit
- **Issue:** `.gitignore` contains `drizzle/*.sql` — the project uses `drizzle-kit push` not migration files
- **Fix:** Committed the schema change in `lib/schema.ts` (the source of truth); drizzle-kit push applies it to the DB. The generated SQL files and drizzle/meta snapshot/journal were committed for tracking
- **Files modified:** lib/schema.ts, drizzle/meta/ (journal + snapshot committed)
- **Commit:** 89b2c49

**3. [Info] npm cache had root-owned files**
- **Issue:** `npm install` failed due to root-owned cache files
- **Fix:** Used `npm_config_cache=$TMPDIR/npm-cache-agent` for all npm operations
- **Impact:** None — all installs succeeded

**4. [Info] npm build fails due to sandbox network restriction**
- **Issue:** `npm run build` fails because Google Fonts URL is blocked in sandbox; unrelated to our changes
- **Fix:** Ran `npx tsc --noEmit` instead to verify TypeScript correctness; zero errors
- **Impact:** None on plan deliverables

## Commits

| Hash | Task | Description |
|------|------|-------------|
| eef77b3 | Task 1 | feat(02-01): install Vitest, shadcn components, create quiz Zod schemas |
| 89b2c49 | Task 2 | feat(02-01): Dexie v2 migration, quiz offline persistence, profile userId unique index |

## Threat Mitigations Applied

Per the threat model:
- **T-02-01 (Tampering):** `quizAnswersSchema` enforces enum values — `skinTypeEnum` and `skinConditionEnum` reject any value not in the allowed set
- **T-02-02 (DoS):** `existingProducts` capped at 20 items (`.max(20)`), each string max 100 chars; `conditionTags` bounded by enum size

## Self-Check

- [x] `vitest.config.ts` exists at project root
- [x] `lib/schemas/quiz.ts` exists and exports all required symbols
- [x] `tests/quiz-schema.test.ts` exists with 5 passing tests
- [x] `components/ui/tabs.tsx`, `progress.tsx`, `checkbox.tsx`, `radio-group.tsx`, `badge.tsx` all exist
- [x] `lib/offline-db.ts` has both `version(1)` and `version(2)` blocks
- [x] `lib/offline-db.ts` exports `saveQuizAnswersOffline` and `getQuizAnswersOffline`
- [x] `lib/schema.ts` has `uniqueIndex('profile_user_id_unique').on(t.userId)`
- [x] Commits eef77b3 and 89b2c49 exist

## Self-Check: PASSED
