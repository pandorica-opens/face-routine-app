# Roadmap: Glowify

**Milestone:** v1.0 MVP
**Goal:** Deliver a privacy-first PWA where skin condition sufferers complete a quiz, receive a personalized routine, log symptoms and triggers daily, and see graphed evidence of progress.
**Phases:** 5
**Granularity:** Fine

---

## Stack Decisions

These decisions are locked for v1.0. They inform every phase's implementation constraints.

| Layer | Choice | Key Constraint |
|-------|--------|----------------|
| Framework | Next.js 16.2, App Router, Server Actions | Server Components keep AI keys/DB queries server-side; Turbopack is default bundler |
| Styling | Tailwind CSS v4.0 (CSS-first config) | No tailwind.config.js; container queries built-in for mobile-first PWA |
| Components | shadcn/ui (Radix + Tailwind) | Copy-paste model; chart components built on Recharts — no separate charting library |
| State | Zustand (client ephemeral) + TanStack Query v5 (server state) | Offline-first writes go to IndexedDB first, not server state |
| Database | Neon (serverless PostgreSQL) + Drizzle ORM | Vercel Postgres sunset Dec 2024; Drizzle runs in Edge Runtime without connection pooler |
| Auth | Better Auth (self-hosted, Drizzle adapter) | Sessions stored in YOUR Neon DB — required for GDPR cascade deletion |
| Storage | Vercel Blob (private mode, AES-256 at rest) | Photos served only through Vercel Functions; client-side EXIF strip before upload |
| AI | Vercel AI SDK + structured output (nightly batch, not real-time) | Photos NEVER sent to LLM; input is numeric logs only |
| Analytics | PostHog (cookieless mode) | No cookie consent banner needed for EU users |
| PWA | Serwist (@serwist/next) | next-pwa is unmaintained and incompatible with App Router |
| Offline | IndexedDB via Dexie.js + manual sync queue flush | SyncManager (Background Sync API) NOT used — poor iOS Safari support |
| Forms | React Hook Form + Zod (shared frontend/backend schemas) | Single Zod schema validates both client form and Server Action input |
| Testing | Vitest (unit/integration) + Playwright (E2E) | Both confirmed in official Next.js docs |

---

## Phases

- [x] **Phase 1: Foundation** - Auth, PWA shell, database schema, GDPR consent architecture, offline scaffolding
- [x] **Phase 2: Quiz & Onboarding** - Skin quiz, profile construction, rule-based routine generation, routine display
- [x] **Phase 3: Routine & Product Catalog** - Routine management, product catalog, affiliate link scaffolding, product adoption tracking
- [ ] **Phase 4: Symptom & Trigger Logging** - Daily log flow (<60s), symptom severity input, lifestyle/trigger inputs, offline sync, push notifications
- [ ] **Phase 5: Progress Graphs** - Symptom severity graphs, rolling average, calendar heatmap, weekly summary, offline graph rendering

### Deferred to v2.0

The following phases were moved out of v1.0 MVP scope (decision: 2026-04-14). They will be planned in the v2.0 milestone after user feedback validates v1.0.

- Phase 6: Trigger Correlation - Lifestyle trigger analysis, product-symptom correlation, pattern insights display
- Phase 7: Photo Vault - Encrypted photo capture, EXIF strip, Vercel Blob private storage, before/after comparison, offline capture
- Phase 8: AI Personalization - Explicit opt-in consent, nightly batch job, LLM-backed routine delta, user approval flow
- Phase 9: Affiliate & Analytics - Affiliate click/conversion tracking, affiliate link health checks, admin analytics dashboard, GDPR data export and deletion

---

## Phase Details

### Phase 1: Foundation
**Goal**: Stand up the authenticated, PWA-installable application shell with GDPR-compliant consent architecture and the complete database schema — everything every subsequent phase depends on.
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-09, AUTH-10, REC-10, REC-11, PRIV-01, PRIV-02, PRIV-05, PRIV-06, PRIV-07
**Success Criteria** (what must be TRUE):
  1. User can sign up with email/password, sign in with Google, sign in with Apple, and reset their password via email link — all sessions persist across device restarts
  2. During account creation, the user sees the wellness disclaimer ("Glowify is a wellness tool, not a medical service") and must explicitly acknowledge it before proceeding
  3. AI personalization consent is presented as a separate, granular opt-in screen — not bundled into account creation terms — and the user can skip it and return later
  4. The app installs as a PWA on iOS and Android home screens with a valid manifest, correct icons, and a working service worker that caches the app shell
  5. The app loads and displays cached content (routine, last log) when the device is offline
  6. Every screen that will display a recommendation or correlation result has a wellness disclaimer visible in the UI (not buried in settings)
  7. PostHog is initialized in cookieless mode — no cookie consent banner appears for EU users
