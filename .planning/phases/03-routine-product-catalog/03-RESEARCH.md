# Phase 03: Routine & Product Catalog - Research

**Researched:** 2026-04-13
**Domain:** Routine mutation (Server Actions), TanStack Query optimistic updates, Drizzle schema migrations, swipe gesture UI, affiliate disclosure UI
**Confidence:** HIGH

## Summary

Phase 3 extends an existing read-only routine display (Phase 2) into a full management surface. The core work is: (1) four Server Actions for step mutations with atomic `ProductAdoptionEvent` writes; (2) a Drizzle migration adding `ProductAdoptionEvent` to the schema and two new columns (`status`, `pausedAt`) to `routineStep`; (3) TanStack Query v5 integration — not yet installed — for optimistic UI and cache management; (4) swipe-to-reveal UI on step cards with a bottom-sheet add flow; and (5) an affiliate disclosure badge on steps that carry an `affiliateUrl`.

TanStack Query v5 (`@tanstack/react-query@5.99.0`) is confirmed compatible with React 19 (the project's current version). The `@radix-ui/react-dialog` and `@radix-ui/react-alert-dialog` packages are available on npm but not yet installed — they are needed for the confirmation dialogs and bottom sheet. The `vaul` library (shadcn Drawer primitive, v1.1.2) is the canonical bottom-sheet solution in the shadcn ecosystem. Swipe-to-reveal can be done with CSS `transform` + pointer events without an external gesture library; `react-swipeable` (v7.0.2) is the lightest option if a library is preferred.

The affiliate URL model decision (D-14) confirmed that the three affiliate columns (`affiliateUrl`, `affiliateExpiry`, `affiliateFallbackUrl`) already exist on `routineStep` in the DB migration. No separate `AffiliateURL` table is needed. A new `status` column (`active | paused | removed`) and `pausedAt` timestamp are required on `routineStep` to track step lifecycle — these do not yet exist in the schema.

**Primary recommendation:** Install `@tanstack/react-query` + `@tanstack/react-query-devtools` + `vaul` + `@radix-ui/react-dialog` + `@radix-ui/react-alert-dialog` in Wave 0 of plan execution before any component work begins.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Step Editing UX:**
- D-01: Inline editing on existing `RoutineStepCard` — tap a step card to expand an edit form (product name, category, instructions). No separate edit screen.
- D-02: Swipe-to-reveal actions for pause and remove. Long-press as accessibility alternative. Edit is a tap on the card body.
- D-03: "Add step" button at bottom of each AM/PM tab list. Opens a bottom sheet with the same form fields as inline edit (timeOfDay pre-filled from active tab).
- D-04: Confirmation dialog for remove and pause actions. Dialog auto-logs the current date. No undo — the ProductAdoptionEvent is the audit trail.
- D-05: Optimistic updates via TanStack Query `useMutation` with `onMutate` optimistic cache update and `onError` rollback.

**Product Adoption Tracking:**
- D-06: New `ProductAdoptionEvent` table: `id`, `routineStepId`, `userId`, `eventType` (introduced | continued | paused | removed), `occurredAt`, `createdAt`. Index on `(userId, occurredAt)`.
- D-07: Events logged silently — no user-facing timeline or history in Phase 3.
- D-08: "Introduced" event on step add (including retroactive on first routine edit for quiz-generated steps). "Paused" and "removed" on respective actions. "Continued" is NOT actively logged.
- D-09: Server Actions for all mutations: `editStep`, `addStep`, `removeStep`, `pauseStep`. Each writes corresponding `ProductAdoptionEvent` in the same transaction.

**Affiliate Link Display:**
- D-10: shadcn `Badge` component with `variant="outline"` and muted styling. Visible only when `affiliateUrl` is non-null.
- D-11: Badge text: "Affiliate link — we may earn a commission" (per REC-09). Above the fold on the card — never hidden.
- D-12: Steps without affiliate links render identically minus the badge. No layout difference.
- D-13: Affiliate URL selection is a post-ranking layer — recommendation engine ranks by profile match only, monetization utility applies URLs after ranking.
- D-14: Affiliate URL model uses EXISTING `routineStep` columns (`affiliateUrl`, `affiliateExpiry`, `affiliateFallbackUrl`) — NO separate AffiliateURL table.

**Offline Sync for Edits:**
- D-15: Mutations require connectivity. No offline outbox in Phase 3 (ships in Phase 4).
- D-16: TanStack Query optimistic updates provide instant UI; toast notification on rollback.
- D-17: After successful mutation, update Dexie cache to reflect new state.

### Claude's Discretion
- Exact swipe gesture implementation library (or CSS-only approach)
- Bottom sheet component choice (shadcn Dialog/Drawer or custom)
- Edit form layout and field order within the inline expansion
- Toast notification copy for offline/error states
- Exact animation/transition for card expansion and swipe actions
- Whether "Add step" uses the same bottom sheet as Phase 2 midpoint preview or a new one

### Deferred Ideas (OUT OF SCOPE)
- Affiliate click tracking and conversion webhooks — Phase 9
- Affiliate URL health check job — Phase 9
- AFF-07 full audit log — Phase 9 (partial scaffold only in Phase 3)
- Full offline mutation sync (outbox + conflict resolution) — Phase 4
- Product-symptom correlation analysis — Phase 6
- Routine step reordering via drag-and-drop — backlog
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| REC-03 | User can edit individual routine steps after the initial recommendation is generated | D-01, D-05, D-09 — inline edit form on RoutineStepCard, editStep Server Action |
| REC-04 | User can add a new step to their routine at any time | D-03, D-05, D-09 — "Add step" bottom sheet, addStep Server Action |
| REC-05 | User can remove a step and log the date of removal | D-04, D-06, D-08, D-09 — confirmation dialog, removeStep Server Action writes ProductAdoptionEvent |
| REC-06 | User can pause a routine step and log the pause date | D-04, D-06, D-08, D-09 — confirmation dialog, pauseStep Server Action writes ProductAdoptionEvent |
| REC-09 | Routine steps with affiliate links display visible "Affiliate link" label above the fold | D-10, D-11, D-12 — Badge component, exact copy required |
| AFF-01 | Each routine step can have an affiliate URL with expiry date and fallback URL | D-14 — existing columns on routineStep confirmed in DB migration |
| AFF-02 | Every card with an affiliate link displays visible "Affiliate link — we may earn a commission" label | D-11 — same as REC-09 |
| AFF-03 | Recommendation ranking by profile match only; separate monetization layer applies URLs post-ranking | D-13 — affiliate URL application is a pure post-ranking utility |
| AFF-04 | Product recommendation appears even if no affiliate URL exists — never suppressed | D-12 — badge is additive; card renders identically without it |
</phase_requirements>

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@tanstack/react-query` | 5.99.0 | Server state cache + optimistic mutations | D-05 locked; confirmed React 19 compat (`^18 \|\| ^19`) |
| `drizzle-orm` | 0.45.2 (already installed) | Schema + migrations for new tables | Already in project |
| `drizzle-kit` | 0.31.10 (already installed) | Generate SQL migration from schema changes | Already in project |
| `vaul` | 1.1.2 | Accessible bottom-sheet drawer (shadcn Drawer primitive) | Canonical shadcn ecosystem; mobile-first swipe-to-dismiss |
| `@radix-ui/react-dialog` | 1.1.15 | Confirmation dialog for pause/remove | shadcn Dialog base; matches project's Radix pattern |
| `@radix-ui/react-alert-dialog` | 1.1.15 | Destructive confirmation variant | Semantically correct for remove action |
| `sonner` | 2.0.7 (already installed) | Toast notifications for mutation feedback | Already in project |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `react-swipeable` | 7.0.2 | Swipe gesture detection | Use if CSS-only swipe is too brittle on iOS Safari; otherwise skip |
| `@tanstack/react-query-devtools` | 5.x (devDep) | Inspect query cache during dev | Always install alongside react-query |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `vaul` | `@radix-ui/react-dialog` as sheet | Dialog doesn't have swipe-to-dismiss; vaul is purpose-built for mobile drawer |
| `react-swipeable` | CSS `transform` + `onPointerDown` | CSS approach: no dep, more custom code; `react-swipeable` handles edge cases (velocity, direction lock) |
| TanStack Query optimistic | `useTransition` + `useOptimistic` | React 19 built-ins work for single mutations; TanStack needed for shared cache coherence across components |

**Installation (Wave 0):**
```bash
npm install @tanstack/react-query vaul @radix-ui/react-dialog @radix-ui/react-alert-dialog
npm install --save-dev @tanstack/react-query-devtools
```

**Version verification:** [VERIFIED: npm registry 2026-04-13]
- `@tanstack/react-query@5.99.0` — latest; peer deps `^18 || ^19` confirmed
- `vaul@1.1.2` — latest
- `@radix-ui/react-dialog@1.1.15` — latest
- `@radix-ui/react-alert-dialog@1.1.15` — latest

---

## Architecture Patterns

### Recommended Project Structure
```
lib/
├── actions/
│   ├── quiz.ts               # existing — reference pattern
│   └── routine.ts            # NEW — editStep, addStep, removeStep, pauseStep
├── schema.ts                 # extend with ProductAdoptionEvent table + routineStep columns
└── hooks/
    ├── use-routine-offline.ts  # existing — extend to return TanStack Query mutation fns
    └── use-routine-mutations.ts  # NEW — TanStack Query useMutation wrappers

components/
└── routine/
    ├── routine-step-card.tsx       # extend with edit/swipe affordances
    ├── routine-tabs.tsx            # extend with "Add step" button per tab
    ├── routine-edit-form.tsx       # NEW — inline edit form (product name, category, instructions)
    ├── routine-add-sheet.tsx       # NEW — bottom sheet for adding a step
    └── routine-confirm-dialog.tsx  # NEW — pause/remove confirmation dialog

drizzle/
└── 0001_add_product_adoption_events.sql  # generated by drizzle-kit
```

### Pattern 1: Server Action with Atomic Event Write
**What:** Every step mutation Server Action writes the DB change AND the `ProductAdoptionEvent` in the same Drizzle transaction using `db.transaction(async (tx) => { ... })`.
**When to use:** Any time a step state changes — ensures event is never written without the mutation succeeding, and mutation never succeeds without the event.
**Example:**
```typescript
// Source: Drizzle docs — transactions
// lib/actions/routine.ts
'use server';
export async function removeStep(stepId: string): Promise<StepResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return { success: false, error: 'Not authenticated' };

  await db.transaction(async (tx) => {
    await tx
      .update(routineStep)
      .set({ status: 'removed', updatedAt: new Date() })
      .where(and(eq(routineStep.id, stepId), eq(routineStep.userId, session.user.id)));

    await tx.insert(productAdoptionEvent).values({
      routineStepId: stepId,
      userId: session.user.id,
      eventType: 'removed',
      occurredAt: new Date(),
    });
  });

  return { success: true };
}
```

### Pattern 2: TanStack Query Optimistic Mutation
**What:** `useMutation` with `onMutate` that writes to the query cache before the server responds, and `onError` that rolls back by restoring the previous cache snapshot.
**When to use:** All four step mutation actions (edit, add, remove, pause) per D-05.
**Example:**
```typescript
// Source: TanStack Query v5 docs — optimistic updates
// lib/hooks/use-routine-mutations.ts
const queryClient = useQueryClient();

