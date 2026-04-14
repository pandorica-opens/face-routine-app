# Roadmap: Glowify

**Milestone:** v2.0 UX Pivot + CV Skin Scoring
**Goal:** Rebuild frontend around activity feed UX model with CV-powered skin scoring, replacing v1 form-heavy UI. Add progress visualization, KPI dashboard, and micro-logging.
**Phases:** 6 (Phases 5-10, continuing from v1.0)
**Granularity:** Fine

---

## Milestones

- ✅ **v1.0 MVP** — Phases 1-4 (shipped 2026-04-14)
- 🚧 **v2.0 UX Pivot + CV Skin Scoring** — Phases 5-10 (in progress)

## Phases

<details>
<summary>✅ v1.0 MVP (Phases 1-4) — SHIPPED 2026-04-14</summary>

- [x] Phase 1: Foundation (10/10 plans) — Auth, PWA shell, database schema, GDPR consent, offline scaffolding
- [x] Phase 2: Quiz & Onboarding (5/5 plans) — Skin quiz, profile, rule-based routine generation
- [x] Phase 3: Routine & Product Catalog (5/5 plans) — Routine management, affiliate scaffolding, product adoption tracking
- [x] Phase 4: Symptom & Trigger Logging (7/7 plans) — Daily log flow, offline sync, push notifications

See [v1.0-ROADMAP.md](milestones/v1.0-ROADMAP.md) for full details.

</details>

### 🚧 v2.0 UX Pivot + CV Skin Scoring

- [ ] **Phase 5: Home Screen & Activity Feed** — Activity feed timeline, FAB quick actions, bottom sheet forms, navigation restructure
- [ ] **Phase 6: KPI Dashboard & Micro-logging** — Summary cards, routine adherence, reaction count, trend direction, quick-tap product logging
- [ ] **Phase 7: Progress Visualization** — Symptom graphs, rolling averages, calendar heatmap, baseline comparison, weekly summary
- [ ] **Phase 8: Guided Photo Capture** — Camera UI, MediaPipe WASM face overlay, auto-capture, iOS Safari fallback, CCPA biometric consent
- [ ] **Phase 9: ML Scoring Pipeline** — Infrastructure (checkin tables, Inngest, Upstash Redis), Modal Python service, zone extraction, histogram scoring
- [ ] **Phase 10: Score Display & Onboarding v2** — Score tiles, Glow Score, redness zone map, Fitzpatrick onboarding, first photo in onboarding

---

## Stack Decisions

Carried forward from v1.0 + new additions for v2.0:

| Layer | Choice | Key Constraint |
|-------|--------|----------------|
| Framework | Next.js 16.2, App Router, Server Actions | Server Components keep AI keys/DB queries server-side; Turbopack is default bundler |
| Styling | Tailwind CSS v4.0 (CSS-first config) | No tailwind.config.js; container queries built-in for mobile-first PWA |
| Components | shadcn/ui (Radix + Tailwind) | Copy-paste model; chart components built on Recharts |
| State | Zustand (client ephemeral) + TanStack Query v5 (server state) | Offline-first writes go to IndexedDB first |
| Database | Neon (serverless PostgreSQL) + Drizzle ORM | Drizzle runs in Edge Runtime without connection pooler |
| Auth | Better Auth (self-hosted, Drizzle adapter) | Sessions stored in Neon DB |
| Storage | Vercel Blob (private mode, AES-256 at rest) | Photos served via signed URLs to Modal |
| Analytics | PostHog (cookieless mode) | No cookie consent banner needed |
| PWA | Serwist (@serwist/next) | next-pwa is unmaintained |
| Offline | IndexedDB via Dexie.js + manual sync queue flush | SyncManager NOT used — poor iOS Safari support |
| Forms | React Hook Form + Zod (shared frontend/backend schemas) | Single Zod schema validates both client and server |
| Testing | Vitest (unit/integration) + Playwright (E2E) | Both confirmed in official Next.js docs |
| **Face Detection** | **MediaPipe Tasks Vision (WASM)** | **Client-side, 478 landmarks, 30+ FPS, no server round-trip** |
| **Job Queue** | **Inngest** | **Durable step-level retry, 50K free runs/month, single Next.js route** |
| **ML Compute** | **Modal (Python, CPU-only)** | **Serverless, ~$0.40/mo for 1K weekly users, 2-4s cold starts** |
| **Cache** | **Upstash Redis** | **HTTP-based serverless Redis, pay-per-request, score caching** |

