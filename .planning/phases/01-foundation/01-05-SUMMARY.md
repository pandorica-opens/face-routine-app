---
phase: "01"
plan: "05"
subsystem: offline
tags: [dexie, indexeddb, offline, pwa, hooks, components]
dependency_graph:
  requires: [01-02]
  provides: [offline-db, use-offline-status, offline-banner]
  affects: [app/(app)/layout.tsx, Phase 4 offline sync]
tech_stack:
  added: [dexie@4.4.2]
  patterns: [Dexie EntityTable, navigator.onLine event listeners, CSS custom properties for theming]
key_files:
  created:
    - lib/offline-db.ts
    - lib/hooks/use-offline-status.ts
    - components/shell/offline-banner.tsx
  modified:
    - app/(app)/layout.tsx
    - package.json
decisions:
  - "Dexie version 1 stores locked — Phase 4 adds version 2 with pending_sync, offline_symptom_log, offline_trigger_log"
  - "wasOffline flag established in hook API to avoid breaking change when Phase 4 consumes it"
  - "requestPersistentStorage is best-effort — non-blocking, returns void regardless of browser grant"
metrics:
  duration: "~10 minutes"
  completed: "2026-04-11"
  tasks_completed: 2
  files_changed: 5
---

# Phase 01 Plan 05: Offline Data Layer (Dexie.js IndexedDB) Summary

## One-Liner

Dexie.js v4.4.2 GlowifyDB with version 1 routines store, cacheRoutineOffline/getCachedRoutine helpers, useOfflineStatus hook with wasOffline Phase 4 readiness flag, and OfflineBanner component using CSS custom properties.

## What Was Built

### Dexie GlowifyDB (lib/offline-db.ts)

- Installed `dexie@4.4.2`
- `GlowifyDB` class extends `Dexie` with `version(1)` defining the `routines` store (indexed: `id, userId, fetchedAt`)
- Exported helpers: `cacheRoutineOffline()`, `getCachedRoutine()`, `requestPersistentStorage()`
- SSR guard comment at top: module must not be imported in Server Components — use dynamic import or `useEffect`
- Version 1 is permanently locked; Phase 4 adds version 2 with `pending_sync`, `offline_symptom_log`, `offline_trigger_log`

### useOfflineStatus Hook (lib/hooks/use-offline-status.ts)

- Client-only hook (`'use client'`) monitoring `window` online/offline events
- Returns `{ isOffline, wasOffline }` — `wasOffline` stays `true` after reconnect to signal Phase 4 sync queue flush
- SSR-safe: defaults to `online` before `useEffect` hydrates

### OfflineBanner Component (components/shell/offline-banner.tsx)

- Renders only when `isOffline === true`
- Uses `var(--offline-bg)` (#FFF3CD) and `var(--offline-text)` (#7A5C00) CSS custom properties
- `role="status"` + `aria-live="polite"` for accessible announcement
- Lucide `WifiOff` icon + "You're offline — showing cached content" message

### Layout Integration (app/(app)/layout.tsx)

- `<OfflineBanner />` added above `<main>` — renders at top of viewport when offline

## Phase 4 Readiness

| Export | File | Phase 4 Usage |
|--------|------|---------------|
| `cacheRoutineOffline()` | lib/offline-db.ts | Cache routines after fetch |
| `getCachedRoutine()` | lib/offline-db.ts | Fallback read when offline |
| `requestPersistentStorage()` | lib/offline-db.ts | Call after login |
| `wasOffline` | lib/hooks/use-offline-status.ts | Trigger sync queue flush on reconnect |
| `version(2)` (Phase 4) | lib/offline-db.ts | Add pending_sync, offline_symptom_log, offline_trigger_log |

**CRITICAL Phase 4 constraint:** Never modify `this.version(1)` block. Add `this.version(2)` as a new block only.

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 01-05-01 | a1d9fff | Dexie GlowifyDB v1 schema + offline helpers |
| 01-05-02 | 711be5c | Offline status hook, banner component, layout integration |

## Deviations from Plan

None — plan executed exactly as written.

Pre-existing TypeScript errors (class-variance-authority, clsx, tailwind-merge missing from UI components created by parallel agents) are out of scope and deferred.

## Known Stubs

None — all exports are fully implemented for Phase 1 scope. The `wasOffline` flag is intentionally unused in Phase 1; it is an API hook for Phase 4 and explicitly documented as such in both the hook and plan context.

## Threat Flags

None — no new network endpoints, auth paths, or trust boundary surface introduced. IndexedDB is client-side storage scoped per origin.

## Self-Check: PASSED