const removeMutation = useMutation({
  mutationFn: (stepId: string) => removeStep(stepId),
  onMutate: async (stepId) => {
    await queryClient.cancelQueries({ queryKey: ['routine', userId] });
    const previous = queryClient.getQueryData(['routine', userId]);
    queryClient.setQueryData(['routine', userId], (old: RoutineData) => ({
      ...old,
      steps: old.steps.filter((s) => s.id !== stepId),
    }));
    return { previous };
  },
  onError: (_err, _stepId, context) => {
    queryClient.setQueryData(['routine', userId], context?.previous);
    toast.error('Could not remove step. Try again when connected.');
  },
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['routine', userId] });
  },
});
```

### Pattern 3: Dexie Cache Update After Mutation
**What:** After a successful mutation, write the updated routine back to IndexedDB using `cacheRoutineOffline()` so the offline read path reflects the latest state.
**When to use:** In `onSuccess` of each mutation — after `invalidateQueries` re-fetches from server, update Dexie with the fresh data.
**Example:**
```typescript
// Source: existing lib/offline-db.ts pattern
onSuccess: async () => {
  const freshData = queryClient.getQueryData<RoutineData>(['routine', userId]);
  if (freshData?.routine) {
    const { cacheRoutineOffline } = await import('@/lib/offline-db');
    await cacheRoutineOffline(freshData.routine.id, userId, freshData);
  }
},
```

### Pattern 4: Drizzle Schema Extension
**What:** Add `status`, `pausedAt` columns to `routineStep` and define a new `productAdoptionEvent` table in `lib/schema.ts`, then run `drizzle-kit generate` to produce the SQL migration.
**When to use:** Plan 03-03 (adoption event schema), Plan 03-01 (step status columns needed by mutations).
**Example:**
```typescript
// Source: existing lib/schema.ts pattern
export const productAdoptionEvent = pgTable(
  'product_adoption_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    routineStepId: uuid('routine_step_id')
      .notNull()
      .references(() => routineStep.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(), // 'introduced' | 'paused' | 'removed'
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('adoption_event_user_time_idx').on(t.userId, t.occurredAt)]
);
```

And on `routineStep` — two new columns needed:
```typescript
// Add to routineStep table definition:
status: text('status').default('active').notNull(), // 'active' | 'paused' | 'removed'
pausedAt: timestamp('paused_at', { withTimezone: true }),
```

### Pattern 5: Affiliate URL Post-Ranking Utility
**What:** A pure utility function that takes a ranked array of routine steps and attaches affiliate URLs from the DB without sorting or filtering.
**When to use:** During routine generation and when displaying steps — called after the recommendation engine, not inside it.
**Example:**
```typescript
// Pure post-ranking layer (AFF-03, D-13)
export function attachAffiliateUrls(
  steps: StepTemplate[],
  affiliateMap: Map<string, { url: string; expiry: Date; fallback: string }>
): EnrichedStep[] {
  return steps.map((step) => {
    const aff = affiliateMap.get(step.productCategory);
    if (!aff || aff.expiry < new Date()) {
      return { ...step, affiliateUrl: aff?.fallback ?? null };
    }
    return { ...step, affiliateUrl: aff.url };
  });
  // NOTE: no sort, no filter — order unchanged (AFF-03 compliance)
}
```

### Pattern 6: QueryClient Provider Setup (Wave 0)
**What:** Wrap the app in `QueryClientProvider` — required before any `useMutation` or `useQuery` call.
**When to use:** `app/providers.tsx` (create if not exists) or `app/layout.tsx`.
**Example:**
```typescript
// Source: TanStack Query v5 docs — Next.js App Router setup
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 60 * 1000 } },
  }));
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

