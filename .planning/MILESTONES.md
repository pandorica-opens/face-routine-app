# Milestones

## v1.0 MVP (Shipped: 2026-04-14)

**Phases completed:** 4 phases, 27 plans, 38 tasks
**Timeline:** 5 days (2026-04-09 → 2026-04-14)
**LOC:** ~47,400 insertions across 227 files

**Key accomplishments:**

1. Full auth system (email/password, Google OAuth, Apple OAuth, password reset) with Better Auth 1.6.2, GDPR consent architecture, and wellness disclaimer on all recommendation surfaces
2. 8-question skin quiz with rule-based AM/PM routine generation engine, "Starting point" framing, clinical language compliance, and complete PostHog quiz funnel analytics
3. Full routine management (add, edit, pause, remove steps) with TanStack Query optimistic updates, offline Dexie sync, affiliate link scaffolding, and product adoption event tracking
4. Daily symptom/trigger logging (<60s mobile) — severity sliders, lifestyle accordion, product triggers, paginated history with edit/delete, and offline-first IndexedDB sync pipeline
5. VAPID push notifications with Vercel cron scheduling, configurable cadence (daily/2-day/weekly), non-guilt prompt copy, and opt-out rate health metric tracking
6. PWA installable shell with Serwist service worker, terracotta bottom tab bar, PostHog cookieless analytics, and complete Neon + Drizzle 9-table schema

**Known gaps:**

- Phase 5 (Progress Graphs) not started — PROG-01 through PROG-08 deferred
- Phase 4 UI (form-heavy sliders) being replaced in v2.0 UX pivot

**Archives:**

- [v1.0-ROADMAP.md](milestones/v1.0-ROADMAP.md)
- [v1.0-REQUIREMENTS.md](milestones/v1.0-REQUIREMENTS.md)

---
