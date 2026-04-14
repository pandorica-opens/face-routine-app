---
phase: 03-routine-product-catalog
plan: "04"
subsystem: routine-data-flow
tags: [tanstack-query, optimistic-updates, mutations, offline, dexie]
dependency_graph:
  requires: [03-02, 03-03]
  provides: [full-routine-data-flow, optimistic-mutation-hooks]
  affects: [app/(app)/page.tsx, lib/hooks/use-routine-offline.ts]
tech_stack:
  added: []
  patterns: [tanstack-query-v5-optimistic-mutations, dexie-cache-sync, soft-delete-filter]
key_files:
  created:
    - lib/hooks/use-routine-mutations.ts
  modified:
    - app/api/routine/[userId]/route.ts
    - lib/hooks/use-routine-offline.ts
    - app/(app)/page.tsx
decisions:
  - "useQueryClient.setQueryData used for optimistic cache updates; previous snapshot captured for rollback"
  - "Dexie sync is fire-and-forget in onSettled after invalidation to avoid blocking UI"
  - "useEffect on mount seeds TanStack Query cache from Dexie to prevent empty flash on slow connections"
  - "API route uses ne(status, 'removed') — paused steps are still returned and render with paused visual state"
metrics:
  duration: "~15 minutes"
  completed_date: "2026-04-13"
  tasks_completed: 2
  files_modified: 4
---

# Phase 03 Plan 04: TanStack Query Mutations and Data Flow Wiring Summary

TanStack Query optimistic mutations with Dexie cache sync wired to RoutineTabs via home page; API route excludes soft-deleted steps.

## Objective

Wire TanStack Query mutations with optimistic updates, migrate `useRoutineOffline` to `useQuery`, update the API route to filter removed steps, and connect the home page to all mutation hooks — completing the full routine management data flow.

## Tasks Completed

| # | Name | Commit | Files |
|---|------|--------|-------|
| 1 | Update API route to filter removed steps and migrate useRoutineOffline to TanStack Query | 9806777 | app/api/routine/[userId]/route.ts, lib/hooks/use-routine-offline.ts |
| 2 | TanStack Query mutation hooks and home page wiring | 6b801cf | lib/hooks/use-routine-mutations.ts, app/(app)/page.tsx |

## What Was Built

### `app/api/routine/[userId]/route.ts`
Added `ne(routineStep.status, 'removed')` filter to the steps query. The import was updated to include `ne` from `drizzle-orm`. Removed steps are now filtered at the database layer — they never reach the client (T-03-09 mitigation). Paused steps continue to be returned and render with the paused visual state.

### `lib/hooks/use-routine-offline.ts`
Full rewrite from `useState` + `useEffect` + `fetch` to TanStack Query `useQuery`. Key design points:
- `queryKey: ['routine', userId]` — shared key used by mutations for cache invalidation
- `staleTime: 60_000ms` — avoids unnecessary refetches on tab focus
- `enabled: !!userId && !isOffline` — disables server fetch when offline
- `useEffect` on mount seeds the TanStack Query cache from Dexie IndexedDB if no server data is present, preventing empty state flash on slow connections
- On successful fetch, Dexie cache is updated (fire-and-forget) for future offline reads
- Return shape is identical to the previous implementation: `{ data, isLoading, isOffline, source, error }`

### `lib/hooks/use-routine-mutations.ts`
New hook `useRoutineMutations(userId)` exporting five TanStack Query mutations following the v5 optimistic update pattern:

| Mutation | `onMutate` | Toast on error |
|----------|-----------|----------------|
| `editMutation` | Update productName, productCategory, instructions for stepId | "Change not saved — check your connection and try again." |
| `addMutation` | Append temp step with `id: temp-${Date.now()}`, maxOrder+1 | "Something went wrong. Please try again." |
| `removeMutation` | Filter step out by stepId | "Change not saved — check your connection and try again." |
| `pauseMutation` | Set status='paused', pausedAt=new Date().toISOString() | "Change not saved — check your connection and try again." |
| `resumeMutation` | Set status='active', pausedAt=null | "Change not saved — check your connection and try again." |

All mutations: capture previous cache snapshot → rollback on error → `invalidateQueries` → Dexie sync in `onSettled`.

### `app/(app)/page.tsx`
- Added `useRoutineMutations(userId)` call
- Passed all five mutation callbacks to `RoutineTabs`: `onEdit`, `onAdd`, `onPause`, `onRemove`, `onResume`

## Deviations from Plan

None — plan executed exactly as written. The `useEffect` approach for Dexie seeding on mount was specified in the plan's action section.

## Threat Mitigations Applied

| Threat | Mitigation |
|--------|-----------|
| T-03-09 Information Disclosure | `ne(routineStep.status, 'removed')` filter in API route — removed steps never sent to client |
| T-03-10 Tampering (optimistic cache) | Accepted — optimistic cache is speculative; server validates and rollback occurs on failure |

## Known Stubs

None — all data flow is fully wired. Mutations call real Server Actions, which write to the database.

## Self-Check

- [x] `lib/hooks/use-routine-mutations.ts` exists and exports `useRoutineMutations`
- [x] `app/api/routine/[userId]/route.ts` contains `ne(routineStep.status, 'removed')`
- [x] `lib/hooks/use-routine-offline.ts` contains `useQuery` and `queryKey: ['routine', userId]`
- [x] `app/(app)/page.tsx` contains `useRoutineMutations`, `onEdit`, `onAdd`, `onPause`, `onRemove`, `onResume`
- [x] `npx tsc --noEmit` exits 0
- [x] Commits 9806777 and 6b801cf exist