---

## Phase Details

### Phase 5: Home Screen & Activity Feed
**Goal**: Replace the v1 home page with an activity feed timeline and FAB quick-action launcher — the new front door of the app.
**Depends on**: Phase 4 (v1 logging backend provides feed data)
**Requirements**: UXF-01, UXF-02, UXF-03, UXF-04, UXF-05, UXF-06
**Success Criteria** (what must be TRUE):
  1. Home screen displays a reverse-chronological activity feed showing log entries, routine changes, and system messages as typed cards
  2. FAB "+" button opens a bottom sheet with 4 quick actions (Log Products, Log Reaction, Take Skin Photo, Add Note) — each action opens an inline form, not a page navigation
  3. Feed loads incrementally with skeleton states and renders from cached IndexedDB data when offline
  4. Bottom tab navigation is restructured for v2 (Home/Feed, Progress, Photo, Routine, Settings)
  5. v1 log page functionality is preserved — existing log data appears in the feed
**Plans**: TBD (run `/gsd-plan-phase 5`)
**UI hint**: yes

---

### Phase 6: KPI Dashboard & Micro-logging
**Goal**: Add summary dashboard cards above the feed and enable quick-tap micro-logging for routine adherence tracking.
**Depends on**: Phase 5 (home screen shell)
**Requirements**: KPI-01, KPI-02, KPI-03, KPI-04, KPI-05, MLG-01, MLG-02, MLG-03, MLG-04
**Success Criteria** (what must be TRUE):
  1. Dashboard section above the feed shows 4 KPI cards: Skin Score (placeholder CTA until Phase 10), Routine Adherence %, Reaction Count (7d), Trend direction
  2. Each KPI card is tappable — expands or navigates to detail view (progressive disclosure)
  3. User can tap routine steps to mark "used today" in under 5 seconds — tap toggles, no forms
  4. Routine Adherence % is calculated from micro-log data (steps used / total active steps this week)
  5. Quick reaction log from FAB completes in under 15 seconds (1-5 emoji severity, optional region, optional note)
  6. Micro-log entries persist to IndexedDB and sync to server
**Plans**: TBD (run `/gsd-plan-phase 6`)
**UI hint**: yes

---

### Phase 7: Progress Visualization
**Goal**: Users see graphed evidence of progress — symptom severity trends, rolling averages, calendar heatmap, and weekly summary.
**Depends on**: Phase 5 (navigation), Phase 4 (log data)
**Requirements**: PROG-01, PROG-02, PROG-03, PROG-04, PROG-05, PROG-06, PROG-07
**Success Criteria** (what must be TRUE):
  1. Line graph of symptom severity over time per condition with 7-day rolling average overlay
  2. Range switcher: 2 weeks / 30 days / 90 days / all time
  3. "Baseline vs. now" card showing week-1 average versus current-week average
  4. Empty state shows "Log for X more days to see your first trend" — not a blank chart
  5. Calendar heatmap showing logged vs. skipped days
  6. Weekly in-app summary notification with condition averages
  7. All graphs render from cached IndexedDB data when offline
**Plans**: TBD (run `/gsd-plan-phase 7`)
**UI hint**: yes

---

### Phase 8: Guided Photo Capture
**Goal**: Users can take a guided skin photo with face overlay positioning feedback, auto-capture, and iOS Safari fallback — triggerable from the FAB.
**Depends on**: Phase 5 (FAB "Take Skin Photo" action)
**Requirements**: CAP-01, CAP-02, CAP-03, CAP-04, CAP-05, PRV-01
**Success Criteria** (what must be TRUE):
  1. Camera view shows face outline overlay that turns green when positioning, lighting, and angle conditions are met
  2. Photo auto-captures after 2 seconds of passing all conditions; user can also tap to capture manually
  3. Review screen shows captured photo with retake/confirm options
  4. On iOS Safari PWA where getUserMedia fails, automatic fallback to native file input with camera capture
  5. Plain-language fail reasons guide the user ("Too dark", "Turn to face camera")
  6. CCPA biometric consent notice shown before first photo capture
  7. MediaPipe WASM loads and runs face detection at acceptable FPS in-browser