### Anti-Patterns to Avoid
- **Calling Server Actions from inside `useEffect`:** Server Actions should be called via TanStack Query `mutationFn`, never directly from `useEffect`. Bypasses optimistic update lifecycle.
- **Separate affiliate URL table:** D-14 locks this — the columns already exist on `routineStep`. Creating a new table would create schema drift.
- **Writing `ProductAdoptionEvent` outside a transaction:** If the step update succeeds but the event insert fails, the audit trail is corrupted. Always use `db.transaction()`.
- **Applying affiliate URLs inside `generateRoutine()`:** The recommendation engine is a pure function with no I/O. Affiliate URL attachment must stay in a separate post-ranking step (AFF-03 compliance).
- **Filtering steps by `status` on the client:** Status filtering (`active` only) must happen in the Server Action / API route, not by hiding elements in the UI — removed steps should not be in the fetched payload at all.
- **Using `queryClient.setQueryData` without `cancelQueries` first:** Race condition where an in-flight query overwrites the optimistic update. Always cancel before setting.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Accessible modal dialogs | Custom HTML dialog | `@radix-ui/react-dialog` or `@radix-ui/react-alert-dialog` | Focus trap, aria roles, keyboard dismiss, scroll lock — 40+ edge cases |
| Mobile bottom sheet | CSS position:fixed panel | `vaul` | iOS bounce scroll, safe-area insets, swipe-to-dismiss velocity curve |
| Optimistic cache management | Custom React state + useEffect sync | TanStack Query `useMutation` | Handles concurrent mutations, race conditions, cache invalidation |
| DB transactions | Two sequential `await db.update()` calls | `db.transaction(async (tx) => {...})` | If second call fails, first is not rolled back without a transaction |
| Form state + validation | `useState` per field | `react-hook-form` (already installed) | Already in deps; `useForm` with Zod resolver is the established project pattern |

