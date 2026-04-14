# Retrospective

## Milestone: v1.0 — MVP

**Shipped:** 2026-04-14
**Phases:** 4 | **Plans:** 27 | **Tasks:** 38

### What Was Built

- Full auth system with email/password, Google OAuth, Apple OAuth, and session persistence
- 8-question skin quiz with rule-based AM/PM routine generation engine
- Complete routine management (add, edit, pause, remove) with optimistic updates and offline sync
- Daily symptom/trigger logging with severity sliders, lifestyle accordion, and product event tracking
- Offline-first architecture: Dexie.js IndexedDB outbox with automatic sync queue flush
- VAPID push notifications with configurable cadence and non-guilt prompts
- PWA installable shell with Serwist service worker and PostHog cookieless analytics
- 9-table Drizzle schema on Neon with client-UUID time-series tables

### What Worked

- **Fine granularity planning** — 27 plans across 4 phases kept each unit small and shippable
- **Server Actions + Zod** — shared validation schemas between client and server eliminated a class of bugs
- **TDD for recommendation engine** — rule-based engine was tested before UI existed, clean contract
- **Dexie.js for offline** — IndexedDB abstraction with typed stores was straightforward to wire up
- **Better Auth** — self-hosted auth with Drizzle adapter gave full control over session storage

### What Was Inefficient

- **Phase 4 UI (sliders)** — Built form-heavy slider UI that's now being replaced by activity feed + CV scoring. Backend is reusable but UI work was throwaway.
- **Phase 5 never started** — Progress graphs were in v1 scope but got cut. Should have scoped v1 at Phase 4 from the start.
- **REQUIREMENTS.md overwritten prematurely** — v2.0 requirements were written before v1.0 was formally archived, requiring git recovery for archival.

### Patterns Established

- Zod schemas as single source of truth for form + Server Action validation
- Dexie.js outbox pattern for offline-first writes (pendingSyncLogs store)
- TanStack Query optimistic updates with Dexie cache sync on rollback
- Product adoption event tracking (introduced/continued/paused/removed timestamps)
- PostHog typed event helpers with metadata-only properties (PRIV-01 compliant)

### Key Lessons

- **Scope v1 tighter** — Phase 5 was aspirational. Shipping Phases 1-4 is a complete loop (auth -> quiz -> routine -> logging). Graphs are enhancement, not core.
- **UX discovery before implementation** — Phase 4 slider UI was built before the activity feed UX model was discovered. Earlier UX research would have saved the rework.
- **Archive before pivoting** — Formally complete milestones before starting new milestone definition to avoid state confusion.

---

## Cross-Milestone Trends

| Metric | v1.0 |
|--------|------|
| Phases | 4 |
| Plans | 27 |
| Tasks | 38 |
| Timeline | 5 days |
| LOC | ~47,400 |
| Files | 227 |

---
*Last updated: 2026-04-14*