**Plans**: 10 plans

Plans:
- [x] 01-01: Next.js 16.2 project scaffolding — create-next-app with TypeScript, Tailwind v4, App Router; configure Turbopack; set up Neon + Drizzle; define full DB schema (User, Profile, Routine, RoutineStep, SymptomLog, TriggerLog, PhotoEntry, AffiliateEvent, ConsentRecord)
- [x] 01-02: Better Auth setup — email/password, Google OAuth, Apple OAuth, password reset; Drizzle adapter; session persistence configuration; account detail endpoint (AUTH-01–06)
- [x] 01-03: GDPR consent architecture — ConsentRecord table (consent_type, granted_at, withdrawn_at); wellness disclaimer component (reusable, renders on every recommendation/correlation screen); AI consent screen (separate from signup); PRIV-01, PRIV-02, PRIV-05, PRIV-06, PRIV-07
- [x] 01-04: PWA shell — Serwist configuration; web app manifest (standalone, icons 192/512 maskable); app shell precaching; install prompt handling; verify installable on iOS Safari and Android Chrome
- [x] 01-05: Offline data layer — Dexie.js IndexedDB schema (mirrors server schema: logs, routine, quiz answers, pending_sync outbox); persistent storage request; sync queue flush pattern (online/offline event listeners + visibilitychange)
- [x] 01-06: UI shell — navigation layout, bottom tab bar (mobile-first), loading states, error boundaries, wellness disclaimer component wired to all recommendation surfaces; shadcn/ui init
- [x] 01-07: PostHog integration — initialize in cookieless mode; confirm no cookie banner required; wire up posthog.capture() infrastructure; ANA-01 quiz event stubs for Phase 2
- [x] 01-08: Offline routine cache — service worker Network-First strategy for routine API route with IndexedDB fallback; verify routine renders offline (REC-10); confirm recommendation copy linting rule: no "treats/cures/diagnoses/clinically proven" (REC-11)
- [x] 01-09: UAT gap closure — middleware auth redirect (session cookie check), delete stale app/page.tsx scaffold, add .claude to clinical lint skip patterns (AUTH-09, REC-11)
- [x] 01-10: Apple OAuth gap closure — add Apple socialProvider to Better Auth, Apple sign-in buttons on sign-up and sign-in pages, Apple OAuth env vars in .env.example (AUTH-03)
**UI hint**: yes

---

### Phase 2: Quiz & Onboarding
**Goal**: Users complete an 8-question skin quiz in under 3 minutes and immediately see a personalized AM/PM routine generated by the rule-based engine.
**Depends on**: Phase 1
**Requirements**: QUIZ-01, QUIZ-02, QUIZ-03, QUIZ-04, QUIZ-05, QUIZ-06, QUIZ-07, QUIZ-08, QUIZ-09, REC-01, REC-02, REC-07, REC-08
**Success Criteria** (what must be TRUE):
  1. User can complete the full quiz in under 3 minutes (8 questions maximum), with a visible step indicator ("Step 3 of 7") throughout
  2. User can select their skin conditions (acne, rosacea, eczema, combination, other), skin type, lifestyle baselines, and list existing products — and skip any non-essential question with a single tap
  3. Midway through the quiz, the user sees a preview of the routine format that motivates completion
  4. Immediately after finishing the quiz, the user sees a personalized AM routine and PM routine — each step displaying product category, specific product type, and usage instructions
  5. Routine recommendations are framed as "Starting point based on your quiz answers" (not as AI/personalized), use no clinical language, and are generated by the rule-based engine (not ML)
  6. Quiz answers are saved to the server and IndexedDB so the quiz is never repeated after account creation
  7. Analytics capture quiz_started, quiz_step_completed (per question), and quiz_completed events
**Plans**: 5 plans