**Key insight:** The bottom sheet + confirmation dialog patterns involve deep mobile browser edge cases (iOS viewport resize, safe area insets, scroll chaining). Use proven primitives.

---

## Schema Gap Analysis

This section documents what the DB currently has vs. what Phase 3 needs, so migration planning is precise.

### routineStep — Missing Columns
| Column | Type | Default | Purpose |
|--------|------|---------|---------|
| `status` | `text` | `'active'` NOT NULL | Tracks step lifecycle: `active \| paused \| removed` |
| `paused_at` | `timestamp with time zone` | NULL | Timestamp of most recent pause — for correlation queries |

**Note:** There is no `removed_at` column needed because a removed step's removal timestamp lives in `ProductAdoptionEvent.occurred_at` where `event_type = 'removed'`. The step itself can be soft-deleted by setting `status = 'removed'` and never served in routine fetches.

### productAdoptionEvent — New Table Required
| Column | Type | Constraint | Notes |
|--------|------|------------|-------|
| `id` | `uuid` | PK, defaultRandom | |
| `routine_step_id` | `uuid` | FK → routine_step.id, ON DELETE CASCADE | |
| `user_id` | `text` | FK → user.id, ON DELETE CASCADE | Denormalized for query efficiency (D-06) |
| `event_type` | `text` | NOT NULL | `'introduced' \| 'paused' \| 'removed'` |
| `occurred_at` | `timestamp with time zone` | NOT NULL | User-facing timestamp (when did this happen?) |
| `created_at` | `timestamp` | defaultNow, NOT NULL | Record creation time |

