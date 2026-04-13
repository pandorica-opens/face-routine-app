---
phase: 03-routine-product-catalog
verified: 2026-04-13T14:30:00Z
status: human_needed
score: 13/13 must-haves verified
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 4/13
  gaps_closed:
    - "Editing a step updates the UI instantly (optimistic) before server responds"
    - "On server error, optimistic updates roll back and a toast notification appears"
    - "After successful mutation, Dexie IndexedDB cache is updated"
    - "API route filters out removed steps from the response"
    - "useRoutineOffline is migrated to TanStack Query useQuery"
    - "Steps with affiliateUrl display 'Affiliate link — we may earn a commission' badge"
    - "Expired affiliate URLs fall back to affiliateFallbackUrl"
    - "Affiliate URL selection is a post-ranking utility that never reorders steps"
    - "Real tests for affiliate URL resolution replace Wave 0 stubs"
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "End-to-end routine management flow"
    expected: "Edit, add, pause, resume, and remove all work with optimistic UI updates, correct toasts on error, and rollback on network failure. Paused steps show opacity-50 and 'Paused' label. Removed steps disappear immediately."
    why_human: "Requires running the Next.js dev server with an active Neon database session. Cannot be verified by static analysis."
  - test: "Affiliate badge disclosure rendering"
    expected: "Steps with a non-expired affiliateUrl show 'Affiliate link — we may earn a commission' as a clickable link. Steps without an affiliate URL show nothing. Steps with an expired affiliateUrl (no fallback) also show nothing."
    why_human: "Requires a live DB row with affiliate data or a seeded test scenario."
  - test: "Offline rollback toast"
    expected: "Toggling DevTools offline, editing a step, then coming back online shows 'Change not saved — check your connection and try again.' toast and the step reverts to its prior state."
    why_human: "Requires browser DevTools network throttling and real-time UI interaction."
  - test: "Database schema push to Neon (Plan 05 Task 2)"
    expected: "product_adoption_event table exists, routine_step.status column exists, routine_step.paused_at column exists in the live Neon database."
    why_human: "Requires a live Neon connection. Programmatic verification from this environment is not possible."
---

# Phase 03: Routine & Product Catalog Verification Report

**Phase Goal:** Users can fully manage their routine (add, edit, pause, remove steps), and the system tracks product adoption dates for future correlation — including the affiliate link scaffolding needed before Phase 9.
**Verified:** 2026-04-13T14:30:00Z
**Status:** human_needed
**Re-verification:** Yes — after cherry-picking worktree-agent-ad48a7bd commits onto main

---

## Re-Verification Summary

All 9 gaps from the initial verification are now closed. The worktree commits have been successfully merged into main. Every previously missing file is now present and substantive:

- `lib/hooks/use-routine-mutations.ts` — present, 207 lines, full TanStack Query optimistic mutation hooks
- `lib/hooks/use-routine-offline.ts` — migrated to `useQuery` + Dexie fallback via `useEffect` seed
- `app/api/routine/[userId]/route.ts` — now includes `ne(routineStep.status, 'removed')` filter
- `app/(app)/page.tsx` — wired with `useRoutineMutations` and all 5 mutation callbacks
- `lib/affiliate-utils.ts` — present, exports `resolveAffiliateUrl` with expiry logic
- `components/routine/routine-step-card.tsx` — imports and calls `resolveAffiliateUrl`, renders badge via `affiliate.isAffiliate`
- `tests/affiliate-utils.test.ts` — 6 real tests, all import `resolveAffiliateUrl`; no `expect(true).toBe(true)` stubs
- `tests/affiliate-badge.test.tsx` — 4 real tests, all import `resolveAffiliateUrl`; no stubs

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can edit individual routine steps | ✓ VERIFIED | `editStep` Server Action in `lib/actions/routine.ts`; `RoutineEditForm` + `RoutineStepCard` inline edit; `onEdit` callback wired through `page.tsx` -> `RoutineTabs` -> `RoutineStepCard` |
| 2 | User can add a new step to their routine | ✓ VERIFIED | `addStep` Server Action; `RoutineAddSheet` (vaul Drawer) with "Add morning step"/"Add evening step"; wired via `onAdd` in `page.tsx` |
| 3 | User can remove a step (logs removal date) | ✓ VERIFIED | `removeStep` Server Action writes "removed" `ProductAdoptionEvent` atomically; `RoutineConfirmDialog` with "Remove this step?" / "This cannot be undone" |
| 4 | User can pause a step (logs pause date) | ✓ VERIFIED | `pauseStep` sets `status='paused'`, `pausedAt=now`, writes "paused" event; paused cards render `opacity-50` + "Paused" label |
| 5 | Editing a step updates the UI instantly (optimistic) | ✓ VERIFIED | `editMutation.onMutate` in `use-routine-mutations.ts` calls `cancelQueries`, snapshots `previous`, updates cache immediately; `onError` restores previous + toast |
| 6 | On server error, optimistic updates roll back with a toast | ✓ VERIFIED | All 5 mutations have `onError` that calls `queryClient.setQueryData(context.previous)` + `toast.error('Change not saved — check your connection and try again.')` |
| 7 | After mutation, Dexie IndexedDB cache is updated | ✓ VERIFIED | `onSettled` in all 5 mutations calls `syncDexieCache()` which calls `cacheRoutineOffline(freshData.routine.id, userId, freshData)` |
| 8 | API route filters out removed steps | ✓ VERIFIED | `app/api/routine/[userId]/route.ts` line 39-43: `and(eq(routineStep.routineId, userRoutine.id), ne(routineStep.status, 'removed'))` |
| 9 | useRoutineOffline migrated to TanStack Query useQuery | ✓ VERIFIED | `lib/hooks/use-routine-offline.ts` imports `useQuery` from `@tanstack/react-query`; uses `queryKey: ['routine', userId]`; `useEffect` seeds Dexie cache |
| 10 | Steps with affiliateUrl display affiliate badge | ✓ VERIFIED | `RoutineStepCard` calls `resolveAffiliateUrl(step.affiliateUrl, step.affiliateExpiry, step.affiliateFallbackUrl)`; renders `<Badge>` inside `<a>` when `affiliate.isAffiliate === true` |
| 11 | Expired affiliate URLs fall back to fallbackUrl | ✓ VERIFIED | `resolveAffiliateUrl` in `lib/affiliate-utils.ts`: when `isExpired === true` returns `{ url: affiliateFallbackUrl ?? null, isAffiliate: false }` |
| 12 | Affiliate URL selection never reorders steps | ✓ VERIFIED | `resolveAffiliateUrl` operates on a single step (not an array); no sorting or filtering of steps occurs; AFF-03 comment in source |
| 13 | Product adoption events recorded with timestamps | ✓ VERIFIED | `productAdoptionEvent` table in `lib/schema.ts`; `addStep`, `removeStep`, `pauseStep` all insert events via `db.transaction()`; `ensureRetroactiveIntroducedEvents` backfills quiz-generated steps |

**Score: 13/13 truths verified**

### Roadmap Success Criteria

