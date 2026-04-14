# Phase 3: Routine & Product Catalog - Context

**Gathered:** 2026-04-13 (auto mode)
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can fully manage their routine (add, edit, pause, remove steps), and the system tracks product adoption dates for future correlation — including the affiliate link scaffolding needed before Phase 9. This phase does NOT include symptom/trigger logging (Phase 4), progress graphs (Phase 5), correlation analysis (Phase 6), or affiliate click/conversion tracking (Phase 9). It ends when a user can modify their routine, see affiliate disclosures on applicable steps, and all product state changes are silently logged for downstream correlation.

</domain>

<decisions>
## Implementation Decisions

### Step Editing UX
- **D-01:** Inline editing on existing `RoutineStepCard` — tap a step card to expand an edit form (product name, category, instructions). No separate edit screen. Keeps the user in context on the routine page.
- **D-02:** Swipe-to-reveal actions on step cards for pause and remove. Long-press as alternative for accessibility. Edit is a tap on the card body.
- **D-03:** "Add step" button at the bottom of each AM/PM tab list. Opens a bottom sheet with the same form fields as inline edit (timeOfDay pre-filled from the active tab).
- **D-04:** Confirmation dialog for remove and pause actions. Dialog shows the action and auto-logs the current date as the removal/pause date. No undo mechanism — the date-logged ProductAdoptionEvent is the audit trail.
- **D-05:** Optimistic updates via TanStack Query `useMutation` with `onMutate` optimistic cache update and `onError` rollback. Routine list updates instantly without waiting for server response.

### Product Adoption Tracking
- **D-06:** New `ProductAdoptionEvent` table: `id`, `routineStepId`, `userId`, `eventType` (introduced | continued | paused | removed), `occurredAt`, `createdAt`. Drizzle migration. Index on `(userId, occurredAt)` for Phase 6 correlation queries.
- **D-07:** Events are logged silently in the background — no user-facing timeline or history view in Phase 3. The data exists purely for Phase 6 trigger correlation.
- **D-08:** "Introduced" event is written when a step is added (including initial quiz-generated steps retroactively on first routine edit). "Paused" and "removed" events on respective actions. "Continued" is not actively logged — absence of pause/remove implies continued use.
- **D-09:** Server Actions handle all mutations: `editStep`, `addStep`, `removeStep` (logs removal date), `pauseStep` (logs pause date). Each action writes the corresponding ProductAdoptionEvent in the same transaction.

### Affiliate Link Display
- **D-10:** Small "Affiliate link" badge rendered below the product name on `RoutineStepCard`, visible only when `affiliateUrl` is non-null. Uses shadcn Badge component with `variant="outline"` and muted styling to avoid visual dominance.
- **D-11:** Badge text: "Affiliate link — we may earn a commission" (per REC-09). Positioned above the fold on the card — never hidden behind a tap or scroll.
- **D-12:** Steps without affiliate links render identically minus the badge. No visual difference in card layout or prominence. Good product fits are never suppressed for lack of commission (AFF-04).
- **D-13:** Affiliate URL selection is a post-ranking layer. The recommendation engine ranks by profile match only (AFF-03). A separate monetization utility applies affiliate URLs to matching steps after ranking, without reordering.
- **D-14:** AffiliateURL data model uses existing `routineStep` columns (`affiliateUrl`, `affiliateExpiry`, `affiliateFallbackUrl`). No separate AffiliateURL table — the columns already exist in the schema from Phase 1.

### Offline Sync for Edits
- **D-15:** Routine edits require connectivity for server persistence. No offline outbox for mutations in Phase 3. Full offline sync infrastructure (pending_sync queue, conflict resolution) ships in Phase 4 alongside logging.
- **D-16:** TanStack Query optimistic updates provide instant UI feedback. If the server call fails (offline or error), the optimistic update rolls back and a toast notification tells the user to try again when connected.
- **D-17:** Read-only offline cache (Dexie) continues to serve the last-fetched routine when offline. After a successful edit mutation, the Dexie cache is updated to reflect the new state.

### Claude's Discretion
- Exact swipe gesture implementation library (or CSS-only approach)
- Bottom sheet component choice (shadcn Dialog/Drawer or custom)
- Edit form layout and field order within the inline expansion
- Toast notification copy for offline/error states
- Exact animation/transition for card expansion and swipe actions
- Whether "Add step" uses the same bottom sheet as Phase 2 midpoint preview or a new one

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project context
- `.planning/PROJECT.md` — Vision, core value, monetization model (affiliate links)
- `.planning/REQUIREMENTS.md` — REC-03 through REC-06 (edit/add/remove/pause), REC-09 (affiliate label), AFF-01 through AFF-04 (affiliate model constraints)
- `.planning/ROADMAP.md` §Phase 3 — 6 plans, success criteria, requirements coverage

