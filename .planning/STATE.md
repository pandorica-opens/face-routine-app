---
gsd_state_version: 1.0
milestone: v2.0
milestone_name: UX Pivot + CV Skin Scoring
status: Roadmapped
last_updated: "2026-04-14T13:00:00.000Z"
last_activity: 2026-04-14
progress:
  total_phases: 6
  completed_phases: 0
  total_plans: 0
  completed_plans: 0
  percent: 0
---

# Glowify — Project State

## Project Reference

See: `.planning/PROJECT.md` (updated 2026-04-14)

**Core value:** Progress tracking — ML-scored evidence that skin is improving through weekly photo check-ins and 4 primary scores.
**Current focus:** v2.0 — UX Pivot + CV Skin Scoring

## Current Position

Phase: 5 (Home Screen & Activity Feed)
Plan: Not started
Status: Roadmapped — ready for `/gsd-plan-phase 5`
Last activity: 2026-04-14

## Accumulated Context

### From v1.0

- Phases 1-4 complete (auth, quiz, routine, logging). Phase 5 (progress graphs) deferred to v2 as Phase 7.
- Stack: Next.js 16.2, Drizzle + Neon, Better Auth, Serwist PWA, PostHog cookieless, Dexie.js offline
- Dark mode fully themed, auth sign-up working
- Password reset enabled with console logging (no email provider yet)
- Phase 4 UI (form-heavy sliders) being replaced by activity feed + CV scoring in v2

### v2.0 Scope

6 phases (5-10), 51 requirements:
- Phases 5-6: UX pivot (activity feed, FAB, KPI dashboard, micro-logging)
- Phase 7: Progress visualization (carried from v1)
- Phases 8-9: CV pipeline (photo capture, ML scoring)
- Phase 10: Score display + onboarding v2

### Key Decisions Locked

- **Platform:** PWA (mobile-first, no App Store)
- **Framework:** Next.js 16.2, App Router, Server Actions
- **DB:** Neon + Drizzle
- **Auth:** Better Auth (self-hosted, Drizzle adapter)
- **PWA tooling:** Serwist
- **Analytics:** PostHog cookieless mode
- **Offline:** Dexie.js IndexedDB + manual sync queue
- **Face Detection:** MediaPipe Tasks Vision (WASM, client-side)
- **Job Queue:** Inngest (durable step-level retry)
- **ML Compute:** Modal (Python, CPU-only)
- **Cache:** Upstash Redis (serverless, HTTP-based)

## Next Action

Run `/gsd-plan-phase 5` to create detailed plan for Home Screen & Activity Feed.

---
*Last updated: 2026-04-14 after v2.0 roadmap creation*