**Index required:** `(user_id, occurred_at)` — Phase 6 correlation engine queries by user + time range.

**Note:** `'continued'` event type is intentionally not stored (D-08). The schema should accept only the three enumerated values to prevent future confusion.

### affiliateEvent — Existing Table
The `affiliateEvent` table already exists for Phase 9 click/conversion tracking. Phase 3 does NOT write to this table. Affiliate disclosure (badge) is purely presentational — reading the `affiliate_url` column on `routineStep`.

---

## Common Pitfalls

### Pitfall 1: TanStack Query Cache Key Mismatch
**What goes wrong:** `useRoutineOffline` currently fetches from `/api/routine/[userId]` using `fetch` inside `useEffect`. TanStack Query needs to own the same data, or the two systems will have divergent state.
**Why it happens:** Migrating piecemeal — adding TanStack Query for mutations while leaving the existing `useEffect`-based fetch untouched creates two sources of truth.
**How to avoid:** In Plan 03-01 (or a Wave 0 setup step), migrate `useRoutineOffline` to use `useQuery` with key `['routine', userId]`. The Dexie offline fallback becomes the `initialData` or `placeholderData` source.
**Warning signs:** After a mutation, the UI updates optimistically, rolls back, but the page still shows the mutated state because the old `useEffect` fetch ran again.

### Pitfall 2: Server Action userId Injection
**What goes wrong:** Passing `userId` as a parameter to Server Actions — attacker can substitute any userId.
**Why it happens:** Client-side session access is convenient; server-side session reads feel redundant.
**How to avoid:** Follow the existing `quiz.ts` pattern — `const session = await auth.api.getSession({ headers: await headers() })` at the top of every Server Action. Never trust a userId from the client payload.
**Warning signs:** Server Action signature looks like `editStep(stepId: string, userId: string, ...)`.

### Pitfall 3: Retroactive "Introduced" Events
**What goes wrong:** D-08 requires writing "introduced" events for quiz-generated steps that were created before `ProductAdoptionEvent` existed. If missed, Phase 6 correlation has no "introduced" baseline for early users.
**Why it happens:** The `addStep` action is straightforward — the retroactive backfill logic on "first edit" is easy to forget.
**How to avoid:** In the `addStep` (and `editStep`) Server Action, check if the active routine has any `ProductAdoptionEvent` records for its steps. If none exist, write "introduced" events for all existing `active` steps in the same transaction before processing the mutation.
**Warning signs:** After Phase 3 ships, querying `ProductAdoptionEvent` for early users returns 0 "introduced" events even though they have routines.

### Pitfall 4: Soft-Delete Returning Removed Steps to UI
**What goes wrong:** Setting `status = 'removed'` on a step but the routine fetch API still returns that step, so the UI filters them client-side. The Dexie offline cache then serves removed steps when offline.
**Why it happens:** Filtering feels like a UI concern; the API returns "all" and lets the client decide.
**How to avoid:** The `/api/routine/[userId]` route (and any Server Action that returns step data) must filter `where(eq(routineStep.status, 'active'))` — or rather `where(ne(routineStep.status, 'removed'))` to include paused steps. Paused steps should remain visible in the UI (grayed out or with a "paused" indicator) — only removed steps are excluded.
**Warning signs:** User removes a step, goes offline, returns online, and sees the removed step is back.

### Pitfall 5: Affiliate URL Expiry Not Checked at Render Time
**What goes wrong:** A step's `affiliateUrl` exists in the DB but `affiliateExpiry` has passed. The badge renders and the link fires, but the URL returns 404.
**Why it happens:** Expiry check is assumed to be a background job concern (Phase 9), so it's skipped at read time.
**How to avoid:** The API route and/or the `attachAffiliateUrls` utility should check `affiliateExpiry > now()`. If expired, serve `affiliateFallbackUrl` instead. If no fallback, serve `null` (no badge, no link). This is the Phase 3 scaffold for AFF-01.
**Warning signs:** Badge shows but clicking the link shows an expired/dead product page.

### Pitfall 6: Dexie Version Conflict
**What goes wrong:** Adding a new Dexie version block in `offline-db.ts` without following the monotonic version convention — or accidentally modifying an older version block.
**Why it happens:** Developers add stores to an existing version instead of creating a new version block.
**How to avoid:** Per the comment in `offline-db.ts`, version blocks are permanent. Phase 3 must add `version(3)` block if it adds new IndexedDB stores. However — D-15 and D-17 state that Phase 3 only UPDATES the existing `routines` store (post-mutation cache refresh), it does NOT add new stores. No Dexie version bump needed in Phase 3.
**Warning signs:** `Dexie.VersionError: Cannot downgrade version` thrown in browser console on existing users.