### Prior phase context
- `.planning/phases/01-foundation/01-CONTEXT.md` — Locked stack decisions, DB schema design, UI shell patterns, offline strategy

### Existing implementation
- `lib/schema.ts` — Drizzle schema with routine, routineStep, affiliateEvent tables
- `components/routine/routine-step-card.tsx` — Current read-only step card (needs edit affordances)
- `components/routine/routine-tabs.tsx` — AM/PM tab layout with WellnessBadge
- `lib/recommendation-engine.ts` — Rule-based routine generation (pure function)
- `lib/actions/quiz.ts` — Server Action pattern for routine creation (reference for new mutations)
- `lib/offline-db.ts` — Dexie IndexedDB setup (routines + quizAnswers stores)
- `app/api/routine/[userId]/route.ts` — Routine fetch API route
- `app/(app)/page.tsx` — Home page with routine display + offline support

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `RoutineStepCard` (`components/routine/routine-step-card.tsx`): Read-only card with step number badge, product name, category, instructions. Needs extension for edit/pause/remove affordances.
- `RoutineTabs` (`components/routine/routine-tabs.tsx`): AM/PM tab layout already filtering and sorting steps. "Add step" button would go inside each TabsContent.
- `WellnessBadge` (`components/ui/wellness-badge.tsx`): Already wired into routine display — no changes needed.
- `Badge` (`components/ui/badge.tsx`): shadcn Badge component available for affiliate disclosure label.
- `saveQuizAndGenerateRoutine` (`lib/actions/quiz.ts`): Server Action pattern with auth check, Zod validation, Drizzle mutations, structured return type. New step mutation actions should follow this exact pattern.
- `useRoutineOffline` (`lib/hooks/use-routine-offline.ts`): Hook for fetching routine with offline fallback. Needs to integrate with TanStack Query mutations for optimistic updates.

### Established Patterns
- Server Actions for all mutations (no separate API routes for writes)
- Auth check via `auth.api.getSession({ headers: await headers() })` at the top of every Server Action
- Drizzle ORM for all database queries — `eq()`, `and()`, `asc()` imports from drizzle-orm
- Structured return types: `{ success: true, data } | { success: false, error }` pattern
- Client-generated UUIDs for offline-safe records (used in symptomLog/triggerLog, not needed here since edits require connectivity)

### Integration Points
- `RoutineStepCard` → extend with edit/pause/remove UI affordances
- `RoutineTabs` → add "Add step" button in each tab
- `lib/actions/` → new `routine.ts` with editStep, addStep, removeStep, pauseStep Server Actions
- `lib/schema.ts` → add ProductAdoptionEvent table
- `lib/offline-db.ts` → update Dexie cache after successful mutations (version 2 store, no new stores needed)
- Home page (`app/(app)/page.tsx`) → routine management replaces read-only display

</code_context>

<specifics>
## Specific Ideas

- Affiliate disclosure must say "Affiliate link — we may earn a commission" per REC-09, not just "Affiliate link"
- Steps without affiliate links must look identical to affiliated steps minus the badge — zero visual bias (AFF-04)
- The recommendation engine ranks by profile match only. Affiliate URL attachment is a separate post-ranking step that never reorders results (AFF-03)
- ProductAdoptionEvent data is consumed by Phase 6 correlation engine — schema must support efficient time-range queries per user
- Clinical language compliance from Phase 2 (REC-11) continues to apply to any new copy added to step cards

</specifics>

<deferred>
## Deferred Ideas

- Affiliate click tracking and conversion webhooks — Phase 9
- Affiliate URL health check job — Phase 9
- Audit log rationale for recommendation bias review (AFF-07) — partial scaffold in Phase 3 (per ROADMAP), full tracking in Phase 9
- Full offline mutation sync (outbox + conflict resolution) — Phase 4
- Product-symptom correlation analysis — Phase 6
- Routine step reordering via drag-and-drop — not in scope, could be backlog item

</deferred>

---

*Phase: 03-routine-product-catalog*
*Context gathered: 2026-04-13 (auto mode — all decisions auto-selected with recommended defaults)*