Plans:
- [x] 02-01-PLAN.md — Phase 2 foundation: Vitest setup, Zod quiz schemas, shadcn component installation, Dexie v2 migration, profile.userId unique constraint
- [x] 02-02-PLAN.md — Quiz UI: auth-guarded /quiz route, 8-step wizard with progress indicator, all step components (conditions, skin type, lifestyle, products), skip affordance
- [x] 02-03-PLAN.md — TDD recommendation engine: rule-based skin type + conditions to AM/PM routine mapping, midpoint preview component, clinical language compliance
- [x] 02-04-PLAN.md — Server Action wiring: quiz submission, profile upsert, routine generation + persistence, home page quiz CTA and routine data display
- [x] 02-05-PLAN.md — Routine display UI: AM/PM tabs, step cards, "Starting point" framing badge, wellness badge, end-to-end verification checkpoint
**UI hint**: yes

---

### Phase 3: Routine & Product Catalog
**Goal**: Users can fully manage their routine (add, edit, pause, remove steps), and the system tracks product adoption dates for future correlation — including the affiliate link scaffolding needed before Phase 9.
**Depends on**: Phase 2
**Requirements**: REC-03, REC-04, REC-05, REC-06, REC-09, AFF-01, AFF-02, AFF-03, AFF-04
**Success Criteria** (what must be TRUE):
  1. User can edit any routine step, add a new step, remove a step (logging the removal date), and pause a step (logging the pause date) — all changes persist immediately and sync offline
  2. Routine steps with affiliate links display a visible "Affiliate link — we may earn a commission" label adjacent to the link, above the fold on the card
  3. A product recommendation appears in the routine even when no affiliate URL exists for it — good fits are never suppressed
  4. Recommendation ranking is determined solely by profile match; the affiliate URL layer is applied after ranking without reordering results
  5. Each routine step's affiliate URL is stored in the database with an expiry date and fallback URL
  6. Product adoption events (introduced, continued, paused, removed) are recorded with timestamps for correlation use in Phase 6
**Plans**: 5 plans

Plans:
- [x] 03-01-PLAN.md — Foundation: Drizzle schema extension (ProductAdoptionEvent table, routineStep status/pausedAt columns), TanStack Query + vaul + Radix dialog dependencies, QueryClientProvider wiring, Wave 0 test scaffolds
- [x] 03-02-PLAN.md — Server Actions: Zod validation schemas (editStep, addStep, stepId), five Server Actions (editStep, addStep, removeStep, pauseStep, resumeStep) with atomic ProductAdoptionEvent writes, ownership verification, retroactive introduced events
- [x] 03-03-PLAN.md — Routine edit UI: RoutineEditForm (inline edit), RoutineConfirmDialog (pause/remove), RoutineStepCard extension (swipe-to-reveal, inline edit expansion, paused state), RoutineAddSheet (bottom sheet), RoutineTabs "Add step" button
- [x] 03-04-PLAN.md — TanStack Query integration: useRoutineOffline migration to useQuery, useRoutineMutations hooks (optimistic updates, rollback toasts, Dexie cache sync), API route status filter, home page mutation wiring
- [x] 03-05-PLAN.md — Affiliate utilities + verification: resolveAffiliateUrl post-ranking utility, real affiliate tests, [BLOCKING] drizzle-kit push, human verification checkpoint for full routine management flow
**UI hint**: yes

---

### Phase 4: Symptom & Trigger Logging
**Goal**: Users can complete a daily log entry — symptom severity score plus lifestyle and product triggers — in under 60 seconds on mobile, with full offline support and gentle push notification reminders.
**Depends on**: Phase 3
**Requirements**: LOG-01, LOG-02, LOG-03, LOG-04, LOG-05, LOG-06, LOG-07, LOG-08, LOG-09, LOG-10, LOG-11, LOG-12, LOG-13, LOG-14, ANA-08
**Success Criteria** (what must be TRUE):
  1. User can log a symptom severity score (1–10) for each tracked condition, add multiple symptoms per session (each with separate scores), optionally specify a body region, and add a free-text note — and the entire flow completes in under 60 seconds on a mobile screen
  2. User can log lifestyle triggers (sleep hours, stress 1–10, diet notes, environment notes) and product trigger events (introduced/continued/paused/removed) in the same session
  3. Log entries created while offline are written to IndexedDB with a client-generated UUID, and sync automatically to the server when connectivity is restored — with no duplicate entries on reconnect
  4. User can set a logging reminder cadence (daily, every 2 days, weekly) and receives at most one push notification per chosen window; notification copy reads "Quick check — how's your skin today?" — not a guilt prompt
  5. User can view, edit, or delete any individual past log entry
  6. Push notification opt-out rate is tracked as a health metric; the system monitors for exceeding 20% opt-out in month 1