### Pitfall 7: Bottom Sheet iOS Safe Area
**What goes wrong:** Bottom sheet content is hidden behind the iOS home indicator (unsafe area at bottom of screen).
**Why it happens:** Padding is set in px, not accounting for `env(safe-area-inset-bottom)`.
**How to avoid:** `vaul` handles this automatically via its built-in overlay and snap points. Don't override `vaul`'s container padding without re-adding `pb-[env(safe-area-inset-bottom)]`.
**Warning signs:** QA on iPhone — bottom button in the sheet is half-hidden.

---

## Code Examples

### Inline Edit Form Pattern
```typescript
// Source: existing quiz.ts + react-hook-form pattern (already in project)
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const editStepSchema = z.object({
  productName: z.string().min(1, 'Product name is required'),
  productCategory: z.enum(['cleanser', 'moisturizer', 'treatment', 'spf']),
  instructions: z.string().optional(),
});

type EditStepValues = z.infer<typeof editStepSchema>;

// Usage inside RoutineStepCard (expanded state):
const form = useForm<EditStepValues>({
  resolver: zodResolver(editStepSchema),
  defaultValues: {
    productName: step.productName,
    productCategory: step.productCategory as EditStepValues['productCategory'],
    instructions: step.instructions ?? '',
  },
});
```

### Confirmation Dialog for Destructive Actions
```typescript
// Source: Radix UI AlertDialog pattern — use for remove (destructive)
// components/routine/routine-confirm-dialog.tsx
import * as AlertDialog from '@radix-ui/react-alert-dialog';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: 'remove' | 'pause';
  stepName: string;
  onConfirm: () => void;
}
// AlertDialog.Root > AlertDialog.Trigger > AlertDialog.Portal >
//   AlertDialog.Overlay + AlertDialog.Content >
//     AlertDialog.Title + AlertDialog.Description +
//     AlertDialog.Cancel + AlertDialog.Action
```

### Swipe-to-Reveal with CSS Only (Recommended)
```typescript
// No external library needed for basic swipe-to-reveal
// Track pointer position; translate card left to reveal action buttons
// Source: [ASSUMED] — CSS approach; verify on iOS Safari
const [swipeOffset, setSwipeOffset] = useState(0);
const REVEAL_THRESHOLD = -80; // px to reveal action buttons

// onPointerDown: record startX
// onPointerMove: calculate delta, call setSwipeOffset(Math.min(0, delta))
// onPointerUp: if offset < REVEAL_THRESHOLD, snap to reveal; else snap back
// CSS: transform: `translateX(${swipeOffset}px)`, transition: 'transform 0.2s ease'
```

### Vaul Bottom Sheet for "Add Step"
```typescript
// Source: vaul README / shadcn Drawer
import { Drawer } from 'vaul';

<Drawer.Root>
  <Drawer.Trigger asChild>
    <Button variant="outline" className="w-full mt-3">Add step</Button>
  </Drawer.Trigger>
  <Drawer.Portal>
    <Drawer.Overlay className="fixed inset-0 bg-black/40" />
    <Drawer.Content className="bg-background flex flex-col rounded-t-[10px] fixed bottom-0 left-0 right-0 pb-[env(safe-area-inset-bottom)]">
      {/* Add step form */}
    </Drawer.Content>
  </Drawer.Portal>
</Drawer.Root>
```