**Plans**: TBD (run `/gsd-plan-phase 8`)
**UI hint**: yes

---

### Phase 9: ML Scoring Pipeline
**Goal**: Build the async scoring infrastructure — photo upload pipeline, Inngest orchestration, Modal Python scoring service, and score storage.
**Depends on**: Phase 8 (photos to score)
**Requirements**: SCR-01, SCR-02, SCR-03, SCR-04, SCR-05, SCR-06, SCR-07, PRV-03
**Success Criteria** (what must be TRUE):
  1. Checkin + checkinScore tables created in Neon with status machine (uploading → processing → scored → failed)
  2. Inngest process-checkin pipeline orchestrates 4 steps with independent retry: validate, call Modal, store scores, update cache
  3. Modal Python service extracts 6 face zones, computes CIELAB histogram scores, returns 4 primary scores + Glow Score + zone severity map
  4. Scoring thresholds are stratified by Fitzpatrick type group (I-III, IV-VI)
  5. Zone crops are deleted after scoring — only scores retained
  6. Upstash Redis caches latest scores for fast home screen reads
  7. Client can poll for checkin status and receives push notification when scoring completes
**Plans**: TBD (run `/gsd-plan-phase 9`)
**UI hint**: no (backend/infrastructure)

---

### Phase 10: Score Display & Onboarding v2
**Goal**: Wire real ML scores into the KPI dashboard, add score detail views, redness zone map, and update onboarding for Fitzpatrick selection and first photo capture.
**Depends on**: Phase 6 (KPI dashboard), Phase 9 (scoring pipeline)
**Requirements**: DSP-01, DSP-02, DSP-03, DSP-04, DSP-05, DSP-06, DSP-07, ONB-01, ONB-02, ONB-03, ONB-04, ONB-05, ONB-06, PRV-02, NTF-01, NTF-02
**Success Criteria** (what must be TRUE):
  1. Skin Score KPI card shows real Glow Score with weekly trend delta
  2. Tapping Skin Score card reveals 4 score tiles (Clarity, Redness, Smoothness, Radiance) with designated colors and week-on-week deltas
  3. Score labels map to ranges (Clear 80+, Mild 65-79, Moderate 45-64, Elevated 25-44, High 0-24)
  4. Redness zone map displays as SVG face diagram with per-zone severity coloring
  5. Scores only shown in trend context — requires at least 2 check-ins
  6. Onboarding includes Fitzpatrick type selection, birth year, skin concerns multi-select
  7. Fitzpatrick IV-VI users see accuracy limitation messaging and Founding Contributors invitation
  8. First guided photo check-in is part of onboarding (not skippable)
  9. Weekly push notification reminder for photo check-in on chosen day/time
  10. User can delete any check-in photo with immediate removal from storage
**Plans**: TBD (run `/gsd-plan-phase 10`)
**UI hint**: yes

---

## Progress

**Execution Order:** 5 -> 6 -> 7 -> 8 -> 9 -> 10
(Phases 7 and 8 can run in parallel after Phase 5)

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Foundation | v1.0 | 10/10 | Complete | 2026-04-10 |
| 2. Quiz & Onboarding | v1.0 | 5/5 | Complete | 2026-04-11 |
| 3. Routine & Product Catalog | v1.0 | 5/5 | Complete | 2026-04-12 |
| 4. Symptom & Trigger Logging | v1.0 | 7/7 | Complete | 2026-04-14 |
| 5. Home Screen & Activity Feed | v2.0 | 0/? | Not started | - |
| 6. KPI Dashboard & Micro-logging | v2.0 | 0/? | Not started | - |
| 7. Progress Visualization | v2.0 | 0/? | Not started | - |
| 8. Guided Photo Capture | v2.0 | 0/? | Not started | - |
| 9. ML Scoring Pipeline | v2.0 | 0/? | Not started | - |
| 10. Score Display & Onboarding v2 | v2.0 | 0/? | Not started | - |