**Plans**: 7 plans

Plans:
- [x] 04-01-PLAN.md — Foundation: Zod validation schemas, Drizzle schema extensions (pushSubscription table, notificationCadence on profile), Dexie v3 upgrade with pendingSyncLogs store, Wave 0 test scaffolds (LOG-01, LOG-02, LOG-09)
- [x] 04-02-PLAN.md — Symptom log form UI: severity sliders per condition, body region selector, date picker, notes field, submit button (LOG-01, LOG-02, LOG-03, LOG-04, LOG-07)
- [x] 04-03-PLAN.md — Lifestyle accordion and product trigger selector: sleep, stress, diet, environment inputs; routine step badge toggles (LOG-05, LOG-06)
- [x] 04-04-PLAN.md — Offline sync pipeline: Server Actions (submitLog, editLog, deleteLog), useLogSync hook, useLogMutations hook, POST /api/log batch sync route (LOG-08, LOG-09)
- [x] 04-05-PLAN.md — Log history: paginated list, expandable cards, edit dialog, delete confirmation, page wiring (LOG-13)
- [x] 04-06-PLAN.md — Push notifications: SW push handler, VAPID subscription, Vercel cron dispatch, cadence picker, permission prompt (LOG-10, LOG-11, LOG-12)
- [x] 04-07-PLAN.md — Analytics events, schema push, end-to-end verification checkpoint (LOG-14, ANA-08)
**UI hint**: yes

---

### Phase 5: Progress Graphs
**Goal**: Users can see graphed evidence that their skin is improving — symptom severity trends, rolling averages, before/after comparisons, and a weekly summary — all viewable offline.
**Depends on**: Phase 4
**Requirements**: PROG-01, PROG-02, PROG-03, PROG-04, PROG-05, PROG-06, PROG-07, PROG-08
**Success Criteria** (what must be TRUE):
  1. User sees a line graph of symptom severity over time for each tracked condition, with a 7-day rolling average overlay, switchable between 2-week / 30-day / 90-day / all-time ranges
  2. User sees a "baseline vs. now" card showing their week-1 average severity versus this week's average for each condition
  3. When the user has fewer than 14 days of data, the graph empty state shows "Log for X more days to see your first trend" — not a blank chart
  4. User receives a weekly in-app summary notification: "This week your [condition] score averaged X, down from Y when you started"
  5. User can view a calendar heatmap showing logged vs. skipped days
  6. Graphs and the calendar heatmap render from locally cached IndexedDB data when the device is offline
**Plans**: 6 plans

Plans:
- [ ] 05-01: Graph data queries — Server Action to fetch SymptomLog time series per condition per user; 7-day rolling average calculation (server-side SQL window function or client-side); range filter (14d / 30d / 90d / all); cache result to IndexedDB for offline rendering (PROG-01, PROG-02, PROG-03, PROG-08)
- [ ] 05-02: Symptom severity graph UI — shadcn/ui Line chart (Recharts); one chart per tracked condition; rolling average line overlay; range switcher; touch-friendly tap targets for data points; empty state component (PROG-05)
- [ ] 05-03: Baseline vs. now card — calculate week-1 average and current-week average per condition; delta display with directional indicator; "Starting point: X -> Now: Y" framing (PROG-04)
- [ ] 05-04: Calendar heatmap — month grid view; logged days highlighted; skipped days styled differently; tap day to see that day's log summary (PROG-07)
- [ ] 05-05: Weekly in-app summary — server-side cron or Vercel cron job runs weekly per user; computes weekly average vs. baseline; creates an in-app notification record; displays in notification tray on next app open (PROG-06)
- [ ] 05-06: Graph analytics — PostHog graph_viewed event with condition and range parameters; time_on_graph tracking as proxy for progress engagement (ANA-04)
**UI hint**: yes

---

## Progress

**Execution Order:** 1 -> 2 -> 3 -> 4 -> 5

| Phase | Plans Complete | Status |
|-------|----------------|--------|
| 1. Foundation | 10/10 | Complete |
| 2. Quiz & Onboarding | 5/5 | Complete |
| 3. Routine & Product Catalog | 5/5 | Complete |
| 4. Symptom & Trigger Logging | 6/7 | In Progress |
| 5. Progress Graphs | 0/6 | Not started |