### API Route Filter for Active Steps
```typescript
// app/api/routine/[userId]/route.ts — extend existing query
// Source: existing route.ts + Drizzle docs
import { ne } from 'drizzle-orm';

const steps = await db.query.routineStep.findMany({
  where: and(
    eq(routineStep.routineId, activeRoutine.id),
    ne(routineStep.status, 'removed')   // include 'active' and 'paused'
  ),
  orderBy: asc(routineStep.order),
});
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `useEffect` + `fetch` for server state | TanStack Query `useQuery` + `useMutation` | TanStack Query v5 (2023), stable | Optimistic updates, background refetch, cache coherence |
| Radix UI v0 direct installs | shadcn components wrapping Radix primitives | shadcn popularized ~2023 | Project already uses this pattern for Badge, Tabs |
| `next-pwa` (abandoned) | `serwist` | 2023 | Already in project |
| Custom swipe handling | CSS `overscroll` + pointer events or `react-swipeable` | Browser support matured ~2022 | Can do CSS-only without extra deps |

**Deprecated/outdated:**
- `@next/react-query`: Not a real package — TanStack Query works directly with Next.js App Router. No special adapter needed.
- `next-connect`: Not needed; Server Actions replace API route mutation handlers.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | CSS-only swipe-to-reveal works reliably on iOS Safari 17+ without pointer event quirks | Code Examples, Pitfalls | Need to fall back to `react-swipeable`; adds a dep but not a blocker |
| A2 | `routineStep.status` default of `'active'` is backward-compatible for existing rows (Postgres ALTER COLUMN with DEFAULT applies to new rows only; existing rows need UPDATE) | Schema Gap Analysis | Drizzle migration must include `UPDATE routine_step SET status = 'active' WHERE status IS NULL` |
| A3 | TanStack Query `useQuery` can be used as a drop-in replacement for `useRoutineOffline`'s `useEffect`-based fetch without needing the `@tanstack/react-query-next-experimental` package | Standard Stack | If Next.js App Router streaming causes issues, may need react-query's experimental server components integration |

---

## Open Questions

1. **`routineStep.userId` does not exist in the schema**
   - What we know: `routineStep` has `routineId` (FK to `routine`), and `routine` has `userId`. Auth check in Server Actions requires knowing which user owns a step.
   - What's unclear: Should we join through `routine` to verify ownership, or add a denormalized `userId` to `routineStep` for faster/simpler auth checks?
   - Recommendation: Use a join for ownership verification (`WHERE routineStep.id = ? AND routine.userId = session.user.id`) rather than denormalizing. Keeps schema clean. Denormalized `userId` on `routineStep` is only needed if query performance becomes an issue.

2. **`ProductAdoptionEvent.eventType` as free text vs. Postgres enum**
   - What we know: D-06 specifies `introduced | continued | paused | removed` as values. Drizzle uses `text()` by default for enums in the project.
   - What's unclear: Should this be a Postgres native enum or constrained text with a Zod check?
   - Recommendation: Keep `text()` consistent with the project's existing pattern (all other `eventType` columns use `text()`). Add a Zod schema for Server Action validation to enforce the values at the application layer.

3. **Retroactive "introduced" events — data volume concern**
   - What we know: D-08 requires writing "introduced" events for all existing steps on "first routine edit." Some users may have 6-8 steps.
   - What's unclear: Is this a one-time per-user operation or per-step-per-session?
   - Recommendation: Check for the existence of any `ProductAdoptionEvent` for the user's routine before backfilling. Write backfill once per user (first time any mutation happens), not on every edit.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | npm installs | ✓ | 20.x (inferred from `@types/node: ^20`) | — |
| Neon (PostgreSQL) | Drizzle migrations | ✓ (configured via DATABASE_URL) | — | — |
| `@tanstack/react-query` | D-05 optimistic updates | ✗ NOT INSTALLED | — | None — must install |
| `vaul` | Bottom sheet (D-03) | ✗ NOT INSTALLED | — | `@radix-ui/react-dialog` (less mobile-optimized) |
| `@radix-ui/react-dialog` | Confirmation dialogs (D-04) | ✗ NOT INSTALLED | — | None — must install |
| `@radix-ui/react-alert-dialog` | Destructive remove confirm | ✗ NOT INSTALLED | — | None — must install |

**Missing dependencies with no fallback:**
- `@tanstack/react-query` — blocks all optimistic mutation work (D-05)
- `@radix-ui/react-dialog` — blocks confirmation dialog (D-04)

**Missing dependencies with fallback:**
- `vaul` — `@radix-ui/react-dialog` can serve as a sheet fallback, but lacks swipe-to-dismiss on mobile

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.4 |
| Config file | `vitest.config.ts` (root) |
| Quick run command | `npm test -- --reporter=verbose` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REC-03 | `editStep` Server Action validates input, updates `routineStep`, returns success | unit | `npm test -- tests/routine-actions.test.ts -t "editStep"` | ❌ Wave 0 |
| REC-04 | `addStep` Server Action inserts new step + "introduced" event in same transaction | unit | `npm test -- tests/routine-actions.test.ts -t "addStep"` | ❌ Wave 0 |
| REC-05 | `removeStep` sets `status = 'removed'` + writes `ProductAdoptionEvent` atomically | unit | `npm test -- tests/routine-actions.test.ts -t "removeStep"` | ❌ Wave 0 |
| REC-06 | `pauseStep` sets `status = 'paused'`, sets `pausedAt`, writes `ProductAdoptionEvent` | unit | `npm test -- tests/routine-actions.test.ts -t "pauseStep"` | ❌ Wave 0 |
| AFF-03 | `attachAffiliateUrls` does not reorder or filter steps | unit | `npm test -- tests/affiliate-utils.test.ts` | ❌ Wave 0 |
| AFF-04 | `attachAffiliateUrls` returns all steps including those without an affiliate URL | unit | `npm test -- tests/affiliate-utils.test.ts -t "no affiliate"` | ❌ Wave 0 |
| AFF-01 | Expired `affiliateExpiry` causes fallback URL to be served instead | unit | `npm test -- tests/affiliate-utils.test.ts -t "expiry"` | ❌ Wave 0 |
| REC-09 / AFF-02 | Affiliate badge text is exactly "Affiliate link — we may earn a commission" | unit | `npm test -- tests/affiliate-badge.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/routine-actions.test.ts` — covers REC-03, REC-04, REC-05, REC-06 (unit tests for Server Action logic, mocking DB)
- [ ] `tests/affiliate-utils.test.ts` — covers AFF-01, AFF-03, AFF-04 (pure function tests)
- [ ] `tests/affiliate-badge.test.tsx` — covers REC-09/AFF-02 (badge copy snapshot)
- [ ] Install Wave 0 deps: `npm install @tanstack/react-query vaul @radix-ui/react-dialog @radix-ui/react-alert-dialog && npm install --save-dev @tanstack/react-query-devtools`

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Better Auth session check in every Server Action (`auth.api.getSession`) — existing pattern from quiz.ts |
| V3 Session Management | yes | Session provided by Better Auth; no custom session code |
| V4 Access Control | yes | Step ownership verified by joining routineStep → routine → userId; no `userId` in client payload |
| V5 Input Validation | yes | Zod schemas on all Server Action inputs; `editStep` schema validates `productName`, `productCategory`, `instructions` |
| V6 Cryptography | no | No new cryptographic operations in Phase 3 |

### Known Threat Patterns for this Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unauthorized step mutation (edit/remove another user's step) | Elevation of Privilege | Auth check + ownership join in every Server Action — never trust client-provided userId |
| Affiliate URL injection via `editStep` | Tampering | `affiliateUrl` is NOT an editable field in the `editStep` action — only set via DB-level admin operations |
| Clinical language in new step content | Tampering / Trust Violation | User-supplied `productName`/`instructions` from `editStep`/`addStep` must run through the clinical language linter (`scripts/lint-clinical-language.mjs`) pattern — or explicitly note this is user content, not system-generated |
| Mass assignment via Server Action | Tampering | Zod schema explicitly lists allowed fields; `routineId`, `userId`, `affiliateUrl` are never in the editable schema |

**Note on clinical language:** REC-11 forbids clinical language in "recommendation copy." User-supplied edits (product names, instructions) are user-authored content, not system recommendations — REC-11 does not apply to user input. However, system-generated content added by `addStep` (default instructions) must still pass the linter.

---

## Sources

### Primary (HIGH confidence)
- [VERIFIED: npm registry 2026-04-13] `@tanstack/react-query@5.99.0` — peer deps, React 19 compat
- [VERIFIED: npm registry 2026-04-13] `vaul@1.1.2`, `@radix-ui/react-dialog@1.1.15`, `@radix-ui/react-alert-dialog@1.1.15`
- [VERIFIED: codebase grep] `lib/schema.ts` — confirmed affiliate columns exist on `routineStep`; confirmed no `status` or `pausedAt` columns; confirmed no `productAdoptionEvent` table
- [VERIFIED: codebase grep] `drizzle/0000_add_profile_userid_unique.sql` — confirmed DB state matches schema.ts
- [VERIFIED: codebase grep] `lib/actions/quiz.ts` — established Server Action pattern
- [VERIFIED: codebase grep] `lib/offline-db.ts` — confirmed Dexie version 2, no additional stores in Phase 3
- [VERIFIED: codebase grep] `package.json` — confirmed TanStack Query is NOT installed; confirmed React 19.2.4

### Secondary (MEDIUM confidence)
- [CITED: tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates] — `onMutate` / `cancelQueries` pattern
- [CITED: vaul.emilkowal.ski] — Vaul Drawer component API and safe-area handling
- [CITED: ui.shadcn.com/docs/components/drawer] — shadcn Drawer built on vaul

### Tertiary (LOW confidence)
- CSS-only swipe-to-reveal approach — [ASSUMED] based on pointer events API; not validated against iOS Safari specifically

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all package versions verified against npm registry
- Architecture: HIGH — patterns derived from existing codebase code + locked decisions
- Schema gaps: HIGH — verified by reading actual schema.ts and SQL migration
- Pitfalls: MEDIUM — some (TanStack/Dexie interaction) based on framework docs; CSS swipe is ASSUMED
- Security: HIGH — follows established ASVS + project pattern

**Research date:** 2026-04-13
**Valid until:** 2026-05-13 (stable libraries; re-verify if TanStack Query major version releases)