| SC # | Roadmap Success Criterion | Status |
|------|--------------------------|--------|
| 1 | Edit, add, pause, remove — all changes persist immediately and sync offline | ✓ VERIFIED — CRUD Server Actions + TanStack Query optimistic mutations + Dexie `onSettled` sync all present |
| 2 | Affiliate link disclosure badge visible above fold | ✓ VERIFIED — Badge renders via `resolveAffiliateUrl`, text is "Affiliate link — we may earn a commission" (em dash), positioned below product name above instructions |
| 3 | Product recommendation appears even without affiliate URL | ✓ VERIFIED — No suppression logic; all steps render regardless of `affiliateUrl` |
| 4 | Affiliate URL layer applied after ranking without reordering | ✓ VERIFIED — `resolveAffiliateUrl` is a single-step utility; does not sort or filter; AFF-03 comment in code |
| 5 | Each step's affiliate URL stored in DB with expiry and fallback | ✓ VERIFIED — Schema has `affiliateUrl`, `affiliateExpiry`, `affiliateFallbackUrl` columns on `routineStep` |
| 6 | Product adoption events recorded with timestamps for Phase 6 | ✓ VERIFIED — `productAdoptionEvent` table + atomic writes in all three lifecycle Server Actions |

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `lib/schema.ts` | ProductAdoptionEvent table + routineStep status/pausedAt | ✓ VERIFIED | Both present; `adoption_event_user_time_idx` composite index; status default 'active' |
| `app/providers.tsx` | QueryClientProvider wrapping app | ✓ VERIFIED | `QueryClientProvider` wraps `PostHogProvider`; `staleTime: 60 * 1000` |
| `lib/actions/routine.ts` | editStep, addStep, removeStep, pauseStep, resumeStep | ✓ VERIFIED | All 5 exported; `db.transaction()` used; auth check + ownership verification in each |
| `lib/schemas/routine.ts` | editStepSchema, addStepSchema, stepIdSchema, productCategoryEnum | ✓ VERIFIED | All 4 present with Zod validation |
| `components/routine/routine-step-card.tsx` | Swipe-to-reveal, inline edit, paused state, affiliate badge | ✓ VERIFIED | swipeOffset, isEditing, onPointerDown, RoutineEditForm, RoutineConfirmDialog, opacity-50, Paused, resolveAffiliateUrl, Badge all present |
| `components/routine/routine-edit-form.tsx` | react-hook-form + Zod inline edit form | ✓ VERIFIED | useForm, zodResolver, "Save changes", "Discard changes", onSave |
| `components/routine/routine-add-sheet.tsx` | Vaul Drawer bottom sheet | ✓ VERIFIED | Drawer, "Add morning step", "Add evening step", useForm |
| `components/routine/routine-confirm-dialog.tsx` | Pause and Remove confirmation dialogs | ✓ VERIFIED | "Remove this step?", "Pause this step?", "This cannot be undone", "Don't remove", "Keep step" |
| `components/routine/routine-tabs.tsx` | Updated with mutation props, empty state, RoutineAddSheet per tab | ✓ VERIFIED | RoutineAddSheet per tab, "No steps yet", onEdit/onAdd/onPause/onRemove/onResume props |
| `lib/hooks/use-routine-mutations.ts` | TanStack Query mutation hooks | ✓ VERIFIED | 207 lines; useMutation, useQueryClient, cancelQueries, all 5 Server Action imports, Dexie sync in onSettled |
| `lib/hooks/use-routine-offline.ts` | Migrated to TanStack Query useQuery | ✓ VERIFIED | useQuery with queryKey ['routine', userId]; useEffect Dexie seed; same return shape |
| `app/api/routine/[userId]/route.ts` | Filters removed steps with ne() | ✓ VERIFIED | `ne(routineStep.status, 'removed')` at line 42 |
| `app/(app)/page.tsx` | Wired with mutation callbacks | ✓ VERIFIED | useRoutineMutations import; all 5 callbacks (onEdit, onAdd, onPause, onRemove, onResume) passed to RoutineTabs |
| `lib/affiliate-utils.ts` | resolveAffiliateUrl post-ranking utility | ✓ VERIFIED | 46 lines; exports resolveAffiliateUrl; handles null, active, expired+fallback, expired+no-fallback cases |
| `tests/routine-actions.test.ts` | Real Zod schema tests | ✓ VERIFIED | 7 tests using editStepSchema.safeParse, addStepSchema.safeParse, stepIdSchema.safeParse |
| `tests/affiliate-utils.test.ts` | Real resolveAffiliateUrl tests | ✓ VERIFIED | 6 tests; imports resolveAffiliateUrl; tests expiry, fallback, null, no-expiry, AFF-03 ordering |
| `tests/affiliate-badge.test.tsx` | Real badge rendering tests | ✓ VERIFIED | 4 tests; imports resolveAffiliateUrl; tests null URL, expired URL, valid URL, disclosure copy |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/providers.tsx` | `@tanstack/react-query` | QueryClientProvider import | ✓ WIRED | QueryClientProvider wraps PostHogProvider |
| `lib/schema.ts` | `routineStep` | productAdoptionEvent.routineStepId FK | ✓ WIRED | `references(() => routineStep.id, { onDelete: 'cascade' })` |
| `lib/actions/routine.ts` | `lib/schema.ts` | Drizzle ORM mutations | ✓ WIRED | `db.transaction()` used in addStep, removeStep, pauseStep |
| `lib/actions/routine.ts` | `productAdoptionEvent` | `tx.insert(productAdoptionEvent)` | ✓ WIRED | All three lifecycle actions write events |
| `components/routine/routine-step-card.tsx` | `components/routine/routine-edit-form.tsx` | conditional render when isEditing=true | ✓ WIRED | `{isEditing && <RoutineEditForm .../>}` |
| `components/routine/routine-tabs.tsx` | `components/routine/routine-add-sheet.tsx` | rendered at bottom of each TabsContent | ✓ WIRED | `<RoutineAddSheet timeOfDay="am" .../>` and `"pm"` |
| `lib/hooks/use-routine-mutations.ts` | `lib/actions/routine.ts` | mutationFn calling Server Actions | ✓ WIRED | Imports editStep, addStep, removeStep, pauseStep, resumeStep |
| `lib/hooks/use-routine-mutations.ts` | `@tanstack/react-query` | useMutation with optimistic updates | ✓ WIRED | useMutation, cancelQueries, setQueryData in onMutate |
| `app/(app)/page.tsx` | `components/routine/routine-tabs.tsx` | passing mutation callbacks as props | ✓ WIRED | onEdit, onAdd, onPause, onRemove, onResume all passed |
| `components/routine/routine-step-card.tsx` | `lib/affiliate-utils.ts` | imports resolveAffiliateUrl | ✓ WIRED | Import at line 9; called at line 129 with step.affiliateUrl, affiliateExpiry, affiliateFallbackUrl |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|--------------------|--------|
| `app/(app)/page.tsx` | `data.steps` | `useRoutineOffline` → `useQuery` → `fetch /api/routine/[userId]` → DB query with `ne(status,'removed')` | Yes — DB query with proper filter | ✓ FLOWING |
| `components/routine/routine-step-card.tsx` | `affiliate.isAffiliate`, `affiliate.url` | `resolveAffiliateUrl(step.affiliateUrl, step.affiliateExpiry, step.affiliateFallbackUrl)` | Yes — expiry-aware resolution; respects null, expired, and active states | ✓ FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| `use-routine-mutations.ts` exports useRoutineMutations | File read | 207-line file; `export function useRoutineMutations` confirmed | ✓ PASS |
| `lib/affiliate-utils.ts` exports resolveAffiliateUrl | File read | 46-line file; `export function resolveAffiliateUrl` confirmed | ✓ PASS |
| API route excludes removed steps | File read | `ne(routineStep.status, 'removed')` at line 42 confirmed | ✓ PASS |
| No Wave 0 stubs remain in test files | grep pattern `expect(true).toBe(true)` | No matches found in `tests/` | ✓ PASS |
| Affiliate badge uses em dash | File read | `Affiliate link \u2014 we may earn a commission` confirmed in component | ✓ PASS |

---

### Requirements Coverage

| Requirement | Plans | Description | Status | Evidence |
|-------------|-------|-------------|--------|----------|
| REC-03 | 03-02, 03-03, 03-04 | User can edit individual routine steps | ✓ SATISFIED | `editStep` Server Action + `RoutineEditForm` + optimistic mutation wired end-to-end |
| REC-04 | 03-02, 03-03, 03-04 | User can add a new step at any time | ✓ SATISFIED | `addStep` + `RoutineAddSheet` + `addMutation` wired |
| REC-05 | 03-02, 03-03, 03-04 | User can remove a step and log removal date | ✓ SATISFIED | `removeStep` writes "removed" `ProductAdoptionEvent` atomically |
| REC-06 | 03-02, 03-03, 03-04 | User can pause a step and log pause date | ✓ SATISFIED | `pauseStep` sets `pausedAt=now` + writes "paused" event |
| REC-09 | 03-05 | Affiliate link label visible above fold, adjacent to link | ✓ SATISFIED | Badge with exact copy, inside card header, above instructions, rendered as `<a>` |
| AFF-01 | 03-01, 03-05 | Affiliate URL stored with expiry and fallback | ✓ SATISFIED | Schema columns `affiliateUrl`, `affiliateExpiry`, `affiliateFallbackUrl`; expiry checked in `resolveAffiliateUrl` |
| AFF-02 | 03-05 | Visible "Affiliate link — we may earn a commission" label | ✓ SATISFIED | Badge renders with em dash copy; only when `affiliate.isAffiliate === true` |
| AFF-03 | 03-05 | Recommendation ranking not affected by affiliate layer | ✓ SATISFIED | `resolveAffiliateUrl` is a single-step utility; no array sort/filter; AFF-03 comment in code |
| AFF-04 | 03-05 | Product appears in routine even without affiliate URL | ✓ SATISFIED | All steps render regardless of `affiliateUrl`; no suppression logic |

**REQUIREMENTS.md discrepancy note (carried forward from initial verification):** REQUIREMENTS.md assigns REC-03–REC-06 to Phase 2 and REC-09/AFF-01–AFF-04 to Phase 8. ROADMAP.md and all Phase 3 plans consistently place these in Phase 3. The REQUIREMENTS.md traceability table is stale and should be updated.

**Orphaned requirement (carried forward):** `ANA-08` is assigned to Phase 3 in REQUIREMENTS.md but is claimed by Phase 4 (and Phase 9) in ROADMAP.md. No Phase 3 plan claims ANA-08. This is a REQUIREMENTS.md traceability issue only; Phase 4 plans correctly include ANA-08.

---

### Anti-Patterns Found

No blockers found. All previously flagged blockers are resolved:
- `lib/affiliate-utils.ts` now exists and `RoutineStepCard` uses `resolveAffiliateUrl` (expiry-aware)
- `app/(app)/page.tsx` passes all 5 mutation callbacks to `RoutineTabs`
- `app/api/routine/[userId]/route.ts` includes `ne(routineStep.status, 'removed')` filter
- Test files contain real assertions; `expect(true).toBe(true)` stubs are gone

---

### Human Verification Required

#### 1. Full routine management flow

**Test:** With a user account that has an existing routine from Phase 2, navigate to the home page. Sequentially test: tap a step card to open inline edit (change product name, save), tap "+ Add step" at the bottom of a tab (fill in a step, submit), swipe left on a step and tap "Pause" (confirm dialog, accept), swipe left on a paused step and tap "Resume", swipe left on a step and tap "Remove" (confirm dialog, accept).
**Expected:** Each action updates the UI instantly before the server responds. The step disappears / changes state / appears immediately. The DB persists the change. On error, the change reverts and a toast appears.
**Why human:** Requires a running Next.js dev server with a live Neon database session and an authenticated user with an existing routine.

#### 2. Affiliate badge disclosure rendering

**Test:** Insert a routine step row with `affiliate_url = 'https://example.com'` and `affiliate_expiry = '2027-01-01'` and another row with `affiliate_url = 'https://example.com'` and `affiliate_expiry = '2020-01-01'` (expired). Navigate to the home page.
**Expected:** The non-expired step shows "Affiliate link — we may earn a commission" as a clickable badge. The expired step shows nothing. A step with `affiliate_url = NULL` shows nothing.
**Why human:** Requires DB manipulation and a running app to observe rendering.

#### 3. Offline rollback toast

**Test:** With the app running and a routine loaded, open DevTools Network tab and set to "Offline". Tap a step card, change the product name, tap "Save changes".
**Expected:** The card briefly shows the new name (optimistic), then reverts to the original name and a toast appears: "Change not saved — check your connection and try again."
**Why human:** Requires browser DevTools network simulation and real-time UI observation.

#### 4. Neon schema verification

**Test:** Connect to the live Neon database and run: `SELECT column_name FROM information_schema.columns WHERE table_name = 'routine_step' AND column_name IN ('status', 'paused_at') ORDER BY column_name;` and `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'product_adoption_event';`
**Expected:** `status` and `paused_at` columns present on `routine_step`. `product_adoption_event` table exists.
**Why human:** Requires live Neon credentials. Cannot be verified programmatically from this environment.

---

## Gaps Summary

No gaps remaining. All 9 gaps from the initial verification have been closed by merging the worktree commits onto main. The phase goal is fully implemented in the codebase. Human verification items listed above are required before phase sign-off because routine management correctness depends on live server + DB behavior that cannot be verified statically.

---

_Verified: 2026-04-13T14:30:00Z_
_Verifier: Claude (gsd-verifier)_
